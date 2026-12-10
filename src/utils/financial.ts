import type { Client, CompetenceStatus, FinancialStatus, PaymentRecord } from '../types';

export interface CompetenceItem {
  competence: string; // YYYY-MM
  status: CompetenceStatus;
  payment?: PaymentRecord;
  dueDate: string; // YYYY-MM-DD
}

export interface ClientFinancialSummary {
  financialStatus: FinancialStatus;
  lastPaidCompetence: string | null;
  nextDueCompetence: string;
  nextDueDate: string; // YYYY-MM-DD
  overdueCount: number;
  overdueCompetences: string[];
  pendingAmount: number;
  advancePaidCount: number;
}

export function getCurrentMonthKey(refDate: Date = new Date()): string {
  const y = refDate.getFullYear();
  const m = String(refDate.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function addMonths(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function compareMonthKeys(a: string, b: string): number {
  return a.localeCompare(b);
}

export function buildDueDate(monthKey: string, dueDay: number): string {
  const safeDay = Math.min(Math.max(1, Math.floor(dueDay || 10)), 28);
  return `${monthKey}-${String(safeDay).padStart(2, '0')}`;
}

export function getMonthKeyFromDate(isoDate: string): string {
  if (!isoDate || isoDate.length < 7) return getCurrentMonthKey();
  return isoDate.slice(0, 7);
}

/**
 * Gera a linha do tempo de competências do cliente para exibição no modal de mensalidades.
 * Inclui desde o início relevante (até 12 meses atrás ou data de adesão) até 6 meses futuros
 * (ou mais, se houver pagamentos antecipados além disso).
 */
export function buildClientCompetences(
  client: Client,
  refDate: Date = new Date(),
  extraFutureMonths = 6
): CompetenceItem[] {
  const currentMonth = getCurrentMonthKey(refDate);
  const currentDay = refDate.getDate();
  const adhesionMonth = getMonthKeyFromDate(client.dataAdesao);

  const paymentMap = new Map<string, PaymentRecord>();
  let maxPaidMonth = '';
  for (const p of client.pagamentos) {
    paymentMap.set(p.competence, p);
    if (!maxPaidMonth || compareMonthKeys(p.competence, maxPaidMonth) > 0) {
      maxPaidMonth = p.competence;
    }
  }

  // Início: no máximo 14 meses atrás, mas respeitando a data de adesão (e incluindo qualquer atraso antigo)
  const twelveMonthsAgo = addMonths(currentMonth, -12);
  let startMonth = compareMonthKeys(adhesionMonth, twelveMonthsAgo) > 0 ? adhesionMonth : twelveMonthsAgo;

  // Garantir que competências atrasadas mais antigas também apareçam
  let cursorCheck = adhesionMonth;
  while (compareMonthKeys(cursorCheck, startMonth) < 0) {
    if (!paymentMap.has(cursorCheck)) {
      startMonth = cursorCheck;
      break;
    }
    cursorCheck = addMonths(cursorCheck, 1);
  }

  // Fim: pelo menos extraFutureMonths à frente do mês atual ou 2 meses além do último pagamento antecipado
  const defaultEnd = addMonths(currentMonth, extraFutureMonths);
  const endMonth =
    maxPaidMonth && compareMonthKeys(addMonths(maxPaidMonth, 2), defaultEnd) > 0
      ? addMonths(maxPaidMonth, 2)
      : defaultEnd;

  const items: CompetenceItem[] = [];
  let cursor = startMonth;
  let guard = 0;
  while (compareMonthKeys(cursor, endMonth) <= 0 && guard < 60) {
    const payment = paymentMap.get(cursor);
    let status: CompetenceStatus;

    if (payment) {
      status = compareMonthKeys(cursor, currentMonth) > 0 ? 'pago_antecipado' : 'pago';
    } else if (compareMonthKeys(cursor, currentMonth) < 0) {
      status = 'atrasado';
    } else if (cursor === currentMonth && currentDay > client.diaVencimento) {
      status = 'atrasado';
    } else {
      status = 'a_vencer';
    }

    items.push({
      competence: cursor,
      status,
      payment,
      dueDate: buildDueDate(cursor, client.diaVencimento),
    });

    cursor = addMonths(cursor, 1);
    guard += 1;
  }

  return items;
}

/**
 * Calcula automaticamente toda a situação financeira do cliente a partir
 * da data de adesão, dia de vencimento e histórico de pagamentos.
 */
export function calculateClientFinancialSummary(
  client: Client,
  refDate: Date = new Date()
): ClientFinancialSummary {
  const currentMonth = getCurrentMonthKey(refDate);
  const currentDay = refDate.getDate();
  const adhesionMonth = getMonthKeyFromDate(client.dataAdesao);

  const paymentMap = new Map<string, PaymentRecord>();
  let lastPaidCompetence: string | null = null;
  let advancePaidCount = 0;

  for (const p of client.pagamentos) {
    paymentMap.set(p.competence, p);
    if (!lastPaidCompetence || compareMonthKeys(p.competence, lastPaidCompetence) > 0) {
      lastPaidCompetence = p.competence;
    }
    if (compareMonthKeys(p.competence, currentMonth) > 0) {
      advancePaidCount += 1;
    }
  }

  const overdueCompetences: string[] = [];
  let cursor = adhesionMonth;
  let guard = 0;
  while (compareMonthKeys(cursor, currentMonth) <= 0 && guard < 120) {
    if (!paymentMap.has(cursor)) {
      if (compareMonthKeys(cursor, currentMonth) < 0) {
        overdueCompetences.push(cursor);
      } else if (cursor === currentMonth && currentDay > client.diaVencimento) {
        overdueCompetences.push(cursor);
      }
    }
    cursor = addMonths(cursor, 1);
    guard += 1;
  }

  // Próximo vencimento: primeira competência não paga a partir da adesão
  let nextDueCompetence = adhesionMonth;
  guard = 0;
  while (paymentMap.has(nextDueCompetence) && guard < 180) {
    nextDueCompetence = addMonths(nextDueCompetence, 1);
    guard += 1;
  }

  let financialStatus: FinancialStatus = 'em_dia';
  if (overdueCompetences.length > 0) {
    financialStatus = 'atrasado';
  } else if (advancePaidCount > 0) {
    financialStatus = 'antecipado';
  }

  return {
    financialStatus,
    lastPaidCompetence,
    nextDueCompetence,
    nextDueDate: buildDueDate(nextDueCompetence, client.diaVencimento),
    overdueCount: overdueCompetences.length,
    overdueCompetences,
    pendingAmount: overdueCompetences.length * client.valorMensalidade,
    advancePaidCount,
  };
}

/**
 * Seleciona automaticamente N competências não pagas:
 * 1º atrasadas (mais antigas primeiro), 2º mês atual, 3º futuras sequenciais.
 */
export function selectNextUnpaidCompetences(
  client: Client,
  quantity: number,
  refDate: Date = new Date()
): string[] {
  if (quantity <= 0) return [];
  const adhesionMonth = getMonthKeyFromDate(client.dataAdesao);
  const paidSet = new Set(client.pagamentos.map((p) => p.competence));
  const selected: string[] = [];

  let cursor = adhesionMonth;
  let guard = 0;
  const maxCursor = addMonths(getCurrentMonthKey(refDate), 48);

  while (selected.length < quantity && compareMonthKeys(cursor, maxCursor) <= 0 && guard < 200) {
    if (!paidSet.has(cursor)) {
      selected.push(cursor);
    }
    cursor = addMonths(cursor, 1);
    guard += 1;
  }

  return selected;
}

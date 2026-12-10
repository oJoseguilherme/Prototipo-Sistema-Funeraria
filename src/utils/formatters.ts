const MONTH_NAMES_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

export function formatDate(isoDate?: string): string {
  if (!isoDate) return '—';
  const clean = isoDate.slice(0, 10);
  const parts = clean.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDateTime(isoDateTime?: string): string {
  if (!isoDateTime) return '—';
  const d = new Date(isoDateTime);
  if (Number.isNaN(d.getTime())) return isoDateTime;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${month}/${year} às ${hours}:${mins}`;
}

export function formatCompetence(competence?: string | null, short = false): string {
  if (!competence) return 'Nenhum';
  const [yearStr, monthStr] = competence.split('-');
  const monthIdx = Number(monthStr) - 1;
  if (monthIdx < 0 || monthIdx > 11 || !yearStr) return competence;
  const name = short ? MONTH_SHORT_PT[monthIdx] : MONTH_NAMES_PT[monthIdx];
  return `${name}/${yearStr}`;
}

export function maskCPF(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

export function maskPhone(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * Tenta separar um endereço em texto livre (ex: "Rua X, 123 — Centro, São Carlos/SP")
 * nos campos estruturados do cadastro de cliente.
 */
export function parseAddressString(raw?: string): {
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
} {
  const result = { rua: '', numero: '', bairro: '', cidade: '', estado: '' };
  if (!raw || !raw.trim()) return result;

  const text = raw.trim();
  const dashSplit = text.split(/\s*[—–-]\s*/);

  // Parte 1: Rua e número
  const streetPart = dashSplit[0] ?? '';
  const commaStreet = streetPart.split(',');
  result.rua = (commaStreet[0] ?? '').trim();
  if (commaStreet[1]) {
    result.numero = commaStreet[1].trim();
  }

  // Parte 2: Bairro, Cidade/UF
  if (dashSplit[1]) {
    const rest = dashSplit.slice(1).join(' - ').trim();
    const parts = rest.split(',');
    if (parts.length >= 2) {
      result.bairro = parts[0].trim();
      const cityState = parts.slice(1).join(',').trim();
      const slash = cityState.split('/');
      result.cidade = (slash[0] ?? '').trim();
      if (slash[1]) {
        result.estado = slash[1].trim().toUpperCase().slice(0, 2);
      }
    } else {
      const slash = rest.split('/');
      if (slash.length === 2) {
        result.cidade = slash[0].trim();
        result.estado = slash[1].trim().toUpperCase().slice(0, 2);
      } else {
        result.bairro = rest;
      }
    }
  }

  return result;
}

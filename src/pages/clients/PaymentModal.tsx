import React, { useEffect, useMemo, useState } from 'react';
import { Check, Minus, Plus, RotateCcw, Calendar, CreditCard } from 'lucide-react';
import type { Client, PaymentMethod, PaymentRecord } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  buildClientCompetences,
  calculateClientFinancialSummary,
  selectNextUnpaidCompetences,
} from '../../utils/financial';
import { formatCompetence, formatCurrency, formatDate, getTodayISO } from '../../utils/formatters';
import { Modal } from '../../components/ui/Modal';
import { CompetenceBadge, FinancialBadge, PlanBadge } from '../../components/ui/Badge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';

interface PaymentModalProps {
  open: boolean;
  client: Client;
  onClose: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  'Dinheiro',
  'PIX',
  'Cobrança em Residência',
  'Cartão de Débito',
  'Cartão de Crédito',
  'Transferência',
];

export const PaymentModal: React.FC<PaymentModalProps> = ({ open, client, onClose }) => {
  const { registerPayments, removePayment, addToast } = useApp();

  const summary = useMemo(() => calculateClientFinancialSummary(client), [client]);
  const [monthsQty, setMonthsQty] = useState<number>(1);
  const [manualSelection, setManualSelection] = useState<string[] | null>(null);
  const [paymentDate, setPaymentDate] = useState<string>(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Dinheiro');
  const [notes, setNotes] = useState<string>('');
  const [paymentToUndo, setPaymentToUndo] = useState<PaymentRecord | null>(null);

  // Reinicia seleção ao abrir o modal ou atualizar os pagamentos
  useEffect(() => {
    if (open) {
      setMonthsQty(summary.overdueCount > 0 ? summary.overdueCount : 1);
      setManualSelection(null);
      setPaymentDate(getTodayISO());
      setNotes('');
    }
  }, [open, client.pagamentos.length, summary.overdueCount]);

  // Garante que a lista de competências cubra pelo menos a quantidade selecionada
  const competences = useMemo(
    () => buildClientCompetences(client, new Date(), Math.max(6, monthsQty + 2)),
    [client, monthsQty]
  );

  const autoSelected = useMemo(
    () => selectNextUnpaidCompetences(client, monthsQty),
    [client, monthsQty]
  );

  const selectedCompetences = manualSelection ?? autoSelected;
  const selectedSet = useMemo(() => new Set(selectedCompetences), [selectedCompetences]);

  const totalToReceive = selectedCompetences.length * client.valorMensalidade;

  const handleQtyChange = (next: number) => {
    const safe = Math.max(1, Math.min(24, next));
    setMonthsQty(safe);
    setManualSelection(null);
  };

  const toggleCompetence = (comp: string, isPaid: boolean) => {
    if (isPaid) return;
    const base = new Set(selectedCompetences);
    if (base.has(comp)) {
      base.delete(comp);
    } else {
      base.add(comp);
    }
    const sorted = Array.from(base).sort((a, b) => a.localeCompare(b));
    setManualSelection(sorted);
    if (sorted.length > 0) {
      setMonthsQty(sorted.length);
    }
  };

  const handleConfirmPayment = () => {
    if (selectedCompetences.length === 0) {
      addToast({
        type: 'warning',
        title: 'Nenhuma competência selecionada',
        description: 'Selecione ao menos um mês para registrar o pagamento.',
      });
      return;
    }

    const result = registerPayments(
      client.id,
      selectedCompetences,
      paymentDate,
      paymentMethod,
      notes
    );

    if (result.added > 0) {
      addToast({
        type: 'success',
        title: 'Pagamento registrado com sucesso',
        description: `${result.added} ${
          result.added === 1 ? 'mensalidade quitada' : 'mensalidades quitadas'
        } (${formatCurrency(result.added * client.valorMensalidade)}) para ${client.nomeCompleto}.`,
      });
      setManualSelection(null);
      setNotes('');
    } else {
      addToast({
        type: 'warning',
        title: 'Competências já pagas',
        description: 'As competências selecionadas já constam como quitadas.',
      });
    }
  };

  const handleConfirmUndo = () => {
    if (!paymentToUndo) return;
    removePayment(client.id, paymentToUndo.id);
    addToast({
      type: 'info',
      title: 'Registro corrigido',
      description: `O pagamento de ${formatCompetence(paymentToUndo.competence)} foi estornado.`,
    });
    setPaymentToUndo(null);
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Gerenciar mensalidades"
        subtitle={`${client.nomeCompleto} (${client.codigo})`}
        size="2xl"
      >
        <div className="space-y-5">
          {/* Cabeçalho resumo do cliente */}
          <div className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-4 sm:grid-cols-5">
            <div>
              <span className="text-[11px] font-medium text-slate-500">Plano</span>
              <div className="mt-1">
                <PlanBadge plan={client.plano} />
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500">Valor mensal</span>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {formatCurrency(client.valorMensalidade)}
              </p>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500">Situação atual</span>
              <div className="mt-1">
                <FinancialBadge status={summary.financialStatus} />
              </div>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500">Última competência paga</span>
              <p className="mt-1 text-sm font-medium text-slate-800">
                {formatCompetence(summary.lastPaidCompetence, true)}
              </p>
            </div>
            <div>
              <span className="text-[11px] font-medium text-slate-500">Pendência atual</span>
              <p
                className={`mt-1 text-sm font-semibold ${
                  summary.overdueCount > 0 ? 'text-red-700' : 'text-emerald-700'
                }`}
              >
                {summary.overdueCount > 0
                  ? `${formatCurrency(summary.pendingAmount)} (${summary.overdueCount}m)`
                  : 'Sem atrasos'}
              </p>
            </div>
          </div>

          {/* Lista de competências mensais */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Histórico e competências mensais
              </h3>
              <span className="text-xs text-slate-500">
                Clique em competências em aberto para selecionar manualmente
              </span>
            </div>

            <div className="max-h-64 overflow-y-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="w-10 px-3 py-2 text-center">Sel.</th>
                    <th className="px-3 py-2">Competência</th>
                    <th className="px-3 py-2">Vencimento</th>
                    <th className="px-3 py-2">Situação</th>
                    <th className="px-3 py-2">Detalhes do pagamento</th>
                    <th className="px-3 py-2 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {competences.map((item) => {
                    const isPaid = Boolean(item.payment);
                    const isSelected = selectedSet.has(item.competence);

                    return (
                      <tr
                        key={item.competence}
                        onClick={() => toggleCompetence(item.competence, isPaid)}
                        className={`transition-colors ${
                          isPaid
                            ? 'bg-white'
                            : isSelected
                              ? 'cursor-pointer bg-[#F2F6FA]'
                              : 'cursor-pointer hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-2 text-center">
                          {isPaid ? (
                            <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded bg-emerald-100 text-emerald-700">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              aria-label={`Selecionar ${formatCompetence(item.competence)}`}
                              className="h-4 w-4 rounded border-slate-300 text-[#0F2537] focus:ring-[#0F2537]"
                            />
                          )}
                        </td>
                        <td className="px-3 py-2 font-medium text-slate-900">
                          {formatCompetence(item.competence)}
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-500">
                          {formatDate(item.dueDate)}
                        </td>
                        <td className="px-3 py-2">
                          <CompetenceBadge status={item.status} />
                        </td>
                        <td className="px-3 py-2 text-xs text-slate-600">
                          {item.payment ? (
                            <span>
                              Pago em {formatDate(item.payment.paymentDate)} ·{' '}
                              {item.payment.paymentMethod} · {formatCurrency(item.payment.amount)}
                              {item.payment.notes ? ` (${item.payment.notes})` : ''}
                            </span>
                          ) : (
                            <span className="text-slate-400">
                              Valor previsto: {formatCurrency(client.valorMensalidade)}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {item.payment && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPaymentToUndo(item.payment!);
                              }}
                              className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700"
                              title="Corrigir ou estornar este pagamento"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Estornar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Seção inferior: Registrar novo pagamento */}
          <div className="rounded-md border border-[#16324A]/25 bg-[#F8FAFC] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-[#0F2537]" />
                <h3 className="text-sm font-semibold text-slate-900">Registrar novo pagamento</h3>
              </div>
              {manualSelection && (
                <button
                  type="button"
                  onClick={() => setManualSelection(null)}
                  className="text-xs font-medium text-[#16324A] hover:underline"
                >
                  Voltar à seleção automática
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
              {/* Seletor numérico de quantidade de mensalidades */}
              <div className="md:col-span-4">
                <label className="form-label">Quantidade de mensalidades</label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleQtyChange(monthsQty - 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    aria-label="Diminuir quantidade"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={24}
                    value={selectedCompetences.length}
                    onChange={(e) => handleQtyChange(Number(e.target.value) || 1)}
                    className="form-input text-center font-semibold"
                  />
                  <button
                    type="button"
                    onClick={() => handleQtyChange(monthsQty + 1)}
                    className="flex h-9 w-9 items-center justify-center rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    aria-label="Aumentar quantidade"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-1.5 flex gap-1.5">
                  {[1, 2, 3, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => handleQtyChange(n)}
                      className={`rounded border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                        !manualSelection && monthsQty === n
                          ? 'border-[#0F2537] bg-[#0F2537] text-white'
                          : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {n} {n === 1 ? 'mês' : 'meses'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="form-label">Data do pagamento</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="form-input pl-9"
                  />
                </div>
              </div>

              <div className="md:col-span-4">
                <label className="form-label">Forma de pagamento</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="form-input"
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-12">
                <label className="form-label">Observações (opcional)</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Pago pelo filho no escritório / Recibo nº 104..."
                  className="form-input"
                />
              </div>
            </div>

            {/* Prévia das competências que serão quitadas e total */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-4 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-500">
                  Competências que serão quitadas ({selectedCompetences.length}):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selectedCompetences.length === 0 ? (
                    <span className="text-xs text-slate-400">Nenhuma competência selecionada</span>
                  ) : (
                    selectedCompetences.map((comp) => (
                      <span
                        key={comp}
                        className="inline-flex items-center rounded border border-[#16324A]/20 bg-[#F2F6FA] px-2 py-0.5 text-xs font-medium text-[#0F2537]"
                      >
                        {formatCompetence(comp, true)}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="block text-[11px] font-medium text-slate-500">
                    Valor total a receber
                  </span>
                  <span className="text-lg font-bold text-emerald-700">
                    {formatCurrency(totalToReceive)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={selectedCompetences.length === 0}
                  onClick={handleConfirmPayment}
                  className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  Confirmar pagamento
                </button>
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(paymentToUndo)}
        title="Estornar pagamento registrado?"
        description={
          paymentToUndo
            ? `Deseja realmente remover o pagamento da competência ${formatCompetence(
                paymentToUndo.competence
              )} (${formatCurrency(paymentToUndo.amount)})? A situação financeira do cliente será recalculada automaticamente.`
            : ''
        }
        confirmLabel="Sim, estornar registro"
        onConfirm={handleConfirmUndo}
        onCancel={() => setPaymentToUndo(null)}
      />
    </>
  );
};

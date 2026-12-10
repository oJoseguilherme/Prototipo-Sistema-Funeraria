import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  Wallet,
  FileText,
  FilePlus2,
  MapPin,
  User,
  CreditCard,
  Users,
} from 'lucide-react';
import type { Client } from '../../types';
import { useApp } from '../../context/AppContext';
import { calculateClientFinancialSummary } from '../../utils/financial';
import { formatCompetence, formatCurrency, formatDate } from '../../utils/formatters';
import { ClientStatusBadge, FinancialBadge, PlanBadge } from '../../components/ui/Badge';
import { PaymentModal } from './PaymentModal';

interface ClientDetailPageProps {
  client: Client;
}

export const ClientDetailPage: React.FC<ClientDetailPageProps> = ({ client }) => {
  const { setClientView } = useApp();
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);

  const summary = useMemo(() => calculateClientFinancialSummary(client), [client]);
  const hasContract = Boolean(client.contrato);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho principal */}
      <div className="rounded-md border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setClientView({ type: 'list' })}
              className="mt-0.5 rounded-md border border-slate-300 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50"
              aria-label="Voltar para lista de clientes"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">{client.nomeCompleto}</h1>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
                  {client.codigo}
                </span>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <PlanBadge plan={client.plano} />
                <ClientStatusBadge status={client.status} />
                <FinancialBadge status={summary.financialStatus} />
                {!hasContract && (
                  <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                    Contrato pendente de cadastro
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3 ações principais */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setClientView({ type: 'edit', clientId: client.id })}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" />
              Editar cliente
            </button>

            <button
              type="button"
              onClick={() => setPaymentModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2537] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A]"
            >
              <Wallet className="h-4 w-4" />
              Gerenciar mensalidades
            </button>

            {hasContract ? (
              <button
                type="button"
                onClick={() => setClientView({ type: 'contract-view', clientId: client.id })}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#16324A] bg-[#F2F6FA] px-3.5 py-2 text-sm font-medium text-[#0F2537] transition-colors hover:bg-[#E8EFF5]"
              >
                <FileText className="h-4 w-4" />
                Acessar contrato
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setClientView({ type: 'contract-form', clientId: client.id })}
                className="inline-flex items-center gap-1.5 rounded-md border border-amber-400 bg-amber-50 px-3.5 py-2 text-sm font-medium text-amber-900 transition-colors hover:bg-amber-100"
              >
                <FilePlus2 className="h-4 w-4" />
                Adicionar contrato
              </button>
            )}
          </div>
        </div>

        {/* Faixa de resumo financeiro */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-5">
          <div className="rounded border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-500">Valor da mensalidade</span>
            <p className="mt-0.5 text-base font-semibold text-slate-900">
              {formatCurrency(client.valorMensalidade)}
            </p>
          </div>
          <div className="rounded border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-500">Último mês pago</span>
            <p className="mt-0.5 text-base font-semibold text-slate-900">
              {formatCompetence(summary.lastPaidCompetence, true)}
            </p>
          </div>
          <div className="rounded border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-500">Próximo vencimento</span>
            <p className="mt-0.5 text-base font-semibold text-slate-900">
              {formatDate(summary.nextDueDate)}
            </p>
          </div>
          <div className="rounded border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-500">Mensalidades atrasadas</span>
            <p
              className={`mt-0.5 text-base font-semibold ${
                summary.overdueCount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {summary.overdueCount === 0
                ? 'Nenhuma'
                : `${summary.overdueCount} ${summary.overdueCount === 1 ? 'mês' : 'meses'}`}
            </p>
          </div>
          <div className="rounded border border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
            <span className="text-xs text-slate-500">Valor total pendente</span>
            <p
              className={`mt-0.5 text-base font-semibold ${
                summary.pendingAmount > 0 ? 'text-red-700' : 'text-emerald-700'
              }`}
            >
              {formatCurrency(summary.pendingAmount)}
            </p>
          </div>
        </div>
      </div>

      {/* Página única organizada em seções */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Dados pessoais */}
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <User className="h-4 w-4 text-[#16324A]" />
            <h2 className="text-sm font-semibold text-slate-900">Dados pessoais</h2>
          </div>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">CPF</dt>
              <dd className="mt-0.5 font-mono text-slate-900">{client.cpf}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">RG</dt>
              <dd className="mt-0.5 text-slate-900">{client.rg || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Data de nascimento</dt>
              <dd className="mt-0.5 text-slate-900">{formatDate(client.dataNascimento)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Telefone</dt>
              <dd className="mt-0.5 text-slate-900">{client.telefone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Estado civil</dt>
              <dd className="mt-0.5 text-slate-900">{client.estadoCivil || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Profissão</dt>
              <dd className="mt-0.5 text-slate-900">{client.profissao || '—'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Filiação</dt>
              <dd className="mt-0.5 text-slate-900">{client.filiacao || '—'}</dd>
            </div>
          </dl>
        </section>

        {/* Endereço e local de cobrança */}
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <MapPin className="h-4 w-4 text-[#16324A]" />
            <h2 className="text-sm font-semibold text-slate-900">Endereço e cobrança</h2>
          </div>
          <dl className="grid grid-cols-1 gap-x-4 gap-y-3 text-sm sm:grid-cols-2">
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Endereço residencial</dt>
              <dd className="mt-0.5 text-slate-900">
                {client.endereco.rua
                  ? `${client.endereco.rua}, ${client.endereco.numero || 's/n'} — ${client.endereco.bairro}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cidade / Estado</dt>
              <dd className="mt-0.5 text-slate-900">
                {client.endereco.cidade
                  ? `${client.endereco.cidade} / ${client.endereco.estado}`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Ponto de referência</dt>
              <dd className="mt-0.5 text-slate-900">{client.endereco.pontoReferencia || '—'}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-slate-500">Local de cobrança</dt>
              <dd className="mt-0.5 font-medium text-slate-900">
                {client.localCobranca || 'Não informado'}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Informações do plano */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-2.5">
          <CreditCard className="h-4 w-4 text-[#16324A]" />
          <h2 className="text-sm font-semibold text-slate-900">Informações do plano</h2>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-slate-500">Tipo de plano</dt>
            <dd className="mt-0.5 font-medium text-slate-900">
              {client.plano === 'luxo' ? 'Plano Luxo (com dependentes)' : 'Plano Normal (titular)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Data de adesão</dt>
            <dd className="mt-0.5 text-slate-900">{formatDate(client.dataAdesao)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Dia de vencimento</dt>
            <dd className="mt-0.5 text-slate-900">Todo dia {client.diaVencimento}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Contrato de associação</dt>
            <dd className="mt-0.5 text-slate-900">
              {client.contrato ? (
                <button
                  type="button"
                  onClick={() => setClientView({ type: 'contract-view', clientId: client.id })}
                  className="font-medium text-[#16324A] hover:underline"
                >
                  {client.contrato.numeroContrato} (assinado em{' '}
                  {formatDate(client.contrato.dataAssinatura)})
                </button>
              ) : (
                <span className="text-amber-700">Ainda não cadastrado</span>
              )}
            </dd>
          </div>
          {client.observacoes && (
            <div className="col-span-2 sm:col-span-4 border-t border-slate-100 pt-2.5">
              <dt className="text-xs text-slate-500">Observações</dt>
              <dd className="mt-0.5 text-slate-700">{client.observacoes}</dd>
            </div>
          )}
        </dl>
      </section>

      {/* Dependentes (quando Plano Luxo) */}
      {client.plano === 'luxo' && (
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#16324A]" />
              <h2 className="text-sm font-semibold text-slate-900">
                Dependentes ({client.dependentes.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setClientView({ type: 'edit', clientId: client.id })}
              className="text-xs font-medium text-[#16324A] hover:underline"
            >
              Gerenciar dependentes
            </button>
          </div>

          {client.dependentes.length === 0 ? (
            <p className="py-4 text-sm text-slate-500">
              Nenhum dependente cadastrado neste Plano Luxo.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Nome completo</th>
                    <th className="px-3 py-2.5">Grau de parentesco</th>
                    <th className="px-3 py-2.5">Data de nascimento</th>
                    <th className="px-3 py-2.5">CPF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {client.dependentes.map((dep) => (
                    <tr key={dep.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{dep.nomeCompleto}</td>
                      <td className="px-3 py-2.5 text-slate-600">{dep.parentesco}</td>
                      <td className="px-3 py-2.5 text-slate-600">{formatDate(dep.dataNascimento)}</td>
                      <td className="px-3 py-2.5 font-mono text-xs text-slate-500">
                        {dep.cpf || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      <PaymentModal
        open={paymentModalOpen}
        client={client}
        onClose={() => setPaymentModalOpen(false)}
      />
    </div>
  );
};

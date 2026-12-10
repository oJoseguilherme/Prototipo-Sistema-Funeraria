import React, { useMemo } from 'react';
import { Search, UserPlus, RotateCcw, ChevronRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { calculateClientFinancialSummary } from '../../utils/financial';
import { formatCompetence, formatCurrency } from '../../utils/formatters';
import { ClientStatusBadge, FinancialBadge, PlanBadge } from '../../components/ui/Badge';

export const ClientsListPage: React.FC = () => {
  const { data, clientFilters, setClientFilters, setClientView } = useApp();

  const enrichedClients = useMemo(() => {
    return data.clients.map((client) => ({
      client,
      summary: calculateClientFinancialSummary(client),
    }));
  }, [data.clients]);

  const filtered = useMemo(() => {
    const q = clientFilters.search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, '');

    return enrichedClients.filter(({ client, summary }) => {
      if (q) {
        const nameMatch = client.nomeCompleto.toLowerCase().includes(q);
        const cpfMatch =
          client.cpf.toLowerCase().includes(q) ||
          (qDigits.length > 0 && client.cpf.replace(/\D/g, '').includes(qDigits));
        const codeMatch = client.codigo.toLowerCase().includes(q);
        if (!nameMatch && !cpfMatch && !codeMatch) return false;
      }

      if (clientFilters.financial !== 'todos') {
        if (clientFilters.financial === 'em_dia') {
          if (summary.financialStatus !== 'em_dia' && summary.financialStatus !== 'antecipado') {
            return false;
          }
        } else if (summary.financialStatus !== clientFilters.financial) {
          return false;
        }
      }

      if (clientFilters.plan !== 'todos' && client.plano !== clientFilters.plan) {
        return false;
      }

      if (clientFilters.status !== 'todos' && client.status !== clientFilters.status) {
        return false;
      }

      return true;
    });
  }, [enrichedClients, clientFilters]);

  const hasActiveFilters =
    clientFilters.search.trim() !== '' ||
    clientFilters.financial !== 'todos' ||
    clientFilters.plan !== 'todos' ||
    clientFilters.status !== 'todos';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Clientes</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Associados com planos mensais, controle de mensalidades e contratos de associação
          </p>
        </div>

        <button
          type="button"
          onClick={() => setClientView({ type: 'new' })}
          className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A]"
        >
          <UserPlus className="h-4 w-4" />
          Novo cliente
        </button>
      </div>

      {/* Barra de pesquisa e filtros combináveis */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={clientFilters.search}
              onChange={(e) => setClientFilters((prev) => ({ ...prev, search: e.target.value }))}
              placeholder="Pesquisar por nome ou CPF..."
              className="form-input pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por situação financeira"
              value={clientFilters.financial}
              onChange={(e) =>
                setClientFilters((prev) => ({
                  ...prev,
                  financial: e.target.value as typeof prev.financial,
                }))
              }
              className="form-input"
            >
              <option value="todos">Situação financeira: Todos</option>
              <option value="em_dia">Em dia</option>
              <option value="atrasado">Atrasados</option>
              <option value="antecipado">Pagamentos antecipados</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por plano"
              value={clientFilters.plan}
              onChange={(e) =>
                setClientFilters((prev) => ({
                  ...prev,
                  plan: e.target.value as typeof prev.plan,
                }))
              }
              className="form-input"
            >
              <option value="todos">Plano: Todos</option>
              <option value="normal">Plano Normal</option>
              <option value="luxo">Plano Luxo</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filtrar por situação cadastral"
              value={clientFilters.status}
              onChange={(e) =>
                setClientFilters((prev) => ({
                  ...prev,
                  status: e.target.value as typeof prev.status,
                }))
              }
              className="form-input"
            >
              <option value="todos">Cadastro: Todos</option>
              <option value="ativo">Ativos</option>
              <option value="inativo">Inativos</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-500">
          <span>
            Exibindo <strong className="text-slate-800">{filtered.length}</strong> de{' '}
            <strong className="text-slate-800">{data.clients.length}</strong> clientes cadastrados
          </span>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={() =>
                setClientFilters({
                  search: '',
                  financial: 'todos',
                  plan: 'todos',
                  status: 'todos',
                })
              }
              className="inline-flex items-center gap-1 font-medium text-[#16324A] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabela de clientes */}
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Nenhum cliente encontrado com os filtros atuais.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Tente ajustar a pesquisa ou limpar os filtros selecionados.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Nome completo</th>
                  <th className="px-3 py-3">CPF</th>
                  <th className="px-3 py-3">Telefone</th>
                  <th className="px-3 py-3">Plano</th>
                  <th className="px-3 py-3 text-right">Mensalidade</th>
                  <th className="px-3 py-3">Último mês pago</th>
                  <th className="px-3 py-3">Situação financeira</th>
                  <th className="px-3 py-3">Cadastro</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(({ client, summary }) => (
                  <tr
                    key={client.id}
                    onClick={() => setClientView({ type: 'detail', clientId: client.id })}
                    className="cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{client.nomeCompleto}</div>
                      <div className="text-[11px] text-slate-400">
                        {client.codigo}
                        {client.plano === 'luxo' && client.dependentes.length > 0
                          ? ` · ${client.dependentes.length} dep.`
                          : ''}
                        {!client.contrato ? ' · Sem contrato' : ''}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap font-mono text-xs">
                      {client.cpf}
                    </td>
                    <td className="px-3 py-3 text-slate-600 whitespace-nowrap">{client.telefone}</td>
                    <td className="px-3 py-3">
                      <PlanBadge plan={client.plano} />
                    </td>
                    <td className="px-3 py-3 text-right font-medium text-slate-800 whitespace-nowrap">
                      {formatCurrency(client.valorMensalidade)}
                    </td>
                    <td className="px-3 py-3 text-slate-700 whitespace-nowrap">
                      {formatCompetence(summary.lastPaidCompetence, true)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col items-start gap-0.5">
                        <FinancialBadge status={summary.financialStatus} />
                        {summary.overdueCount > 0 && (
                          <span className="text-[11px] text-red-700">
                            {summary.overdueCount} {summary.overdueCount === 1 ? 'mês' : 'meses'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <ClientStatusBadge status={client.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setClientView({ type: 'detail', clientId: client.id });
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-[#16324A] hover:text-[#0F2537]"
                      >
                        Abrir
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

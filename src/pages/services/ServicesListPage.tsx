import React, { useMemo, useState } from 'react';
import { Search, FilePlus2, ChevronRight, RotateCcw } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { getCurrentMonthKey } from '../../utils/financial';

type PeriodFilter = 'todos' | 'mes_atual' | 'ultimos_30' | 'ultimos_90' | 'personalizado';

export const ServicesListPage: React.FC = () => {
  const { data, setServiceView } = useApp();
  const [search, setSearch] = useState('');
  const [period, setPeriod] = useState<PeriodFilter>('todos');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const currentMonth = getCurrentMonthKey();
    const now = new Date();

    return data.services
      .filter((srv) => {
        if (q) {
          const matchDeceased = srv.falecido.nomeCompleto.toLowerCase().includes(q);
          const matchResp = srv.responsavel.nomeCompleto.toLowerCase().includes(q);
          const matchNum = srv.numeroServico.toLowerCase().includes(q);
          if (!matchDeceased && !matchResp && !matchNum) return false;
        }

        if (period === 'mes_atual') {
          if (srv.dataContratacao.slice(0, 7) !== currentMonth) return false;
        } else if (period === 'ultimos_30' || period === 'ultimos_90') {
          const days = period === 'ultimos_30' ? 30 : 90;
          const cutoff = new Date(now);
          cutoff.setDate(cutoff.getDate() - days);
          const srvDate = new Date(`${srv.dataContratacao}T12:00:00`);
          if (srvDate < cutoff) return false;
        } else if (period === 'personalizado') {
          if (dateFrom && srv.dataContratacao < dateFrom) return false;
          if (dateTo && srv.dataContratacao > dateTo) return false;
        }

        return true;
      })
      .sort((a, b) => b.dataContratacao.localeCompare(a.dataContratacao));
  }, [data.services, search, period, dateFrom, dateTo]);

  const totalFilteredValue = useMemo(
    () => filtered.reduce((acc, s) => acc + s.valorTotal, 0),
    [filtered]
  );

  const hasFilters = search.trim() !== '' || period !== 'todos';

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Serviços</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Registro de serviços funerários contratados, despesas e contratos de prestação de serviço
          </p>
        </div>

        <button
          type="button"
          onClick={() => setServiceView({ type: 'new' })}
          className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A]"
        >
          <FilePlus2 className="h-4 w-4" />
          Novo serviço
        </button>
      </div>

      {/* Pesquisa e filtros por período */}
      <div className="rounded-md border border-slate-200 bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Pesquisar pelo nome do falecido, responsável ou número..."
              className="form-input pl-9"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filtrar por período"
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodFilter)}
              className="form-input"
            >
              <option value="todos">Período: Todos</option>
              <option value="mes_atual">Mês atual</option>
              <option value="ultimos_30">Últimos 30 dias</option>
              <option value="ultimos_90">Últimos 90 dias</option>
              <option value="personalizado">Período personalizado</option>
            </select>
          </div>

          <div className="flex items-center justify-end md:col-span-3 text-xs text-slate-600">
            <span>
              Total filtrado:{' '}
              <strong className="text-slate-900">{formatCurrency(totalFilteredValue)}</strong>
            </span>
          </div>
        </div>

        {period === 'personalizado' && (
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-4">
            <div>
              <label className="form-label">Data inicial</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="form-input"
              />
            </div>
            <div>
              <label className="form-label">Data final</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="form-input"
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
          <span>
            Exibindo <strong className="text-slate-800">{filtered.length}</strong> de{' '}
            <strong className="text-slate-800">{data.services.length}</strong> serviços registrados
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPeriod('todos');
                setDateFrom('');
                setDateTo('');
              }}
              className="inline-flex items-center gap-1 font-medium text-[#16324A] hover:underline"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabela de serviços */}
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">Nenhum serviço funerário encontrado.</p>
            <p className="mt-1 text-xs text-slate-500">
              Ajuste os filtros ou cadastre um novo serviço funerário.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Nº do serviço</th>
                  <th className="px-4 py-3">Nome do falecido</th>
                  <th className="px-4 py-3">Nome do responsável</th>
                  <th className="px-4 py-3">Data da contratação</th>
                  <th className="px-4 py-3 text-right">Valor total</th>
                  <th className="px-4 py-3 text-right">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((srv) => (
                  <tr
                    key={srv.id}
                    onClick={() => setServiceView({ type: 'detail', serviceId: srv.id })}
                    className="cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-[#16324A] whitespace-nowrap">
                      {srv.numeroServico}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{srv.falecido.nomeCompleto}</div>
                      <div className="text-[11px] text-slate-400">
                        Óbito: {formatDate(srv.falecido.dataObito)}
                        {srv.anexosDeclaracaoObito.length > 0 ? ' · Com declaração de óbito' : ''}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      <div>{srv.responsavel.nomeCompleto}</div>
                      <div className="text-[11px] text-slate-400">
                        {srv.responsavel.parentesco} · {srv.responsavel.telefone}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDate(srv.dataContratacao)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 whitespace-nowrap">
                      {formatCurrency(srv.valorTotal)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setServiceView({ type: 'detail', serviceId: srv.id });
                        }}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[#16324A] hover:text-[#0F2537]"
                      >
                        Detalhes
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

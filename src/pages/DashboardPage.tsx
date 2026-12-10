import React, { useMemo } from 'react';
import {
  Users,
  CheckCircle2,
  AlertCircle,
  Wallet,
  UserPlus,
  FilePlus2,
  ArrowRight,
  CloudCheck,
  CloudOff,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { calculateClientFinancialSummary, getCurrentMonthKey } from '../utils/financial';
import { formatCompetence, formatCurrency, formatDate, formatDateTime } from '../utils/formatters';
import { PlanBadge } from '../components/ui/Badge';

export const DashboardPage: React.FC = () => {
  const {
    data,
    setActiveModule,
    navigateToClientsWithFilter,
    navigateToClientDetail,
    navigateToNewClient,
    navigateToNewService,
    navigateToServiceDetail,
  } = useApp();

  const currentMonth = getCurrentMonthKey();

  const metrics = useMemo(() => {
    const activeClients = data.clients.filter((c) => c.status === 'ativo');
    let emDiaCount = 0;
    let atrasadosCount = 0;
    let totalPendingAmount = 0;

    const overdueClients: {
      id: string;
      nomeCompleto: string;
      plano: 'normal' | 'luxo';
      overdueCount: number;
      pendingAmount: number;
    }[] = [];

    let receivedThisMonth = 0;
    const recentPayments: {
      id: string;
      clientId: string;
      clientName: string;
      competence: string;
      amount: number;
      paymentDate: string;
      paymentMethod: string;
      createdAt: string;
    }[] = [];

    for (const client of data.clients) {
      const summary = calculateClientFinancialSummary(client);

      if (client.status === 'ativo') {
        if (summary.financialStatus === 'atrasado') {
          atrasadosCount += 1;
          totalPendingAmount += summary.pendingAmount;
          overdueClients.push({
            id: client.id,
            nomeCompleto: client.nomeCompleto,
            plano: client.plano,
            overdueCount: summary.overdueCount,
            pendingAmount: summary.pendingAmount,
          });
        } else {
          emDiaCount += 1;
        }
      }

      for (const p of client.pagamentos) {
        if (p.paymentDate.slice(0, 7) === currentMonth) {
          receivedThisMonth += p.amount;
        }
        recentPayments.push({
          id: p.id,
          clientId: client.id,
          clientName: client.nomeCompleto,
          competence: p.competence,
          amount: p.amount,
          paymentDate: p.paymentDate,
          paymentMethod: p.paymentMethod,
          createdAt: p.createdAt,
        });
      }
    }

    overdueClients.sort((a, b) => b.overdueCount - a.overdueCount || b.pendingAmount - a.pendingAmount);

    recentPayments.sort(
      (a, b) =>
        b.paymentDate.localeCompare(a.paymentDate) || b.createdAt.localeCompare(a.createdAt)
    );

    const recentServices = [...data.services]
      .sort((a, b) => b.dataContratacao.localeCompare(a.dataContratacao))
      .slice(0, 5);

    return {
      activeClientsCount: activeClients.length,
      emDiaCount,
      atrasadosCount,
      totalPendingAmount,
      receivedThisMonth,
      overdueClients,
      recentPayments: recentPayments.slice(0, 6),
      recentServices,
    };
  }, [data.clients, data.services, currentMonth]);

  const lastBackup = data.backupHistory.find((b) => b.status === 'concluido');

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho com atalhos */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Dashboard</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Visão geral administrativa — referência {formatCompetence(currentMonth)}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigateToNewClient()}
            className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A]"
          >
            <UserPlus className="h-4 w-4" />
            Novo cliente
          </button>
          <button
            type="button"
            onClick={navigateToNewService}
            className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <FilePlus2 className="h-4 w-4 text-[#16324A]" />
            Novo serviço funerário
          </button>
        </div>
      </div>

      {/* Indicadores principais em destaque + resumo compacto */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Destaque 1: Mensalidades em dia */}
        <button
          type="button"
          onClick={() => navigateToClientsWithFilter({ status: 'ativo', financial: 'em_dia' })}
          className="group lg:col-span-5 flex flex-col justify-between rounded-md border border-slate-200 border-l-4 border-l-emerald-600 bg-white p-5 text-left transition-all hover:border-emerald-300 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Mensalidades em dia</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2.5">
            <span className="text-4xl font-bold tracking-tight text-emerald-700">
              {metrics.emDiaCount}
            </span>
            <span className="text-sm text-slate-500">
              {metrics.emDiaCount === 1 ? 'cliente regular' : 'clientes regulares'}
            </span>
          </div>
          <p className="mt-3 text-xs font-medium text-emerald-700/80 group-hover:text-emerald-800">
            Filtrar clientes em dia →
          </p>
        </button>

        {/* Destaque 2: Mensalidades atrasadas */}
        <button
          type="button"
          onClick={() => navigateToClientsWithFilter({ status: 'ativo', financial: 'atrasado' })}
          className="group lg:col-span-5 flex flex-col justify-between rounded-md border border-red-200/80 border-l-4 border-l-red-600 bg-white p-5 text-left transition-all hover:border-red-400 hover:shadow-sm"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-700">Mensalidades atrasadas</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-red-50 text-red-600">
              <AlertCircle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <span className="text-4xl font-bold tracking-tight text-red-700">
                {metrics.atrasadosCount}
              </span>
              <span className="text-sm text-slate-500">
                {metrics.atrasadosCount === 1 ? 'cliente pendente' : 'clientes pendentes'}
              </span>
            </div>
            {metrics.totalPendingAmount > 0 && (
              <span className="rounded bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
                {formatCurrency(metrics.totalPendingAmount)} pendente
              </span>
            )}
          </div>
          <p className="mt-3 text-xs font-medium text-red-700/80 group-hover:text-red-800">
            Ver inadimplentes →
          </p>
        </button>

        {/* Coluna compacta: Clientes ativos (menor) + Recebido no mês */}
        <div className="lg:col-span-2 flex flex-col justify-between gap-2.5">
          <button
            type="button"
            onClick={() => navigateToClientsWithFilter({ status: 'ativo' })}
            className="group flex flex-1 items-center justify-between rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-left transition-all hover:border-[#16324A]/40"
          >
            <div>
              <span className="block text-[11px] font-medium text-slate-500">Clientes ativos</span>
              <span className="text-lg font-semibold text-slate-900">
                {metrics.activeClientsCount}
              </span>
            </div>
            <Users className="h-4 w-4 text-slate-400 group-hover:text-[#16324A]" />
          </button>

          <button
            type="button"
            onClick={() => navigateToClientsWithFilter({})}
            className="group flex flex-1 items-center justify-between rounded-md border border-slate-200 bg-white px-3.5 py-2.5 text-left transition-all hover:border-emerald-300"
          >
            <div className="min-w-0">
              <span className="block text-[11px] font-medium text-slate-500">Recebido no mês</span>
              <span className="block truncate text-base font-semibold text-slate-900">
                {formatCurrency(metrics.receivedThisMonth)}
              </span>
            </div>
            <Wallet className="h-4 w-4 shrink-0 text-emerald-600" />
          </button>
        </div>
      </div>

      {/* Linha principal: Clientes com mensalidades atrasadas + Backup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Lista resumida de clientes atrasados */}
        <section className="lg:col-span-2 rounded-md border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Clientes com mensalidades atrasadas
            </h2>
          </div>

          {metrics.overdueClients.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-slate-500">
              Nenhum cliente ativo com mensalidades atrasadas no momento.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-5 py-2.5">Nome</th>
                    <th className="px-4 py-2.5">Plano</th>
                    <th className="px-4 py-2.5">Meses atrasados</th>
                    <th className="px-4 py-2.5 text-right">Valor pendente</th>
                    <th className="px-5 py-2.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics.overdueClients.slice(0, 6).map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-3 font-medium text-slate-900">{c.nomeCompleto}</td>
                      <td className="px-4 py-3">
                        <PlanBadge plan={c.plano} />
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">
                          {c.overdueCount} {c.overdueCount === 1 ? 'mês' : 'meses'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-red-700">
                        {formatCurrency(c.pendingAmount)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => navigateToClientDetail(c.id)}
                          title="Acessar cliente"
                          aria-label={`Acessar cliente ${c.nomeCompleto}`}
                          className="inline-flex items-center justify-center rounded border border-slate-300 bg-white p-1.5 text-slate-600 transition-colors hover:border-[#16324A] hover:bg-slate-50 hover:text-[#0F2537]"
                        >
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Situação do Backup */}
        <section className="flex flex-col justify-between rounded-md border border-slate-200 bg-white p-5">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Situação do Backup</h2>
              {data.driveConnection.connected ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  <CloudCheck className="h-3.5 w-3.5" />
                  Protegido
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                  <CloudOff className="h-3.5 w-3.5" />
                  Desconectado
                </span>
              )}
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="rounded border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                <p className="text-xs text-slate-500">Último backup concluído</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {lastBackup ? formatDateTime(lastBackup.createdAt) : 'Nenhum backup registrado'}
                </p>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Google Drive</span>
                <span className="font-medium text-slate-800 truncate max-w-[180px]">
                  {data.driveConnection.connected ? data.driveConnection.email : 'Não conectado'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Backup automático</span>
                <span className="font-medium text-slate-800">
                  {data.backupSettings.autoBackupEnabled
                    ? `${data.backupSettings.frequency === 'diaria' ? 'Diário' : 'Semanal'} às ${data.backupSettings.preferredTime}`
                    : 'Desativado'}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>Retenção configurada</span>
                <span className="font-medium text-slate-800">
                  Últimos {data.backupSettings.retentionLimit} backups
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveModule('configuracoes')}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Gerenciar backup
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      </div>

      {/* Linha inferior: Últimos serviços funerários + Últimos pagamentos recebidos */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Últimos serviços funerários */}
        <section className="rounded-md border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">
              Últimos serviços funerários registrados
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.recentServices.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                Nenhum serviço funerário cadastrado.
              </p>
            ) : (
              metrics.recentServices.map((srv) => (
                <div
                  key={srv.id}
                  onClick={() => navigateToServiceDetail(srv.id)}
                  className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-slate-400">{srv.numeroServico}</span>
                      <span className="truncate text-sm font-medium text-slate-900">
                        {srv.falecido.nomeCompleto}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      Responsável: {srv.responsavel.nomeCompleto} · {formatDate(srv.dataContratacao)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-slate-800">
                    {formatCurrency(srv.valorTotal)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Últimos pagamentos recebidos */}
        <section className="rounded-md border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h2 className="text-sm font-semibold text-slate-900">Últimos pagamentos recebidos</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {metrics.recentPayments.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-slate-500">
                Nenhum pagamento registrado ainda.
              </p>
            ) : (
              metrics.recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  onClick={() => navigateToClientDetail(pay.clientId)}
                  className="flex cursor-pointer items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-slate-50"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">{pay.clientName}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Ref. {formatCompetence(pay.competence)} · {pay.paymentMethod} ·{' '}
                      {formatDate(pay.paymentDate)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-emerald-700">
                    + {formatCurrency(pay.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

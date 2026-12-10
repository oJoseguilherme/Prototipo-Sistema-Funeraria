import React, { useState } from 'react';
import {
  Cloud,
  CloudOff,
  CheckCircle2,
  Download,
  RotateCcw,
  Play,
  HardDrive,
  AlertTriangle,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Loader2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { BackupFrequency, BackupRecord, BackupRetention } from '../types';
import { formatDateTime, generateId, getTodayISO } from '../utils/formatters';
import { Modal } from '../components/ui/Modal';

type BackupStage = {
  label: string;
  progress: number;
};

const BACKUP_STAGES: BackupStage[] = [
  { label: 'Gerando cópia consistente do banco de dados SQLite local...', progress: 22 },
  { label: 'Reunindo contratos e documentos digitalizados...', progress: 48 },
  { label: 'Compactando arquivos em pacote ZIP...', progress: 74 },
  { label: 'Enviando backup para a pasta privada no Google Drive...', progress: 92 },
  { label: 'Confirmando envio e aplicando política de retenção...', progress: 100 },
];

const RESTORE_STAGES: BackupStage[] = [
  { label: 'Baixando arquivo de backup do Google Drive...', progress: 25 },
  { label: 'Verificando integridade do pacote ZIP...', progress: 50 },
  { label: 'Extraindo banco de dados SQLite e anexos locais...', progress: 78 },
  { label: 'Substituindo dados locais e recarregando registros...', progress: 100 },
];

export const SettingsPage: React.FC = () => {
  const {
    data,
    updateDriveConnection,
    updateBackupSettings,
    addBackupRecord,
    applyBackupRetention,
    resetDemoData,
    addToast,
  } = useApp();

  const { driveConnection, backupSettings, backupHistory } = data;

  // Estado de conexão OAuth simulada
  const [connectingDrive, setConnectingDrive] = useState(false);

  // Estado do backup manual em andamento
  const [backupRunning, setBackupRunning] = useState(false);
  const [backupStageIndex, setBackupStageIndex] = useState(0);

  // Fluxo interativo de restauração
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoreStep, setRestoreStep] = useState<'select' | 'confirm' | 'progress' | 'done'>(
    'select'
  );
  const [selectedBackup, setSelectedBackup] = useState<BackupRecord | null>(null);
  const [restoreStageIndex, setRestoreStageIndex] = useState(0);

  const handleConnectDrive = () => {
    setConnectingDrive(true);
    setTimeout(() => {
      updateDriveConnection({
        connected: true,
        email: 'administracao.funeraria@gmail.com',
        accountName: 'Administração — Gestão Funerária',
        connectedAt: new Date().toISOString(),
        usedGb: 3.4,
        totalGb: 15.0,
        folderName: '/GestaoFuneraria_Backups',
      });
      setConnectingDrive(false);
      addToast({
        type: 'success',
        title: 'Conta Google conectada',
        description: 'Autorização OAuth 2.0 simulada concluída com sucesso.',
      });
    }, 900);
  };

  const handleDisconnectDrive = () => {
    updateDriveConnection({ connected: false });
    addToast({
      type: 'info',
      title: 'Conta Google desconectada',
      description: 'Os dados locais continuam intactos e funcionando normalmente.',
    });
  };

  const handleRunBackupNow = () => {
    if (!driveConnection.connected) {
      addToast({
        type: 'warning',
        title: 'Google Drive não conectado',
        description: 'Conecte sua conta Google antes de enviar um novo backup.',
      });
      return;
    }

    setBackupRunning(true);
    setBackupStageIndex(0);

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      if (step < BACKUP_STAGES.length) {
        setBackupStageIndex(step);
      } else {
        window.clearInterval(interval);
        const now = new Date();
        const timeTag = `${String(now.getHours()).padStart(2, '0')}h${String(
          now.getMinutes()
        ).padStart(2, '0')}`;
        const sameDayExists = backupHistory.some(
          (b) => b.fileName === `backup_${getTodayISO()}.zip`
        );
        const fileName = sameDayExists
          ? `backup_${getTodayISO()}_${timeTag}.zip`
          : `backup_${getTodayISO()}.zip`;

        const totalAttachments =
          data.clients.reduce((acc, c) => acc + (c.contrato?.anexos.length ?? 0), 0) +
          data.services.reduce(
            (acc, s) => acc + s.anexosContrato.length + s.anexosDeclaracaoObito.length,
            0
          );

        const newRecord: BackupRecord = {
          id: generateId('bkp'),
          fileName,
          createdAt: now.toISOString(),
          sizeMb: Number((26.5 + totalAttachments * 0.25 + Math.random() * 0.6).toFixed(1)),
          status: 'concluido',
          clientsCount: data.clients.length,
          servicesCount: data.services.length,
          attachmentsCount: totalAttachments,
        };

        const beforeSuccessCount = backupHistory.filter((b) => b.status === 'concluido').length;
        addBackupRecord(newRecord);

        setBackupRunning(false);
        const pruned =
          beforeSuccessCount + 1 > backupSettings.retentionLimit
            ? ` Política de retenção aplicada (mantidos os últimos ${backupSettings.retentionLimit} backups).`
            : '';
        addToast({
          type: 'success',
          title: 'Backup concluído com sucesso',
          description: `${fileName} enviado para o Google Drive.${pruned}`,
        });
      }
    }, 650);
  };

  const handleRetentionChange = (limit: BackupRetention) => {
    updateBackupSettings({ retentionLimit: limit });
    applyBackupRetention(limit);
    addToast({
      type: 'info',
      title: 'Política de retenção atualizada',
      description: `O histórico manterá os últimos ${limit} backups concluídos com sucesso.`,
    });
  };

  const handleDownloadBackup = (record: BackupRecord) => {
    const snapshot = {
      exportedBy: 'Gestão Funerária (Protótipo)',
      backupFile: record.fileName,
      createdAt: record.createdAt,
      summary: {
        clientsCount: record.clientsCount,
        servicesCount: record.servicesCount,
        attachmentsCount: record.attachmentsCount,
      },
      data: {
        clients: data.clients,
        services: data.services,
      },
    };
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = record.fileName.replace(/\.zip$/i, '.json');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    addToast({
      type: 'info',
      title: 'Download iniciado',
      description: `Cópia de demonstração referente a ${record.fileName} baixada.`,
    });
  };

  const openRestoreFlow = (record?: BackupRecord) => {
    setSelectedBackup(record ?? backupHistory.find((b) => b.status === 'concluido') ?? null);
    setRestoreStep(record ? 'confirm' : 'select');
    setRestoreStageIndex(0);
    setRestoreModalOpen(true);
  };

  const handleStartRestore = () => {
    if (!selectedBackup) return;
    setRestoreStep('progress');
    setRestoreStageIndex(0);

    let step = 0;
    const interval = window.setInterval(() => {
      step += 1;
      if (step < RESTORE_STAGES.length) {
        setRestoreStageIndex(step);
      } else {
        window.clearInterval(interval);
        setRestoreStep('done');
        addToast({
          type: 'success',
          title: 'Restauração concluída',
          description: `Os dados locais foram restaurados a partir de ${selectedBackup.fileName}.`,
        });
      }
    }, 700);
  };

  const usedPercent = Math.min(100, Math.round((driveConnection.usedGb / driveConnection.totalGb) * 100));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Configurações</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Backup em nuvem no Google Drive, política de retenção e restauração de dados locais
          </p>
        </div>

        <button
          type="button"
          onClick={() => openRestoreFlow()}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RotateCcw className="h-4 w-4 text-[#16324A]" />
          Restaurar backup
        </button>
      </div>

      {/* Linha superior: Conexão Google Drive + Configurações de backup */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* 10.1 Conexão com Google Drive */}
        <section className="rounded-md border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 bg-[#F2F6FA] text-[#0F2537]">
                  <Cloud className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Google Drive</h2>
                  <p className="text-xs text-slate-500">
                    Destino exclusivo para cópias de segurança compactadas (ZIP)
                  </p>
                </div>
              </div>

              {driveConnection.connected ? (
                <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Conectado
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  <CloudOff className="h-3.5 w-3.5" />
                  Desconectado
                </span>
              )}
            </div>

            {driveConnection.connected ? (
              <div className="mt-4 space-y-4">
                <div className="rounded-md border border-slate-100 bg-slate-50 p-3.5 text-sm">
                  <p className="text-xs text-slate-500">Conta conectada</p>
                  <p className="mt-0.5 font-semibold text-slate-900">{driveConnection.email}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pasta de destino: <span className="font-mono">{driveConnection.folderName}</span>
                  </p>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="text-slate-600">Espaço utilizado na conta Google</span>
                    <span className="font-medium text-slate-800">
                      {driveConnection.usedGb.toFixed(1)} GB de {driveConnection.totalGb.toFixed(0)} GB (
                      {(driveConnection.totalGb - driveConnection.usedGb).toFixed(1)} GB disponíveis)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-[#16324A] transition-all"
                      style={{ width: `${usedPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <p className="font-medium">Nenhuma conta Google conectada</p>
                <p className="mt-1 leading-relaxed text-amber-800">
                  O sistema continua funcionando normalmente de forma local. Conecte a conta Google
                  da funerária para enviar e restaurar cópias de segurança.
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="text-[11px] text-slate-400">
              Autenticação via OAuth 2.0 (Desktop App) — simulada no protótipo
            </span>

            {driveConnection.connected ? (
              <button
                type="button"
                onClick={handleDisconnectDrive}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Desconectar conta
              </button>
            ) : (
              <button
                type="button"
                disabled={connectingDrive}
                onClick={handleConnectDrive}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-xs font-medium text-white hover:bg-[#16324A] disabled:opacity-60"
              >
                {connectingDrive ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Cloud className="h-3.5 w-3.5" />
                )}
                {connectingDrive ? 'Autorizando conta Google...' : 'Conectar conta Google'}
              </button>
            )}
          </div>
        </section>

        {/* 10.2 Configurações de backup */}
        <section className="rounded-md border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#16324A]" />
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Configurações de backup</h2>
                  <p className="text-xs text-slate-500">
                    Banco SQLite local + documentos digitalizados compactados em ZIP
                  </p>
                </div>
              </div>

              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={backupSettings.autoBackupEnabled}
                  onChange={(e) =>
                    updateBackupSettings({ autoBackupEnabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-[#0F2537] focus:ring-[#0F2537]"
                />
                Automático
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="form-label">Frequência</label>
                <select
                  disabled={!backupSettings.autoBackupEnabled}
                  value={backupSettings.frequency}
                  onChange={(e) =>
                    updateBackupSettings({ frequency: e.target.value as BackupFrequency })
                  }
                  className="form-input"
                >
                  <option value="diaria">Diária</option>
                  <option value="semanal">Semanal</option>
                </select>
              </div>

              <div>
                <label className="form-label">Horário preferencial</label>
                <input
                  type="time"
                  disabled={!backupSettings.autoBackupEnabled}
                  value={backupSettings.preferredTime}
                  onChange={(e) => updateBackupSettings({ preferredTime: e.target.value })}
                  className="form-input"
                />
              </div>

              <div>
                <label className="form-label">Política de retenção</label>
                <select
                  value={backupSettings.retentionLimit}
                  onChange={(e) =>
                    handleRetentionChange(Number(e.target.value) as BackupRetention)
                  }
                  className="form-input"
                >
                  <option value={7}>Últimos 7 backups</option>
                  <option value={15}>Últimos 15 backups</option>
                  <option value={30}>Últimos 30 backups</option>
                </select>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              A retenção considera apenas backups concluídos com sucesso. Caso falte internet ou o
              computador esteja desligado no horário agendado, o backup pendente será executado na
              próxima abertura do sistema.
            </p>

            {/* Barra de progresso quando backup está em execução */}
            {backupRunning && (
              <div className="rounded-md border border-[#16324A]/20 bg-[#F2F6FA] p-3.5 space-y-2 animate-fade-in">
                <div className="flex items-center justify-between text-xs font-medium text-[#0F2537]">
                  <span className="flex items-center gap-2">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    {BACKUP_STAGES[backupStageIndex].label}
                  </span>
                  <span>{BACKUP_STAGES[backupStageIndex].progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-[#0F2537] transition-all duration-300"
                    style={{ width: `${BACKUP_STAGES[backupStageIndex].progress}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={backupRunning || !driveConnection.connected}
              onClick={handleRunBackupNow}
              className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              {backupRunning ? 'Realizando backup...' : 'Realizar backup agora'}
            </button>
          </div>
        </section>
      </div>

      {/* 10.4 Histórico de backups */}
      <section className="rounded-md border border-slate-200 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Histórico de backups</h2>
            <p className="text-xs text-slate-500">
              Cópias disponíveis na pasta privada do Google Drive ({backupHistory.length} registradas)
            </p>
          </div>
        </div>

        {backupHistory.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500">
            Nenhum backup registrado até o momento.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-5 py-3">Nome do arquivo</th>
                  <th className="px-4 py-3">Data e horário</th>
                  <th className="px-4 py-3">Conteúdo</th>
                  <th className="px-4 py-3 text-right">Tamanho</th>
                  <th className="px-4 py-3">Situação</th>
                  <th className="px-5 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backupHistory.map((bkp) => (
                  <tr key={bkp.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-900">
                      {bkp.fileName}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateTime(bkp.createdAt)}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {bkp.clientsCount} clientes · {bkp.servicesCount} serviços ·{' '}
                      {bkp.attachmentsCount} anexos
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                      {bkp.sizeMb.toFixed(1)} MB
                    </td>
                    <td className="px-4 py-3">
                      {bkp.status === 'concluido' ? (
                        <span className="inline-flex items-center rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                          Concluído
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">
                          Falha
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDownloadBackup(bkp)}
                          className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Baixar
                        </button>
                        <button
                          type="button"
                          onClick={() => openRestoreFlow(bkp)}
                          className="inline-flex items-center gap-1 rounded border border-[#16324A]/30 bg-[#F2F6FA] px-2.5 py-1 text-xs font-medium text-[#0F2537] hover:bg-[#E8EFF5]"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Restaurar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Rodapé técnico discreto (armazenamento local + reset do protótipo) */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-slate-200 bg-white px-5 py-3.5 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <HardDrive className="h-4 w-4 text-slate-400" />
          <span>
            Armazenamento local do protótipo via LocalStorage + IndexedDB (arquitetura definitiva:
            Tauri + SQLite local).
          </span>
        </div>
        <button
          type="button"
          onClick={resetDemoData}
          className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-[#0F2537] hover:underline"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Restaurar dados fictícios iniciais
        </button>
      </section>

      {/* 10.5 Modal de fluxo interativo de restauração */}
      <Modal
        open={restoreModalOpen}
        onClose={() => {
          if (restoreStep !== 'progress') setRestoreModalOpen(false);
        }}
        title="Restauração de backup"
        subtitle="Simulação de recuperação dos dados a partir do Google Drive"
        size="lg"
      >
        {!driveConnection.connected ? (
          <div className="space-y-4">
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Para consultar e restaurar backups em outro computador, conecte primeiro a conta
              Google utilizada para armazenar as cópias de segurança.
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={connectingDrive}
                onClick={handleConnectDrive}
                className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
              >
                <Cloud className="h-4 w-4" />
                {connectingDrive ? 'Conectando...' : 'Conectar conta Google'}
              </button>
            </div>
          </div>
        ) : restoreStep === 'select' ? (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Selecione a cópia de segurança armazenada na conta{' '}
              <strong className="text-slate-900">{driveConnection.email}</strong> que deseja
              restaurar:
            </p>
            <div className="max-h-64 space-y-2 overflow-y-auto">
              {backupHistory
                .filter((b) => b.status === 'concluido')
                .map((bkp) => {
                  const isSel = selectedBackup?.id === bkp.id;
                  return (
                    <button
                      key={bkp.id}
                      type="button"
                      onClick={() => setSelectedBackup(bkp)}
                      className={`flex w-full items-center justify-between rounded-md border p-3.5 text-left transition-colors ${
                        isSel
                          ? 'border-[#0F2537] bg-[#F2F6FA] ring-1 ring-[#0F2537]'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="font-mono text-xs font-semibold text-slate-900">
                          {bkp.fileName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {formatDateTime(bkp.createdAt)} · {bkp.clientsCount} clientes ·{' '}
                          {bkp.servicesCount} serviços
                        </p>
                      </div>
                      <span className="font-mono text-xs font-medium text-slate-600">
                        {bkp.sizeMb.toFixed(1)} MB
                      </span>
                    </button>
                  );
                })}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRestoreModalOpen(false)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={!selectedBackup}
                onClick={() => setRestoreStep('confirm')}
                className="rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white hover:bg-[#16324A] disabled:opacity-50"
              >
                Continuar
              </button>
            </div>
          </div>
        ) : restoreStep === 'confirm' && selectedBackup ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-md border border-amber-300 bg-amber-50 p-4">
              <AlertTriangle className="h-5 w-5 shrink-0 text-amber-700 mt-0.5" />
              <div className="text-sm text-amber-950">
                <p className="font-semibold">Atenção: substituição dos dados locais</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  A restauração substituirá completamente o banco de dados local e os documentos
                  arquivados neste computador pelo conteúdo da cópia de segurança selecionada.
                </p>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Arquivo selecionado</span>
                <span className="font-mono font-semibold text-slate-900">
                  {selectedBackup.fileName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Data e horário do backup</span>
                <span className="text-slate-800">{formatDateTime(selectedBackup.createdAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tamanho do arquivo</span>
                <span className="font-mono text-slate-800">
                  {selectedBackup.sizeMb.toFixed(1)} MB
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Registros incluídos</span>
                <span className="text-slate-800">
                  {selectedBackup.clientsCount} clientes · {selectedBackup.servicesCount} serviços ·{' '}
                  {selectedBackup.attachmentsCount} documentos
                </span>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setRestoreStep('select')}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Escolher outro backup
              </button>
              <button
                type="button"
                onClick={handleStartRestore}
                className="inline-flex items-center gap-2 rounded-md bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
              >
                <RotateCcw className="h-4 w-4" />
                Confirmar restauração
              </button>
            </div>
          </div>
        ) : restoreStep === 'progress' ? (
          <div className="space-y-4 py-4">
            <div className="flex items-center justify-between text-sm font-medium text-[#0F2537]">
              <span className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {RESTORE_STAGES[restoreStageIndex].label}
              </span>
              <span>{RESTORE_STAGES[restoreStageIndex].progress}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#0F2537] transition-all duration-300"
                style={{ width: `${RESTORE_STAGES[restoreStageIndex].progress}%` }}
              />
            </div>
            <p className="text-xs text-slate-500">
              Não feche o sistema enquanto os dados e anexos estão sendo restaurados...
            </p>
          </div>
        ) : (
          <div className="space-y-4 py-3 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Backup restaurado com sucesso
              </h3>
              <p className="mt-1 text-sm text-slate-600">
                Os dados locais foram atualizados a partir do arquivo{' '}
                <strong className="font-mono text-slate-800">{selectedBackup?.fileName}</strong>.
              </p>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setRestoreModalOpen(false)}
                className="rounded-md bg-[#0F2537] px-5 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
              >
                Concluir
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

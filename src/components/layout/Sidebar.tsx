import React from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  Settings,
  HardDrive,
  ShieldCheck,
  Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NavModule } from '../../types';
import { formatDateTime } from '../../utils/formatters';

const NAV_ITEMS: { id: NavModule; label: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'clientes', label: 'Clientes', icon: Users },
  { id: 'servicos', label: 'Serviços', icon: FileText },
  { id: 'configuracoes', label: 'Configurações', icon: Settings },
];

export const Sidebar: React.FC = () => {
  const { activeModule, setActiveModule, data } = useApp();
  const lastBackup = data.backupHistory.find((b) => b.status === 'concluido');

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col bg-[#0F2537] text-slate-200 select-none border-r border-[#0A1926]">
      {/* Cabeçalho da aplicação desktop */}
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-md bg-white/10 text-white border border-white/15">
          <Building2 className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h1 className="truncate text-sm font-semibold tracking-tight text-white">
            Gestão Funerária
          </h1>
          <p className="text-[11px] text-slate-400">Administração Local</p>
        </div>
      </div>

      {/* Navegação exclusiva com 4 opções */}
      <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Menu principal">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveModule(item.id)}
              className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? 'bg-white/12 text-white shadow-xs'
                  : 'text-slate-300 hover:bg-white/6 hover:text-white'
              }`}
            >
              <Icon className={`h-4.5 w-4.5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Rodapé informativo discreto (estilo app desktop) */}
      <div className="border-t border-white/10 px-4 py-3.5 text-[11px] text-slate-400 space-y-1.5">
        <div className="flex items-center gap-2 text-slate-300">
          <HardDrive className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="truncate">Banco local ativo</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck
            className={`h-3.5 w-3.5 shrink-0 ${
              data.driveConnection.connected ? 'text-emerald-400' : 'text-amber-400'
            }`}
          />
          <span className="truncate">
            {lastBackup
              ? `Backup: ${formatDateTime(lastBackup.createdAt)}`
              : 'Nenhum backup realizado'}
          </span>
        </div>
      </div>
    </aside>
  );
};

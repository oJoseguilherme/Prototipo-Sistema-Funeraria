import React from 'react';
import type { ClientStatus, CompetenceStatus, FinancialStatus, PlanType } from '../../types';

export const FinancialBadge: React.FC<{ status: FinancialStatus }> = ({ status }) => {
  const config: Record<FinancialStatus, { label: string; classes: string; dot: string }> = {
    em_dia: {
      label: 'Em dia',
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
      dot: 'bg-emerald-600',
    },
    atrasado: {
      label: 'Atrasado',
      classes: 'bg-red-50 text-red-800 border-red-200',
      dot: 'bg-red-600',
    },
    antecipado: {
      label: 'Antecipado',
      classes: 'bg-sky-50 text-sky-800 border-sky-200',
      dot: 'bg-sky-600',
    },
  };
  const c = config[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${c.classes}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${c.dot}`} />
      {c.label}
    </span>
  );
};

export const CompetenceBadge: React.FC<{ status: CompetenceStatus }> = ({ status }) => {
  const config: Record<CompetenceStatus, { label: string; classes: string }> = {
    pago: {
      label: 'Pago',
      classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    },
    atrasado: {
      label: 'Atrasado',
      classes: 'bg-red-50 text-red-800 border-red-200',
    },
    a_vencer: {
      label: 'A vencer',
      classes: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    pago_antecipado: {
      label: 'Pago antecipadamente',
      classes: 'bg-sky-50 text-sky-800 border-sky-200',
    },
  };
  const c = config[status];
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${c.classes}`}
    >
      {c.label}
    </span>
  );
};

export const PlanBadge: React.FC<{ plan: PlanType }> = ({ plan }) => {
  if (plan === 'luxo') {
    return (
      <span className="inline-flex items-center rounded border border-[#16324A]/20 bg-[#F2F6FA] px-2 py-0.5 text-xs font-semibold text-[#16324A] whitespace-nowrap">
        Plano Luxo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700 whitespace-nowrap">
      Plano Normal
    </span>
  );
};

export const ClientStatusBadge: React.FC<{ status: ClientStatus }> = ({ status }) => {
  if (status === 'ativo') {
    return (
      <span className="inline-flex items-center rounded border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-700">
        Ativo
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">
      Inativo
    </span>
  );
};

import React from 'react';
import { ArrowLeft, Pencil, FileDown, Info } from 'lucide-react';
import type { Client } from '../../types';
import { useApp } from '../../context/AppContext';
import { exportAssociationContractPdf } from '../../services/pdfExport';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { AttachmentUploader } from '../../components/ui/AttachmentUploader';
import { PlanBadge } from '../../components/ui/Badge';

interface AssociationContractViewPageProps {
  client: Client;
}

export const AssociationContractViewPage: React.FC<AssociationContractViewPageProps> = ({
  client,
}) => {
  const { setClientView, addToast } = useApp();
  const contract = client.contrato;

  if (!contract) {
    return null;
  }

  const handleExportPdf = () => {
    exportAssociationContractPdf(client);
    addToast({
      type: 'success',
      title: 'PDF exportado',
      description: `Espelho do contrato ${contract.numeroContrato} gerado para download.`,
    });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setClientView({ type: 'detail', clientId: client.id })}
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Voltar para página do cliente"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">
                Contrato {contract.numeroContrato}
              </h1>
              <PlanBadge plan={client.plano} />
            </div>
            <p className="text-xs text-slate-500">
              Titular: {client.nomeCompleto} ({client.codigo}) · Assinado em{' '}
              {formatDate(contract.dataAssinatura)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setClientView({ type: 'contract-form', clientId: client.id })}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" />
            Editar informações
          </button>
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2537] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
          >
            <FileDown className="h-4 w-4" />
            Exportar contrato em PDF
          </button>
        </div>
      </div>

      {/* Aviso diferenciando espelho digital do contrato físico original */}
      <div className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-[#F2F6FA] px-4 py-3 text-xs text-slate-700">
        <Info className="h-4 w-4 shrink-0 text-[#16324A] mt-0.5" />
        <p>
          <strong>Documento físico original:</strong> as fotografias digitalizadas abaixo representam
          o contrato físico assinado pelas partes. O PDF exportado pelo sistema serve exclusivamente
          como espelho administrativo para consulta e não contém assinatura digital.
        </p>
      </div>

      {/* Dados consolidados */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
            Informações do titular
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Nome completo</dt>
              <dd className="font-medium text-slate-900">{client.nomeCompleto}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">CPF</dt>
              <dd className="font-mono text-slate-800">{client.cpf}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">RG</dt>
              <dd className="text-slate-800">{client.rg || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Telefone</dt>
              <dd className="text-slate-800">{client.telefone}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Nascimento</dt>
              <dd className="text-slate-800">{formatDate(client.dataNascimento)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Endereço</dt>
              <dd className="text-slate-800">
                {client.endereco.rua}, {client.endereco.numero} — {client.endereco.bairro},{' '}
                {client.endereco.cidade}/{client.endereco.estado}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
            Dados contratuais e plano
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Número do contrato</dt>
              <dd className="font-mono font-semibold text-slate-900">{contract.numeroContrato}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Data de assinatura</dt>
              <dd className="text-slate-900">{formatDate(contract.dataAssinatura)}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Plano contratado</dt>
              <dd className="font-medium text-slate-900">
                {client.plano === 'luxo' ? 'Plano Luxo' : 'Plano Normal'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Valor da mensalidade</dt>
              <dd className="font-semibold text-slate-900">
                {formatCurrency(client.valorMensalidade)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Carência</dt>
              <dd className="text-slate-800">{contract.carenciaDias} dias</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Vencimento mensal</dt>
              <dd className="text-slate-800">Todo dia {client.diaVencimento}</dd>
            </div>
            {(contract.testemunha1 || contract.testemunha2) && (
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Testemunhas</dt>
                <dd className="text-slate-800">
                  {[contract.testemunha1, contract.testemunha2].filter(Boolean).join(' · ')}
                </dd>
              </div>
            )}
            {contract.clausulasObservacoes && (
              <div className="col-span-2">
                <dt className="text-xs text-slate-500">Cláusulas e observações</dt>
                <dd className="text-slate-700">{contract.clausulasObservacoes}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      {/* Dependentes, se houver */}
      {client.plano === 'luxo' && client.dependentes.length > 0 && (
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
            Dependentes cobertos ({client.dependentes.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2">Nome completo</th>
                  <th className="px-3 py-2">Parentesco</th>
                  <th className="px-3 py-2">Data de nascimento</th>
                  <th className="px-3 py-2">CPF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {client.dependentes.map((dep) => (
                  <tr key={dep.id}>
                    <td className="px-4 py-2 font-medium text-slate-900">{dep.nomeCompleto}</td>
                    <td className="px-3 py-2 text-slate-600">{dep.parentesco}</td>
                    <td className="px-3 py-2 text-slate-600">{formatDate(dep.dataNascimento)}</td>
                    <td className="px-3 py-2 font-mono text-xs text-slate-500">{dep.cpf || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Imagens do contrato físico original */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <AttachmentUploader
          label="Imagens do contrato físico original assinado"
          description="Clique em qualquer página para ampliar ou use o ícone de download para baixar o arquivo original."
          readOnly
          attachments={contract.anexos}
        />
      </section>
    </div>
  );
};

import React from 'react';
import { ArrowLeft, FileDown, Info } from 'lucide-react';
import type { FuneralService } from '../../types';
import { useApp } from '../../context/AppContext';
import { exportServiceContractPdf } from '../../services/pdfExport';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { AttachmentUploader } from '../../components/ui/AttachmentUploader';

interface ServiceContractViewPageProps {
  service: FuneralService;
}

export const ServiceContractViewPage: React.FC<ServiceContractViewPageProps> = ({ service }) => {
  const { setServiceView, addToast } = useApp();
  const selectedExpenses = service.despesas.filter((d) => d.selecionado);

  const handleExportPdf = () => {
    exportServiceContractPdf(service);
    addToast({
      type: 'success',
      title: 'PDF exportado',
      description: `Contrato do serviço ${service.numeroServico} gerado para download.`,
    });
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setServiceView({ type: 'detail', serviceId: service.id })}
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Voltar para detalhes do serviço"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              Contrato do Serviço — {service.numeroServico}
            </h1>
            <p className="text-xs text-slate-500">
              Falecido: {service.falecido.nomeCompleto} · Responsável:{' '}
              {service.responsavel.nomeCompleto}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleExportPdf}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
        >
          <FileDown className="h-4 w-4" />
          Exportar em PDF
        </button>
      </div>

      {/* Aviso de diferenciação */}
      <div className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-[#F2F6FA] px-4 py-3 text-xs text-slate-700">
        <Info className="h-4 w-4 shrink-0 text-[#16324A] mt-0.5" />
        <p>
          <strong>Contrato físico assinado:</strong> as fotografias originais assinadas pelo
          responsável estão arquivadas abaixo. O PDF gerado pelo sistema reproduz as informações
          cadastradas em formato organizado para conferência, sem simular assinaturas.
        </p>
      </div>

      {/* Resumo contratual */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
            Responsável contratante
          </h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Nome</dt>
              <dd className="font-medium text-slate-900">{service.responsavel.nomeCompleto}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">CPF</dt>
              <dd className="font-mono text-slate-800">{service.responsavel.cpf}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">RG</dt>
              <dd className="text-slate-800">{service.responsavel.rg || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Parentesco</dt>
              <dd className="text-slate-800">{service.responsavel.parentesco}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Data da contratação</dt>
              <dd className="text-slate-800">{formatDate(service.dataContratacao)}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-5">
          <h2 className="mb-3 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
            Resumo do serviço e valores
          </h2>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Falecido</dt>
              <dd className="font-medium text-slate-900">{service.falecido.nomeCompleto}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Data do óbito</dt>
              <dd className="text-slate-800">{formatDate(service.falecido.dataObito)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Itens contratados</dt>
              <dd className="text-slate-800">{selectedExpenses.length} itens</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Forma de pagamento</dt>
              <dd className="text-slate-800">{service.formaPagamento || '—'}</dd>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-2">
              <dt className="font-semibold text-slate-900">Valor total</dt>
              <dd className="text-base font-bold text-[#0F2537]">
                {formatCurrency(service.valorTotal)}
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Fotografias do contrato físico assinado */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <AttachmentUploader
          label="Fotografias do contrato físico assinado"
          description="Clique para ampliar ou baixar as imagens originais arquivadas."
          readOnly
          attachments={service.anexosContrato}
        />
      </section>
    </div>
  );
};

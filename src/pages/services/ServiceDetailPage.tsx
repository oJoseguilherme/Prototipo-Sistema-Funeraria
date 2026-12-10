import React, { useState } from 'react';
import {
  ArrowLeft,
  Pencil,
  FileText,
  FileCheck2,
  User,
  UserPlus,
  Calendar,
  Receipt,
} from 'lucide-react';
import type { FuneralService } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { Modal } from '../../components/ui/Modal';
import { AttachmentUploader } from '../../components/ui/AttachmentUploader';

interface ServiceDetailPageProps {
  service: FuneralService;
}

export const ServiceDetailPage: React.FC<ServiceDetailPageProps> = ({ service }) => {
  const { data, setServiceView, navigateToNewClientFromService, navigateToClientDetail } = useApp();
  const [doModalOpen, setDoModalOpen] = useState(false);

  const selectedExpenses = service.despesas.filter((d) => d.selecionado);
  const hasDO = service.anexosDeclaracaoObito.length > 0;

  const respCpfDigits = service.responsavel.cpf.replace(/\D/g, '');
  const existingClient =
    respCpfDigits.length > 0
      ? data.clients.find((c) => c.cpf.replace(/\D/g, '') === respCpfDigits)
      : undefined;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="rounded-md border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <button
              type="button"
              onClick={() => setServiceView({ type: 'list' })}
              className="mt-0.5 rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
              aria-label="Voltar para lista de serviços"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">
                  {service.falecido.nomeCompleto}
                </h1>
                <span className="rounded bg-[#F2F6FA] px-2 py-0.5 font-mono text-xs font-semibold text-[#16324A]">
                  {service.numeroServico}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Contratado em {formatDate(service.dataContratacao)} · Responsável:{' '}
                <strong className="text-slate-700">{service.responsavel.nomeCompleto}</strong> (
                {service.responsavel.parentesco})
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {existingClient ? (
              <button
                type="button"
                onClick={() => navigateToClientDetail(existingClient.id)}
                className="inline-flex items-center gap-1.5 rounded-md border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100"
              >
                <User className="h-4 w-4" />
                Responsável já é cliente
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigateToNewClientFromService(service)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#16324A] bg-white px-3.5 py-2 text-sm font-medium text-[#0F2537] hover:bg-[#F2F6FA]"
              >
                <UserPlus className="h-4 w-4" />
                Cadastrar responsável como cliente
              </button>
            )}

            <button
              type="button"
              onClick={() => setServiceView({ type: 'edit', serviceId: service.id })}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Pencil className="h-4 w-4" />
              Editar serviço
            </button>

            <button
              type="button"
              onClick={() => setServiceView({ type: 'contract-view', serviceId: service.id })}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#0F2537] px-3.5 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
            >
              <FileText className="h-4 w-4" />
              Acessar contrato
            </button>

            {hasDO && (
              <button
                type="button"
                onClick={() => setDoModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#16324A] bg-[#F2F6FA] px-3.5 py-2 text-sm font-medium text-[#0F2537] hover:bg-[#E8EFF5]"
              >
                <FileCheck2 className="h-4 w-4" />
                Visualizar declaração de óbito
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dados do responsável e do falecido */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
            <User className="h-4 w-4 text-[#16324A]" />
            <h2 className="text-sm font-semibold text-slate-900">Dados do responsável</h2>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Nome completo</dt>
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
              <dt className="text-xs text-slate-500">Telefone</dt>
              <dd className="text-slate-800">{service.responsavel.telefone || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Parentesco</dt>
              <dd className="text-slate-800">{service.responsavel.parentesco}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Endereço</dt>
              <dd className="text-slate-800">{service.responsavel.endereco || '—'}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2">
            <Calendar className="h-4 w-4 text-[#16324A]" />
            <h2 className="text-sm font-semibold text-slate-900">Dados do falecido e funeral</h2>
          </div>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-slate-500">Data e hora do óbito</dt>
              <dd className="font-medium text-slate-900">
                {formatDate(service.falecido.dataObito)}{' '}
                {service.falecido.horarioObito ? `às ${service.falecido.horarioObito}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Local do óbito</dt>
              <dd className="text-slate-800">{service.falecido.localObito || '—'}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-slate-500">Causa do óbito</dt>
              <dd className="text-slate-800">{service.falecido.causaObito || 'Não informada'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Médico / CRM</dt>
              <dd className="text-slate-800">
                {service.falecido.medicoResponsavel
                  ? `${service.falecido.medicoResponsavel} ${
                      service.falecido.crmMedico ? `(${service.falecido.crmMedico})` : ''
                    }`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Nº Declaração de Óbito</dt>
              <dd className="font-mono text-xs text-slate-800">
                {service.falecido.numeroDeclaracaoObito || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Local do velório</dt>
              <dd className="text-slate-800">{service.falecido.localVelorio || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cemitério</dt>
              <dd className="text-slate-800">{service.falecido.cemiterio || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Sepultamento</dt>
              <dd className="text-slate-800">
                {service.falecido.dataSepultamento
                  ? `${formatDate(service.falecido.dataSepultamento)} ${
                      service.falecido.horarioSepultamento
                        ? `às ${service.falecido.horarioSepultamento}`
                        : ''
                    }`
                  : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Jazigo / Quadra</dt>
              <dd className="text-slate-800">{service.falecido.jazigoQuadra || '—'}</dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Serviços contratados e valores */}
      <section className="rounded-md border border-slate-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Receipt className="h-4 w-4 text-[#16324A]" />
            <h2 className="text-sm font-semibold text-slate-900">
              Serviços contratados e despesas ({selectedExpenses.length})
            </h2>
          </div>
          {service.formaPagamento && (
            <span className="text-xs text-slate-500">
              Pagamento: <strong className="text-slate-800">{service.formaPagamento}</strong>
            </span>
          )}
        </div>

        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
            <tr>
              <th className="px-5 py-2.5">Descrição</th>
              <th className="px-5 py-2.5 text-right">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {selectedExpenses.map((item) => (
              <tr key={item.id}>
                <td className="px-5 py-2.5 text-slate-800">{item.descricao}</td>
                <td className="px-5 py-2.5 text-right font-mono text-slate-800">
                  {formatCurrency(item.valor)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50">
              <td className="px-5 py-3 text-sm font-semibold text-slate-900">Valor total</td>
              <td className="px-5 py-3 text-right text-base font-bold text-[#0F2537]">
                {formatCurrency(service.valorTotal)}
              </td>
            </tr>
          </tfoot>
        </table>

        {service.observacoes && (
          <div className="border-t border-slate-200 px-5 py-3.5 text-sm">
            <span className="text-xs font-semibold text-slate-500">Observações: </span>
            <span className="text-slate-700">{service.observacoes}</span>
          </div>
        )}
      </section>

      {/* Modal de Declaração de Óbito */}
      <Modal
        open={doModalOpen}
        onClose={() => setDoModalOpen(false)}
        title="Declaração de óbito"
        subtitle={`${service.falecido.nomeCompleto} — ${
          service.falecido.numeroDeclaracaoObito || service.numeroServico
        }`}
        size="xl"
      >
        <AttachmentUploader
          label="Documentos anexados da Declaração de Óbito"
          description="Clique na imagem para ampliar ou utilize o botão de download."
          readOnly
          attachments={service.anexosDeclaracaoObito}
        />
      </Modal>
    </div>
  );
};

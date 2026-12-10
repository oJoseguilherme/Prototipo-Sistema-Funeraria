import React, { useMemo, useState } from 'react';
import { ArrowLeft, Save, Plus, Trash2, AlertCircle } from 'lucide-react';
import type { AttachmentRef, FuneralService, ServiceExpenseItem } from '../../types';
import { useApp } from '../../context/AppContext';
import { DEFAULT_SERVICE_EXPENSES } from '../../services/seedData';
import { formatCurrency, generateId, getTodayISO, maskCPF, maskPhone } from '../../utils/formatters';
import { AttachmentUploader } from '../../components/ui/AttachmentUploader';

interface ServiceFormPageProps {
  existingService?: FuneralService;
}

export const ServiceFormPage: React.FC<ServiceFormPageProps> = ({ existingService }) => {
  const { addService, updateService, setServiceView, addToast } = useApp();
  const isEditing = Boolean(existingService);

  const [dataContratacao, setDataContratacao] = useState(
    existingService?.dataContratacao ?? getTodayISO()
  );

  // Responsável
  const [respNome, setRespNome] = useState(existingService?.responsavel.nomeCompleto ?? '');
  const [respCpf, setRespCpf] = useState(existingService?.responsavel.cpf ?? '');
  const [respRg, setRespRg] = useState(existingService?.responsavel.rg ?? '');
  const [respTelefone, setRespTelefone] = useState(existingService?.responsavel.telefone ?? '');
  const [respEndereco, setRespEndereco] = useState(existingService?.responsavel.endereco ?? '');
  const [respParentesco, setRespParentesco] = useState(
    existingService?.responsavel.parentesco ?? 'Filho(a)'
  );
  const [respProfissao, setRespProfissao] = useState(existingService?.responsavel.profissao ?? '');

  // Falecido
  const [falNome, setFalNome] = useState(existingService?.falecido.nomeCompleto ?? '');
  const [falNascimento, setFalNascimento] = useState(
    existingService?.falecido.dataNascimento ?? ''
  );
  const [falCpf, setFalCpf] = useState(existingService?.falecido.cpf ?? '');
  const [dataObito, setDataObito] = useState(existingService?.falecido.dataObito ?? getTodayISO());
  const [horarioObito, setHorarioObito] = useState(existingService?.falecido.horarioObito ?? '');
  const [localObito, setLocalObito] = useState(existingService?.falecido.localObito ?? '');
  const [causaObito, setCausaObito] = useState(existingService?.falecido.causaObito ?? '');
  const [medicoResponsavel, setMedicoResponsavel] = useState(
    existingService?.falecido.medicoResponsavel ?? ''
  );
  const [crmMedico, setCrmMedico] = useState(existingService?.falecido.crmMedico ?? '');
  const [numeroDO, setNumeroDO] = useState(
    existingService?.falecido.numeroDeclaracaoObito ?? ''
  );
  const [localVelorio, setLocalVelorio] = useState(existingService?.falecido.localVelorio ?? '');
  const [cemiterio, setCemiterio] = useState(existingService?.falecido.cemiterio ?? '');
  const [dataSepultamento, setDataSepultamento] = useState(
    existingService?.falecido.dataSepultamento ?? getTodayISO()
  );
  const [horarioSepultamento, setHorarioSepultamento] = useState(
    existingService?.falecido.horarioSepultamento ?? ''
  );
  const [jazigoQuadra, setJazigoQuadra] = useState(existingService?.falecido.jazigoQuadra ?? '');

  // Despesas
  const [despesas, setDespesas] = useState<ServiceExpenseItem[]>(() => {
    if (existingService) return existingService.despesas;
    return DEFAULT_SERVICE_EXPENSES.map((item) => ({
      ...item,
      id: generateId('exp'),
    }));
  });
  const [customDesc, setCustomDesc] = useState('');
  const [customVal, setCustomVal] = useState('');

  const [formaPagamento, setFormaPagamento] = useState(
    existingService?.formaPagamento ?? 'PIX'
  );
  const [observacoes, setObservacoes] = useState(existingService?.observacoes ?? '');

  // Anexos
  const [anexosContrato, setAnexosContrato] = useState<AttachmentRef[]>(
    existingService?.anexosContrato ?? []
  );
  const [anexosDO, setAnexosDO] = useState<AttachmentRef[]>(
    existingService?.anexosDeclaracaoObito ?? []
  );

  const [error, setError] = useState('');

  const valorTotal = useMemo(
    () =>
      despesas
        .filter((d) => d.selecionado)
        .reduce((acc, item) => acc + (Number.isFinite(item.valor) ? item.valor : 0), 0),
    [despesas]
  );

  const toggleExpense = (id: string) => {
    setDespesas((prev) =>
      prev.map((d) => (d.id === id ? { ...d, selecionado: !d.selecionado } : d))
    );
  };

  const updateExpenseValue = (id: string, val: string) => {
    const num = Number(val.replace(',', '.'));
    setDespesas((prev) =>
      prev.map((d) => (d.id === id ? { ...d, valor: Number.isFinite(num) ? num : 0 } : d))
    );
  };

  const handleAddCustomExpense = () => {
    const num = Number(customVal.replace(',', '.'));
    if (!customDesc.trim() || !Number.isFinite(num) || num < 0) {
      addToast({
        type: 'warning',
        title: 'Despesa incompleta',
        description: 'Informe a descrição e o valor da despesa personalizada.',
      });
      return;
    }
    setDespesas((prev) => [
      ...prev,
      {
        id: generateId('exp'),
        descricao: customDesc.trim(),
        selecionado: true,
        valor: num,
        personalizado: true,
      },
    ]);
    setCustomDesc('');
    setCustomVal('');
  };

  const removeCustomExpense = (id: string) => {
    setDespesas((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!respNome.trim() || !respCpf.trim() || !falNome.trim() || !dataObito) {
      setError(
        'Preencha os campos obrigatórios: Nome e CPF do responsável, Nome do falecido e Data do óbito.'
      );
      return;
    }

    if (despesas.filter((d) => d.selecionado).length === 0) {
      setError('Selecione ao menos um item de serviço/despesa funerária.');
      return;
    }

    if (anexosContrato.length === 0) {
      setError(
        'É obrigatório anexar ao menos uma fotografia do contrato físico assinado de prestação de serviço.'
      );
      return;
    }

    const payload = {
      dataContratacao,
      responsavel: {
        nomeCompleto: respNome.trim(),
        cpf: respCpf.trim(),
        rg: respRg.trim(),
        telefone: respTelefone.trim(),
        endereco: respEndereco.trim(),
        parentesco: respParentesco.trim(),
        profissao: respProfissao.trim() || undefined,
      },
      falecido: {
        nomeCompleto: falNome.trim(),
        dataNascimento: falNascimento || undefined,
        cpf: falCpf.trim() || undefined,
        dataObito,
        horarioObito: horarioObito.trim(),
        localObito: localObito.trim(),
        causaObito: causaObito.trim() || undefined,
        medicoResponsavel: medicoResponsavel.trim() || undefined,
        crmMedico: crmMedico.trim() || undefined,
        numeroDeclaracaoObito: numeroDO.trim() || undefined,
        localVelorio: localVelorio.trim() || undefined,
        cemiterio: cemiterio.trim() || undefined,
        dataSepultamento: dataSepultamento || undefined,
        horarioSepultamento: horarioSepultamento.trim() || undefined,
        jazigoQuadra: jazigoQuadra.trim() || undefined,
      },
      despesas,
      valorTotal,
      formaPagamento: formaPagamento.trim() || undefined,
      observacoes: observacoes.trim() || undefined,
      anexosContrato,
      anexosDeclaracaoObito: anexosDO,
    };

    if (existingService) {
      updateService(existingService.id, payload);
      addToast({
        type: 'success',
        title: 'Serviço atualizado',
        description: `Serviço ${existingService.numeroServico} atualizado com sucesso.`,
      });
      setServiceView({ type: 'detail', serviceId: existingService.id });
    } else {
      const created = addService(payload);
      addToast({
        type: 'success',
        title: 'Serviço funerário registrado',
        description: `${created.numeroServico} — ${created.falecido.nomeCompleto} (${formatCurrency(
          created.valorTotal
        )}).`,
      });
      setServiceView({ type: 'detail', serviceId: created.id });
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              existingService
                ? setServiceView({ type: 'detail', serviceId: existingService.id })
                : setServiceView({ type: 'list' })
            }
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {isEditing
                ? `Editar serviço — ${existingService?.numeroServico}`
                : 'Novo serviço funerário'}
            </h1>
            <p className="text-xs text-slate-500">
              Contratação independente — não exige vínculo com cliente associado.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              existingService
                ? setServiceView({ type: 'detail', serviceId: existingService.id })
                : setServiceView({ type: 'list' })
            }
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white hover:bg-[#16324A]"
          >
            <Save className="h-4 w-4" />
            {isEditing ? 'Salvar alterações' : 'Registrar serviço'}
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Seção 1: Dados do responsável */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          1. Dados do responsável contratante
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label className="form-label">Nome completo *</label>
            <input
              type="text"
              required
              value={respNome}
              onChange={(e) => setRespNome(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">CPF *</label>
            <input
              type="text"
              required
              value={respCpf}
              onChange={(e) => setRespCpf(maskCPF(e.target.value))}
              placeholder="000.000.000-00"
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">RG</label>
            <input
              type="text"
              value={respRg}
              onChange={(e) => setRespRg(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Data contratação</label>
            <input
              type="date"
              value={dataContratacao}
              onChange={(e) => setDataContratacao(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Telefone</label>
            <input
              type="text"
              value={respTelefone}
              onChange={(e) => setRespTelefone(maskPhone(e.target.value))}
              placeholder="(00) 00000-0000"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Grau de parentesco</label>
            <input
              type="text"
              value={respParentesco}
              onChange={(e) => setRespParentesco(e.target.value)}
              placeholder="Ex: Filho(a), Cônjuge"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Profissão (opcional)</label>
            <input
              type="text"
              value={respProfissao}
              onChange={(e) => setRespProfissao(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-12">
            <label className="form-label">Endereço completo</label>
            <input
              type="text"
              value={respEndereco}
              onChange={(e) => setRespEndereco(e.target.value)}
              placeholder="Rua, número, bairro, cidade/UF"
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 2: Dados do falecido e sepultamento */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          2. Dados do falecido, óbito e sepultamento
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="form-label">Nome completo do falecido *</label>
            <input
              type="text"
              required
              value={falNome}
              onChange={(e) => setFalNome(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Data de nascimento</label>
            <input
              type="date"
              value={falNascimento}
              onChange={(e) => setFalNascimento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">CPF do falecido (opcional)</label>
            <input
              type="text"
              value={falCpf}
              onChange={(e) => setFalCpf(maskCPF(e.target.value))}
              className="form-input"
            />
          </div>

          <div className="md:col-span-3">
            <label className="form-label">Data do óbito *</label>
            <input
              type="date"
              required
              value={dataObito}
              onChange={(e) => setDataObito(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Horário do óbito</label>
            <input
              type="time"
              value={horarioObito}
              onChange={(e) => setHorarioObito(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Local do óbito</label>
            <input
              type="text"
              value={localObito}
              onChange={(e) => setLocalObito(e.target.value)}
              placeholder="Ex: Santa Casa / Residência"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Nº Declaração de Óbito</label>
            <input
              type="text"
              value={numeroDO}
              onChange={(e) => setNumeroDO(e.target.value)}
              placeholder="Ex: DO-2026-000000"
              className="form-input"
            />
          </div>

          <div className="md:col-span-5">
            <label className="form-label">Causa do óbito (quando informada)</label>
            <input
              type="text"
              value={causaObito}
              onChange={(e) => setCausaObito(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Médico atestante</label>
            <input
              type="text"
              value={medicoResponsavel}
              onChange={(e) => setMedicoResponsavel(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">CRM</label>
            <input
              type="text"
              value={crmMedico}
              onChange={(e) => setCrmMedico(e.target.value)}
              placeholder="CRM-SP 000000"
              className="form-input"
            />
          </div>

          <div className="md:col-span-4">
            <label className="form-label">Local do velório</label>
            <input
              type="text"
              value={localVelorio}
              onChange={(e) => setLocalVelorio(e.target.value)}
              placeholder="Ex: Velório Municipal — Sala 02"
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Cemitério</label>
            <input
              type="text"
              value={cemiterio}
              onChange={(e) => setCemiterio(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Data sepultamento</label>
            <input
              type="date"
              value={dataSepultamento}
              onChange={(e) => setDataSepultamento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Horário</label>
            <input
              type="time"
              value={horarioSepultamento}
              onChange={(e) => setHorarioSepultamento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Jazigo / Quadra</label>
            <input
              type="text"
              value={jazigoQuadra}
              onChange={(e) => setJazigoQuadra(e.target.value)}
              placeholder="Ex: Quadra 12 — Jazigo 45"
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 3: Serviços e despesas */}
      <section className="rounded-md border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <h2 className="text-sm font-semibold text-slate-900">
            3. Serviços contratados e despesas funerárias
          </h2>
          <span className="text-xs text-slate-500">
            Marque os itens contratados e ajuste os valores individuais
          </span>
        </div>

        <div className="overflow-x-auto rounded-md border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="w-12 px-3 py-2.5 text-center">Incluir</th>
                <th className="px-3 py-2.5">Descrição do serviço / despesa</th>
                <th className="w-44 px-3 py-2.5 text-right">Valor (R$)</th>
                <th className="w-12 px-3 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {despesas.map((item) => (
                <tr key={item.id} className={item.selecionado ? 'bg-white' : 'bg-slate-50/50'}>
                  <td className="px-3 py-2 text-center">
                    <input
                      type="checkbox"
                      checked={item.selecionado}
                      onChange={() => toggleExpense(item.id)}
                      className="h-4 w-4 rounded border-slate-300 text-[#0F2537] focus:ring-[#0F2537]"
                    />
                  </td>
                  <td
                    className={`px-3 py-2 ${
                      item.selecionado ? 'font-medium text-slate-900' : 'text-slate-400'
                    }`}
                  >
                    {item.descricao}
                    {item.personalizado && (
                      <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                        Personalizado
                      </span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      disabled={!item.selecionado}
                      value={item.valor}
                      onChange={(e) => updateExpenseValue(item.id, e.target.value)}
                      className="form-input text-right font-mono"
                    />
                  </td>
                  <td className="px-3 py-2 text-center">
                    {item.personalizado && (
                      <button
                        type="button"
                        onClick={() => removeCustomExpense(item.id)}
                        className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Remover despesa personalizada"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Adicionar despesa personalizada */}
        <div className="grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3.5 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label className="form-label">Adicionar outra despesa personalizada</label>
            <input
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="Ex: Coroa extra, taxa de cremação, traslado intermunicipal..."
              className="form-input"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="form-label">Valor (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={customVal}
              onChange={(e) => setCustomVal(e.target.value)}
              placeholder="0,00"
              className="form-input"
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <button
              type="button"
              onClick={handleAddCustomExpense}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-[#16324A] bg-white px-3 py-2 text-xs font-medium text-[#0F2537] hover:bg-[#F2F6FA]"
            >
              <Plus className="h-3.5 w-3.5" />
              Adicionar
            </button>
          </div>
        </div>

        {/* Total destacado + forma de pagamento e observações */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md bg-[#0F2537] px-5 py-4 text-white">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-300">
              Valor total do serviço funerário
            </p>
            <p className="text-xs text-slate-400">
              {despesas.filter((d) => d.selecionado).length} item(ns) selecionado(s)
            </p>
          </div>
          <div className="text-2xl font-bold tracking-tight">{formatCurrency(valorTotal)}</div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="form-label">Forma de pagamento combinada</label>
            <input
              type="text"
              value={formaPagamento}
              onChange={(e) => setFormaPagamento(e.target.value)}
              placeholder="Ex: PIX, Dinheiro, Cartão..."
              className="form-input"
            />
          </div>
          <div className="md:col-span-8">
            <label className="form-label">Observações gerais</label>
            <input
              type="text"
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Anotações adicionais sobre o atendimento..."
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 4: Documentos */}
      <section className="rounded-md border border-slate-200 bg-white p-5 space-y-6">
        <h2 className="border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          4. Documentos digitalizados
        </h2>

        <AttachmentUploader
          label="Fotografias do contrato físico assinado"
          description="Obrigatório: anexe as fotos do contrato de prestação de serviço assinado pelo responsável."
          required
          attachments={anexosContrato}
          onChange={setAnexosContrato}
        />

        <div className="border-t border-slate-100 pt-5">
          <AttachmentUploader
            label="Declaração de óbito (opcional)"
            description="Anexe fotografias da declaração de óbito caso já esteja disponível."
            attachments={anexosDO}
            onChange={setAnexosDO}
          />
        </div>
      </section>
    </form>
  );
};

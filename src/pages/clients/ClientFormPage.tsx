import React, { useState } from 'react';
import { ArrowLeft, Save, Plus, Trash2, Pencil, Users, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Client, ClientPrefillData, ClientStatus, Dependent, PlanType } from '../../types';
import {
  generateId,
  getTodayISO,
  maskCPF,
  maskPhone,
  parseAddressString,
} from '../../utils/formatters';

interface ClientFormPageProps {
  existingClient?: Client;
  prefill?: ClientPrefillData;
}

const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const ClientFormPage: React.FC<ClientFormPageProps> = ({ existingClient, prefill }) => {
  const { data, addClient, updateClient, setClientView, addToast } = useApp();
  const isEditing = Boolean(existingClient);

  const [sourceServiceNumber, setSourceServiceNumber] = useState<string | undefined>(
    prefill?.sourceServiceNumber
  );

  const [nomeCompleto, setNomeCompleto] = useState(
    existingClient?.nomeCompleto ?? prefill?.nomeCompleto ?? ''
  );
  const [cpf, setCpf] = useState(existingClient?.cpf ?? prefill?.cpf ?? '');
  const [rg, setRg] = useState(existingClient?.rg ?? prefill?.rg ?? '');
  const [dataNascimento, setDataNascimento] = useState(existingClient?.dataNascimento ?? '');
  const [telefone, setTelefone] = useState(existingClient?.telefone ?? prefill?.telefone ?? '');
  const [estadoCivil, setEstadoCivil] = useState(
    existingClient?.estadoCivil ?? prefill?.estadoCivil ?? 'Casado(a)'
  );
  const [profissao, setProfissao] = useState(existingClient?.profissao ?? prefill?.profissao ?? '');
  const [filiacao, setFiliacao] = useState(existingClient?.filiacao ?? '');

  const [rua, setRua] = useState(existingClient?.endereco.rua ?? prefill?.endereco?.rua ?? '');
  const [numero, setNumero] = useState(
    existingClient?.endereco.numero ?? prefill?.endereco?.numero ?? ''
  );
  const [bairro, setBairro] = useState(
    existingClient?.endereco.bairro ?? prefill?.endereco?.bairro ?? ''
  );
  const [cidade, setCidade] = useState(
    existingClient?.endereco.cidade ?? (prefill?.endereco?.cidade || 'São Carlos')
  );
  const [estado, setEstado] = useState(
    existingClient?.endereco.estado ?? (prefill?.endereco?.estado || 'SP')
  );
  const [pontoReferencia, setPontoReferencia] = useState(
    existingClient?.endereco.pontoReferencia ?? ''
  );

  const [plano, setPlano] = useState<PlanType>(existingClient?.plano ?? 'normal');
  const [valorMensalidade, setValorMensalidade] = useState<string>(
    String(existingClient?.valorMensalidade ?? 50)
  );
  const [dataAdesao, setDataAdesao] = useState(existingClient?.dataAdesao ?? getTodayISO());
  const [diaVencimento, setDiaVencimento] = useState<string>(
    String(existingClient?.diaVencimento ?? 10)
  );
  const [localCobranca, setLocalCobranca] = useState(
    existingClient?.localCobranca ?? 'Escritório da funerária'
  );
  const [observacoes, setObservacoes] = useState(existingClient?.observacoes ?? '');
  const [status, setStatus] = useState<ClientStatus>(existingClient?.status ?? 'ativo');

  const [dependentes, setDependentes] = useState<Dependent[]>(existingClient?.dependentes ?? []);
  const [depNome, setDepNome] = useState('');
  const [depNascimento, setDepNascimento] = useState('');
  const [depParentesco, setDepParentesco] = useState('Cônjuge');
  const [depCpf, setDepCpf] = useState('');
  const [editingDepId, setEditingDepId] = useState<string | null>(null);

  const [error, setError] = useState('');

  const handleImportFromService = (serviceId: string) => {
    const srv = data.services.find((s) => s.id === serviceId);
    if (!srv) return;
    const addr = parseAddressString(srv.responsavel.endereco);
    setNomeCompleto(srv.responsavel.nomeCompleto);
    setCpf(srv.responsavel.cpf);
    setRg(srv.responsavel.rg);
    setTelefone(srv.responsavel.telefone);
    if (srv.responsavel.estadoCivil) setEstadoCivil(srv.responsavel.estadoCivil);
    if (srv.responsavel.profissao) setProfissao(srv.responsavel.profissao);
    if (addr.rua) setRua(addr.rua);
    if (addr.numero) setNumero(addr.numero);
    if (addr.bairro) setBairro(addr.bairro);
    if (addr.cidade) setCidade(addr.cidade);
    if (addr.estado) setEstado(addr.estado);
    setSourceServiceNumber(srv.numeroServico);
    addToast({
      type: 'info',
      title: 'Dados importados do serviço',
      description: `Informações de ${srv.responsavel.nomeCompleto} (${srv.numeroServico}) preenchidas automaticamente.`,
    });
  };

  const handlePlanChange = (nextPlan: PlanType) => {
    setPlano(nextPlan);
    if (!isEditing) {
      if (nextPlan === 'normal' && valorMensalidade === '85') setValorMensalidade('50');
      if (nextPlan === 'luxo' && valorMensalidade === '50') setValorMensalidade('85');
    }
  };

  const handleSaveDependent = () => {
    if (!depNome.trim() || !depNascimento) {
      addToast({
        type: 'warning',
        title: 'Campos obrigatórios do dependente',
        description: 'Informe pelo menos o nome completo e a data de nascimento.',
      });
      return;
    }

    if (editingDepId) {
      setDependentes((prev) =>
        prev.map((d) =>
          d.id === editingDepId
            ? {
                ...d,
                nomeCompleto: depNome.trim(),
                dataNascimento: depNascimento,
                parentesco: depParentesco,
                cpf: depCpf.trim() || undefined,
              }
            : d
        )
      );
      setEditingDepId(null);
    } else {
      setDependentes((prev) => [
        ...prev,
        {
          id: generateId('dep'),
          nomeCompleto: depNome.trim(),
          dataNascimento: depNascimento,
          parentesco: depParentesco,
          cpf: depCpf.trim() || undefined,
        },
      ]);
    }

    setDepNome('');
    setDepNascimento('');
    setDepParentesco('Cônjuge');
    setDepCpf('');
  };

  const handleEditDependent = (dep: Dependent) => {
    setEditingDepId(dep.id);
    setDepNome(dep.nomeCompleto);
    setDepNascimento(dep.dataNascimento);
    setDepParentesco(dep.parentesco);
    setDepCpf(dep.cpf ?? '');
  };

  const handleRemoveDependent = (depId: string) => {
    setDependentes((prev) => prev.filter((d) => d.id !== depId));
    if (editingDepId === depId) {
      setEditingDepId(null);
      setDepNome('');
      setDepNascimento('');
      setDepCpf('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nomeCompleto.trim() || !cpf.trim() || !telefone.trim()) {
      setError('Preencha os campos obrigatórios: Nome completo, CPF e Telefone.');
      return;
    }

    const parsedValue = Number(valorMensalidade.replace(',', '.'));
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      setError('Informe um valor de mensalidade válido.');
      return;
    }

    const parsedDay = Math.min(28, Math.max(1, Number(diaVencimento) || 10));

    const payload = {
      nomeCompleto: nomeCompleto.trim(),
      cpf: cpf.trim(),
      rg: rg.trim(),
      dataNascimento,
      telefone: telefone.trim(),
      estadoCivil,
      profissao: profissao.trim(),
      filiacao: filiacao.trim(),
      endereco: {
        rua: rua.trim(),
        numero: numero.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        estado,
        pontoReferencia: pontoReferencia.trim() || undefined,
      },
      plano,
      valorMensalidade: parsedValue,
      dataAdesao,
      diaVencimento: parsedDay,
      localCobranca: localCobranca.trim(),
      observacoes: observacoes.trim() || undefined,
      status,
      dependentes: plano === 'luxo' ? dependentes : [],
    };

    if (existingClient) {
      updateClient(existingClient.id, payload);
      addToast({
        type: 'success',
        title: 'Cliente atualizado',
        description: `Os dados de ${payload.nomeCompleto} foram salvos com sucesso.`,
      });
      setClientView({ type: 'detail', clientId: existingClient.id });
    } else {
      const created = addClient(payload);
      addToast({
        type: 'success',
        title: 'Cliente cadastrado',
        description: `${created.nomeCompleto} (${created.codigo}) foi adicionado. Você poderá anexar o contrato quando desejar.`,
      });
      setClientView({ type: 'detail', clientId: created.id });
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
              existingClient
                ? setClientView({ type: 'detail', clientId: existingClient.id })
                : setClientView({ type: 'list' })
            }
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {isEditing ? `Editar cliente — ${existingClient?.codigo}` : 'Novo cliente associado'}
            </h1>
            <p className="text-xs text-slate-500">
              O contrato físico assinado pode ser cadastrado posteriormente na página do cliente.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              existingClient
                ? setClientView({ type: 'detail', clientId: existingClient.id })
                : setClientView({ type: 'list' })
            }
            className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-md bg-[#0F2537] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#16324A]"
          >
            <Save className="h-4 w-4" />
            {isEditing ? 'Salvar alterações' : 'Cadastrar cliente'}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {/* Autopreenchimento a partir de um Serviço Funerário */}
      {!isEditing && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-slate-200 bg-[#F2F6FA] px-4 py-3 text-xs text-slate-700">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 text-[#16324A] mt-0.5" />
            {sourceServiceNumber ? (
              <p>
                Dados do responsável preenchidos automaticamente a partir do serviço{' '}
                <strong className="font-mono text-[#0F2537]">{sourceServiceNumber}</strong>.
                Complete apenas os campos restantes em branco para concluir o cadastro.
              </p>
            ) : (
              <p>
                O responsável por um serviço funerário deseja se tornar associado? Selecione o
                serviço ao lado para preencher os dados automaticamente.
              </p>
            )}
          </div>

          {data.services.length > 0 && (
            <select
              aria-label="Importar responsável de um serviço funerário"
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleImportFromService(e.target.value);
                  e.target.value = '';
                }
              }}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-[#16324A] focus:outline-none"
            >
              <option value="">Puxar responsável de um serviço...</option>
              {data.services.map((srv) => (
                <option key={srv.id} value={srv.id}>
                  {srv.numeroServico} — {srv.responsavel.nomeCompleto} (Falecido:{' '}
                  {srv.falecido.nomeCompleto})
                </option>
              ))}
            </select>
          )}
        </div>
      )}

      {/* Seção 1: Dados pessoais */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          1. Dados pessoais do titular
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="form-label">Nome completo *</label>
            <input
              type="text"
              required
              value={nomeCompleto}
              onChange={(e) => setNomeCompleto(e.target.value)}
              placeholder="Ex: Maria da Silva"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">CPF *</label>
            <input
              type="text"
              required
              value={cpf}
              onChange={(e) => setCpf(maskCPF(e.target.value))}
              placeholder="000.000.000-00"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">RG</label>
            <input
              type="text"
              value={rg}
              onChange={(e) => setRg(e.target.value)}
              placeholder="00.000.000-0"
              className="form-input"
            />
          </div>

          <div className="md:col-span-3">
            <label className="form-label">Data de nascimento</label>
            <input
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Telefone *</label>
            <input
              type="text"
              required
              value={telefone}
              onChange={(e) => setTelefone(maskPhone(e.target.value))}
              placeholder="(00) 00000-0000"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Estado civil</label>
            <select
              value={estadoCivil}
              onChange={(e) => setEstadoCivil(e.target.value)}
              className="form-input"
            >
              <option value="Solteiro(a)">Solteiro(a)</option>
              <option value="Casado(a)">Casado(a)</option>
              <option value="Viúvo(a)">Viúvo(a)</option>
              <option value="Divorciado(a)">Divorciado(a)</option>
              <option value="União Estável">União Estável</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Profissão</label>
            <input
              type="text"
              value={profissao}
              onChange={(e) => setProfissao(e.target.value)}
              placeholder="Ex: Aposentado(a)"
              className="form-input"
            />
          </div>

          <div className="md:col-span-9">
            <label className="form-label">Filiação (nome do pai e da mãe)</label>
            <input
              type="text"
              value={filiacao}
              onChange={(e) => setFiliacao(e.target.value)}
              placeholder="Ex: João da Silva e Ana Maria da Silva"
              className="form-input"
            />
          </div>
          {isEditing && (
            <div className="md:col-span-3">
              <label className="form-label">Situação cadastral</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
                className="form-input"
              >
                <option value="ativo">Ativo</option>
                <option value="inativo">Inativo</option>
              </select>
            </div>
          )}
        </div>
      </section>

      {/* Seção 2: Endereço */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          2. Endereço residencial
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="form-label">Rua / Logradouro</label>
            <input
              type="text"
              value={rua}
              onChange={(e) => setRua(e.target.value)}
              placeholder="Ex: Rua São Sebastião"
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Número</label>
            <input
              type="text"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="123"
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Bairro</label>
            <input
              type="text"
              value={bairro}
              onChange={(e) => setBairro(e.target.value)}
              placeholder="Ex: Centro"
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Cidade</label>
            <input
              type="text"
              value={cidade}
              onChange={(e) => setCidade(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Estado</label>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} className="form-input">
              {ESTADOS_BR.map((uf) => (
                <option key={uf} value={uf}>
                  {uf}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-6">
            <label className="form-label">Ponto de referência</label>
            <input
              type="text"
              value={pontoReferencia}
              onChange={(e) => setPontoReferencia(e.target.value)}
              placeholder="Ex: Próximo à praça central"
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 3: Informações do plano */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          3. Informações do plano e cobrança
        </h2>

        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handlePlanChange('normal')}
            className={`rounded-md border p-3.5 text-left transition-colors ${
              plano === 'normal'
                ? 'border-[#0F2537] bg-[#F2F6FA] ring-1 ring-[#0F2537]'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Plano Normal</span>
              <span className="text-xs font-medium text-slate-500">Somente titular</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Cadastro do titular, controle de mensalidades e contrato de associação. Não permite dependentes.
            </p>
          </button>

          <button
            type="button"
            onClick={() => handlePlanChange('luxo')}
            className={`rounded-md border p-3.5 text-left transition-colors ${
              plano === 'luxo'
                ? 'border-[#0F2537] bg-[#F2F6FA] ring-1 ring-[#0F2537]'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-900">Plano Luxo</span>
              <span className="text-xs font-medium text-[#16324A]">Permite dependentes</span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Cadastro do titular e dependentes, controle de mensalidades e contrato de associação.
            </p>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-3">
            <label className="form-label">Valor da mensalidade (R$) *</label>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={valorMensalidade}
              onChange={(e) => setValorMensalidade(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Data de adesão *</label>
            <input
              type="date"
              required
              value={dataAdesao}
              onChange={(e) => setDataAdesao(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Dia de vencimento</label>
            <input
              type="number"
              min="1"
              max="28"
              value={diaVencimento}
              onChange={(e) => setDiaVencimento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Local de cobrança</label>
            <input
              type="text"
              value={localCobranca}
              onChange={(e) => setLocalCobranca(e.target.value)}
              placeholder="Ex: Residência do associado / Escritório"
              className="form-input"
            />
          </div>
          <div className="md:col-span-12">
            <label className="form-label">Observações</label>
            <textarea
              rows={2}
              value={observacoes}
              onChange={(e) => setObservacoes(e.target.value)}
              placeholder="Informações adicionais sobre cobrança, preferências ou histórico do associado..."
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 4: Dependentes (apenas Plano Luxo) */}
      {plano === 'luxo' && (
        <section className="rounded-md border border-slate-200 bg-white p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#16324A]" />
              <h2 className="text-sm font-semibold text-slate-900">
                4. Dependentes do Plano Luxo ({dependentes.length})
              </h2>
            </div>
            <span className="text-xs text-slate-500">Sem limite fixo de dependentes</span>
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3.5 md:grid-cols-12">
            <div className="md:col-span-4">
              <label className="form-label">Nome completo do dependente</label>
              <input
                type="text"
                value={depNome}
                onChange={(e) => setDepNome(e.target.value)}
                placeholder="Nome completo"
                className="form-input"
              />
            </div>
            <div className="md:col-span-3">
              <label className="form-label">Data de nascimento</label>
              <input
                type="date"
                value={depNascimento}
                onChange={(e) => setDepNascimento(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="md:col-span-2">
              <label className="form-label">Parentesco</label>
              <select
                value={depParentesco}
                onChange={(e) => setDepParentesco(e.target.value)}
                className="form-input"
              >
                <option value="Cônjuge">Cônjuge</option>
                <option value="Filho(a)">Filho(a)</option>
                <option value="Pai">Pai</option>
                <option value="Mãe">Mãe</option>
                <option value="Neto(a)">Neto(a)</option>
                <option value="Irmão(ã)">Irmão(ã)</option>
                <option value="Outro">Outro</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="form-label">CPF (opcional)</label>
              <input
                type="text"
                value={depCpf}
                onChange={(e) => setDepCpf(maskCPF(e.target.value))}
                placeholder="000.000.000-00"
                className="form-input"
              />
            </div>
            <div className="md:col-span-12 flex justify-end gap-2">
              {editingDepId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingDepId(null);
                    setDepNome('');
                    setDepNascimento('');
                    setDepCpf('');
                  }}
                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancelar edição
                </button>
              )}
              <button
                type="button"
                onClick={handleSaveDependent}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#16324A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0F2537]"
              >
                <Plus className="h-3.5 w-3.5" />
                {editingDepId ? 'Atualizar dependente' : 'Adicionar dependente'}
              </button>
            </div>
          </div>

          {dependentes.length > 0 && (
            <div className="mt-4 overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-2.5">Nome completo</th>
                    <th className="px-3 py-2.5">Parentesco</th>
                    <th className="px-3 py-2.5">Nascimento</th>
                    <th className="px-3 py-2.5">CPF</th>
                    <th className="px-4 py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dependentes.map((dep) => (
                    <tr key={dep.id}>
                      <td className="px-4 py-2.5 font-medium text-slate-800">{dep.nomeCompleto}</td>
                      <td className="px-3 py-2.5 text-slate-600">{dep.parentesco}</td>
                      <td className="px-3 py-2.5 text-slate-600">{dep.dataNascimento}</td>
                      <td className="px-3 py-2.5 text-slate-500 font-mono text-xs">
                        {dep.cpf || '—'}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleEditDependent(dep)}
                            className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-[#0F2537]"
                            title="Editar dependente"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveDependent(dep.id)}
                            className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            title="Remover dependente"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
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
      )}
    </form>
  );
};

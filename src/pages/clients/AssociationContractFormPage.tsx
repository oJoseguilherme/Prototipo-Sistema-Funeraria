import React, { useState } from 'react';
import { ArrowLeft, Save, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { AssociationContract, AttachmentRef, Client } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  formatCurrency,
  formatDate,
  generateId,
  getTodayISO,
  maskCPF,
  maskPhone,
} from '../../utils/formatters';
import { AttachmentUploader } from '../../components/ui/AttachmentUploader';

interface AssociationContractFormPageProps {
  client: Client;
}

const ESTADOS_BR = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const AssociationContractFormPage: React.FC<AssociationContractFormPageProps> = ({
  client,
}) => {
  const { saveAssociationContract, updateClient, setClientView, addToast } = useApp();
  const existing = client.contrato;

  const defaultNumber = `CTR-${new Date().getFullYear()}-${client.codigo.replace(/\D/g, '') || '001'}`;

  // Dados do associado autopreenchidos (deixando vazios os que faltam cadastrar para completar aqui mesmo)
  const [nomeCompleto, setNomeCompleto] = useState(client.nomeCompleto ?? '');
  const [cpf, setCpf] = useState(client.cpf ?? '');
  const [rg, setRg] = useState(client.rg ?? '');
  const [dataNascimento, setDataNascimento] = useState(client.dataNascimento ?? '');
  const [telefone, setTelefone] = useState(client.telefone ?? '');
  const [estadoCivil, setEstadoCivil] = useState(client.estadoCivil ?? '');
  const [profissao, setProfissao] = useState(client.profissao ?? '');
  const [filiacao, setFiliacao] = useState(client.filiacao ?? '');

  const [rua, setRua] = useState(client.endereco.rua ?? '');
  const [numero, setNumero] = useState(client.endereco.numero ?? '');
  const [bairro, setBairro] = useState(client.endereco.bairro ?? '');
  const [cidade, setCidade] = useState(client.endereco.cidade ?? '');
  const [estado, setEstado] = useState(client.endereco.estado ?? 'SP');
  const [pontoReferencia, setPontoReferencia] = useState(client.endereco.pontoReferencia ?? '');
  const [localCobranca, setLocalCobranca] = useState(client.localCobranca ?? '');

  // Dados específicos do contrato
  const [numeroContrato, setNumeroContrato] = useState(existing?.numeroContrato ?? defaultNumber);
  const [dataAssinatura, setDataAssinatura] = useState(
    existing?.dataAssinatura ?? client.dataAdesao ?? getTodayISO()
  );
  const [carenciaDias, setCarenciaDias] = useState(String(existing?.carenciaDias ?? 90));
  const [testemunha1, setTestemunha1] = useState(existing?.testemunha1 ?? '');
  const [testemunha2, setTestemunha2] = useState(existing?.testemunha2 ?? '');
  const [clausulasObservacoes, setClausulasObservacoes] = useState(
    existing?.clausulasObservacoes ?? ''
  );
  const [anexos, setAnexos] = useState<AttachmentRef[]>(existing?.anexos ?? []);
  const [error, setError] = useState('');

  // Conta quantos campos básicos vieram vazios no cadastro do cliente
  const missingInitialFields = [
    client.rg,
    client.dataNascimento,
    client.profissao,
    client.filiacao,
    client.endereco.rua,
    client.endereco.bairro,
    client.localCobranca,
  ].filter((v) => !v || !v.trim()).length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!nomeCompleto.trim() || !cpf.trim()) {
      setError('Nome completo e CPF do titular são obrigatórios.');
      return;
    }

    if (!numeroContrato.trim() || !dataAssinatura) {
      setError('Informe o número do contrato e a data de assinatura.');
      return;
    }

    if (anexos.length === 0) {
      setError(
        'É obrigatório anexar ao menos uma fotografia do contrato físico assinado para concluir o cadastro do contrato.'
      );
      return;
    }

    // Atualiza o cadastro do cliente com quaisquer dados complementados nesta tela
    updateClient(client.id, {
      nomeCompleto: nomeCompleto.trim(),
      cpf: cpf.trim(),
      rg: rg.trim(),
      dataNascimento,
      telefone: telefone.trim(),
      estadoCivil: estadoCivil.trim(),
      profissao: profissao.trim(),
      filiacao: filiacao.trim(),
      localCobranca: localCobranca.trim(),
      endereco: {
        rua: rua.trim(),
        numero: numero.trim(),
        bairro: bairro.trim(),
        cidade: cidade.trim(),
        estado,
        pontoReferencia: pontoReferencia.trim() || undefined,
      },
    });

    const now = new Date().toISOString();
    const contract: AssociationContract = {
      id: existing?.id ?? generateId('ctr'),
      numeroContrato: numeroContrato.trim(),
      dataAssinatura,
      carenciaDias: Math.max(0, Number(carenciaDias) || 0),
      testemunha1: testemunha1.trim() || undefined,
      testemunha2: testemunha2.trim() || undefined,
      clausulasObservacoes: clausulasObservacoes.trim() || undefined,
      anexos,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    saveAssociationContract(client.id, contract);
    addToast({
      type: 'success',
      title: existing ? 'Contrato atualizado' : 'Contrato de associação cadastrado',
      description: `Contrato ${contract.numeroContrato} salvo e dados do associado atualizados.`,
    });
    setClientView({ type: 'contract-view', clientId: client.id });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              existing
                ? setClientView({ type: 'contract-view', clientId: client.id })
                : setClientView({ type: 'detail', clientId: client.id })
            }
            className="rounded-md border border-slate-300 bg-white p-2 text-slate-600 hover:bg-slate-50"
            aria-label="Voltar"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {existing ? 'Editar contrato de associação' : 'Adicionar contrato de associação'}
            </h1>
            <p className="text-xs text-slate-500">
              Associado: {client.nomeCompleto} ({client.codigo}) —{' '}
              {client.plano === 'luxo' ? 'Plano Luxo' : 'Plano Normal'} (
              {formatCurrency(client.valorMensalidade)}/mês)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              existing
                ? setClientView({ type: 'contract-view', clientId: client.id })
                : setClientView({ type: 'detail', clientId: client.id })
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
            Salvar contrato
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Aviso de autopreenchimento */}
      <div className="flex items-start gap-2.5 rounded-md border border-slate-200 bg-[#F2F6FA] px-4 py-3 text-xs text-slate-700">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16324A] mt-0.5" />
        <p>
          Os dados já existentes no cadastro de <strong>{client.nomeCompleto}</strong> foram
          preenchidos automaticamente abaixo.{' '}
          {missingInitialFields > 0
            ? 'Os campos que estavam em branco ficaram livres para você completar agora — ao salvar o contrato, o cadastro do cliente também será atualizado.'
            : 'Caso precise complementar ou corrigir algum dado, basta editar diretamente nos campos abaixo.'}
        </p>
      </div>

      {/* Seção 1: Dados do titular autopreenchidos e editáveis */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          1. Dados do associado titular
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="form-label">Nome completo *</label>
            <input
              type="text"
              required
              value={nomeCompleto}
              onChange={(e) => setNomeCompleto(e.target.value)}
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
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">
              RG {!rg && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="text"
              value={rg}
              onChange={(e) => setRg(e.target.value)}
              placeholder="Completar RG"
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">
              Data de nascimento{' '}
              {!dataNascimento && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="date"
              value={dataNascimento}
              onChange={(e) => setDataNascimento(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-3">
            <label className="form-label">Telefone</label>
            <input
              type="text"
              value={telefone}
              onChange={(e) => setTelefone(maskPhone(e.target.value))}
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
              <option value="">Selecionar...</option>
              <option value="Solteiro(a)">Solteiro(a)</option>
              <option value="Casado(a)">Casado(a)</option>
              <option value="Viúvo(a)">Viúvo(a)</option>
              <option value="Divorciado(a)">Divorciado(a)</option>
              <option value="União Estável">União Estável</option>
            </select>
          </div>
          <div className="md:col-span-3">
            <label className="form-label">
              Profissão{' '}
              {!profissao && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="text"
              value={profissao}
              onChange={(e) => setProfissao(e.target.value)}
              placeholder="Completar profissão"
              className="form-input"
            />
          </div>
          <div className="md:col-span-12">
            <label className="form-label">
              Filiação{' '}
              {!filiacao && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="text"
              value={filiacao}
              onChange={(e) => setFiliacao(e.target.value)}
              placeholder="Nome do pai e da mãe"
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 2: Endereço e cobrança autopreenchidos */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          2. Endereço e local de cobrança
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-6">
            <label className="form-label">
              Rua / Logradouro{' '}
              {!rua && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="text"
              value={rua}
              onChange={(e) => setRua(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-2">
            <label className="form-label">Número</label>
            <input
              type="text"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">
              Bairro {!bairro && <span className="font-normal text-amber-700">(em branco)</span>}
            </label>
            <input
              type="text"
              value={bairro}
              onChange={(e) => setBairro(e.target.value)}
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
            <label className="form-label">Local de cobrança</label>
            <input
              type="text"
              value={localCobranca}
              onChange={(e) => setLocalCobranca(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-12">
            <label className="form-label">Ponto de referência</label>
            <input
              type="text"
              value={pontoReferencia}
              onChange={(e) => setPontoReferencia(e.target.value)}
              placeholder="Opcional"
              className="form-input"
            />
          </div>
        </div>

        {/* Resumo do plano e dependentes */}
        <div className="mt-4 rounded-md border border-slate-100 bg-slate-50 px-4 py-3 text-xs text-slate-700">
          <div className="flex flex-wrap gap-x-6 gap-y-1">
            <span>
              <strong>Plano:</strong> {client.plano === 'luxo' ? 'Plano Luxo' : 'Plano Normal'}
            </span>
            <span>
              <strong>Mensalidade:</strong> {formatCurrency(client.valorMensalidade)}
            </span>
            <span>
              <strong>Vencimento:</strong> Dia {client.diaVencimento}
            </span>
          </div>
          {client.plano === 'luxo' && (
            <p className="mt-1.5 text-slate-600">
              <strong>Dependentes ({client.dependentes.length}):</strong>{' '}
              {client.dependentes.length === 0
                ? 'Nenhum cadastrado.'
                : client.dependentes
                    .map((d) => `${d.nomeCompleto} (${d.parentesco}, ${formatDate(d.dataNascimento)})`)
                    .join(' · ')}
            </p>
          )}
        </div>
      </section>

      {/* Seção 3: Informações específicas do contrato */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="mb-4 border-b border-slate-100 pb-2 text-sm font-semibold text-slate-900">
          3. Informações contratuais
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label className="form-label">Número do contrato *</label>
            <input
              type="text"
              required
              value={numeroContrato}
              onChange={(e) => setNumeroContrato(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Data de assinatura *</label>
            <input
              type="date"
              required
              value={dataAssinatura}
              onChange={(e) => setDataAssinatura(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-4">
            <label className="form-label">Período de carência (dias)</label>
            <input
              type="number"
              min={0}
              value={carenciaDias}
              onChange={(e) => setCarenciaDias(e.target.value)}
              className="form-input"
            />
          </div>
          <div className="md:col-span-6">
            <label className="form-label">Testemunha 1 (opcional)</label>
            <input
              type="text"
              value={testemunha1}
              onChange={(e) => setTestemunha1(e.target.value)}
              placeholder="Nome completo da 1ª testemunha"
              className="form-input"
            />
          </div>
          <div className="md:col-span-6">
            <label className="form-label">Testemunha 2 (opcional)</label>
            <input
              type="text"
              value={testemunha2}
              onChange={(e) => setTestemunha2(e.target.value)}
              placeholder="Nome completo da 2ª testemunha"
              className="form-input"
            />
          </div>
          <div className="md:col-span-12">
            <label className="form-label">Cláusulas adicionais / Observações contratuais</label>
            <textarea
              rows={3}
              value={clausulasObservacoes}
              onChange={(e) => setClausulasObservacoes(e.target.value)}
              placeholder="Anotações relevantes presentes no documento físico assinado..."
              className="form-input"
            />
          </div>
        </div>
      </section>

      {/* Seção 4: Anexos obrigatórios do contrato físico assinado */}
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <AttachmentUploader
          label="Fotografias do contrato físico assinado"
          description="Obrigatório: anexe uma ou mais fotos legíveis de todas as páginas assinadas do contrato original."
          required
          attachments={anexos}
          onChange={setAnexos}
        />
      </section>
    </form>
  );
};

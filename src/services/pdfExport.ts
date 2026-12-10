import { jsPDF } from 'jspdf';
import type { Client, FuneralService } from '../types';
import { formatCurrency, formatDate } from '../utils/formatters';

function drawHeader(doc: jsPDF, title: string, code: string) {
  const pageWidth = doc.internal.pageSize.getWidth();
  // Barra superior azul-marinho
  doc.setFillColor(15, 37, 55);
  doc.rect(0, 0, pageWidth, 28, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('GESTÃO FUNERÁRIA', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text('Sistema Administrativo — Espelho Digital do Contrato', 14, 19);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(code, pageWidth - 14, 15, { align: 'right' });

  // Aviso de diferenciação do contrato físico original
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, 33, pageWidth - 28, 12, 1.5, 1.5, 'FD');
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text(
    'AVISO: Documento gerado pelo sistema apenas para conferência e consulta administrativa.',
    18,
    38.5
  );
  doc.setFont('helvetica', 'normal');
  doc.text(
    'Não substitui o contrato físico original assinado pelas partes (arquivado em anexo digitalizado).',
    18,
    43
  );

  // Título do documento
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text(title, 14, 54);
  doc.setDrawColor(22, 50, 74);
  doc.setLineWidth(0.5);
  doc.line(14, 57, pageWidth - 14, 57);
  doc.setLineWidth(0.2);
}

function drawSectionTitle(doc: jsPDF, label: string, y: number): number {
  const pageWidth = doc.internal.pageSize.getWidth();
  if (y > 265) {
    doc.addPage();
    y = 20;
  }
  doc.setFillColor(242, 246, 250);
  doc.rect(14, y, pageWidth - 28, 7, 'F');
  doc.setTextColor(15, 37, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(label.toUpperCase(), 17, y + 5);
  return y + 12;
}

function drawKeyValueRow(
  doc: jsPDF,
  leftLabel: string,
  leftVal: string,
  rightLabel: string | null,
  rightVal: string | null,
  y: number
): number {
  if (y > 274) {
    doc.addPage();
    y = 20;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`${leftLabel}:`, 16, y);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(15, 23, 42);
  doc.text(leftVal || '—', 52, y);

  if (rightLabel) {
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(`${rightLabel}:`, 115, y);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(rightVal || '—', 148, y);
  }
  return y + 6.5;
}

function drawFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const nowStr = new Date().toLocaleString('pt-BR');

  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 15, pageWidth - 14, pageHeight - 15);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`Gestão Funerária — Emitido em ${nowStr} (Sem valor de assinatura digital)`, 14, pageHeight - 10);
    doc.text(`Página ${i} de ${pageCount}`, pageWidth - 14, pageHeight - 10, { align: 'right' });
  }
}

export function exportAssociationContractPdf(client: Client): void {
  const contract = client.contrato;
  if (!contract) return;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  drawHeader(doc, 'CONTRATO DE ASSOCIAÇÃO — PLANO FUNERÁRIO', contract.numeroContrato);

  let y = 63;
  y = drawSectionTitle(doc, '1. Dados do Associado Titular', y);
  y = drawKeyValueRow(doc, 'Nome Completo', client.nomeCompleto, 'Código', client.codigo, y);
  y = drawKeyValueRow(doc, 'CPF', client.cpf, 'RG', client.rg, y);
  y = drawKeyValueRow(doc, 'Nascimento', formatDate(client.dataNascimento), 'Telefone', client.telefone, y);
  y = drawKeyValueRow(doc, 'Estado Civil', client.estadoCivil, 'Profissão', client.profissao, y);
  y = drawKeyValueRow(doc, 'Filiação', client.filiacao, null, null, y);

  y += 2;
  y = drawSectionTitle(doc, '2. Endereço e Cobrança', y);
  const fullAddr = `${client.endereco.rua}, ${client.endereco.numero} — ${client.endereco.bairro}, ${client.endereco.cidade}/${client.endereco.estado}`;
  y = drawKeyValueRow(doc, 'Endereço', fullAddr, null, null, y);
  if (client.endereco.pontoReferencia) {
    y = drawKeyValueRow(doc, 'Referência', client.endereco.pontoReferencia, null, null, y);
  }
  y = drawKeyValueRow(doc, 'Local Cobrança', client.localCobranca, 'Vencimento', `Dia ${client.diaVencimento}`, y);

  y += 2;
  y = drawSectionTitle(doc, '3. Dados do Plano e Contrato', y);
  y = drawKeyValueRow(
    doc,
    'Tipo de Plano',
    client.plano === 'luxo' ? 'Plano Luxo (com dependentes)' : 'Plano Normal (titular)',
    'Mensalidade',
    formatCurrency(client.valorMensalidade),
    y
  );
  y = drawKeyValueRow(
    doc,
    'Data de Adesão',
    formatDate(client.dataAdesao),
    'Assinatura',
    formatDate(contract.dataAssinatura),
    y
  );
  y = drawKeyValueRow(
    doc,
    'Carência',
    `${contract.carenciaDias} dias`,
    'Anexos Físicos',
    `${contract.anexos.length} arquivo(s) digitalizado(s)`,
    y
  );
  if (contract.testemunha1 || contract.testemunha2) {
    y = drawKeyValueRow(
      doc,
      'Testemunha 1',
      contract.testemunha1 || '—',
      'Testemunha 2',
      contract.testemunha2 || '—',
      y
    );
  }

  if (client.plano === 'luxo') {
    y += 2;
    y = drawSectionTitle(doc, '4. Dependentes Cadastrados', y);
    if (client.dependentes.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('Nenhum dependente cadastrado até o momento.', 16, y);
      y += 7;
    } else {
      client.dependentes.forEach((dep, idx) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(15, 23, 42);
        const cpfTxt = dep.cpf ? ` | CPF: ${dep.cpf}` : '';
        doc.text(
          `${idx + 1}. ${dep.nomeCompleto} — ${dep.parentesco} (Nasc.: ${formatDate(dep.dataNascimento)})${cpfTxt}`,
          16,
          y
        );
        y += 6;
      });
    }
  }

  if (contract.clausulasObservacoes) {
    y += 2;
    y = drawSectionTitle(doc, 'Observações e Cláusulas Contratuais', y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 41, 59);
    const wrapped = doc.splitTextToSize(contract.clausulasObservacoes, 178);
    doc.text(wrapped, 16, y);
    y += wrapped.length * 5 + 4;
  }

  // Nota final sem simular assinatura
  y += 6;
  if (y > 255) {
    doc.addPage();
    y = 24;
  }
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 16, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Este documento eletrônico consolida os dados cadastrados no sistema Gestão Funerária. As assinaturas válidas constam exclusivamente nas fotografias do contrato físico original arquivadas junto a este registro.',
    18,
    y + 6.5,
    { maxWidth: 174 }
  );

  drawFooter(doc);
  doc.save(`${contract.numeroContrato}_${client.nomeCompleto.replace(/\s+/g, '_')}.pdf`);
}

export function exportServiceContractPdf(service: FuneralService): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  drawHeader(doc, 'CONTRATO DE PRESTAÇÃO DE SERVIÇO FUNERÁRIO', service.numeroServico);

  let y = 63;
  y = drawSectionTitle(doc, '1. Dados do Responsável Contratante', y);
  y = drawKeyValueRow(doc, 'Nome Completo', service.responsavel.nomeCompleto, 'Parentesco', service.responsavel.parentesco, y);
  y = drawKeyValueRow(doc, 'CPF', service.responsavel.cpf, 'RG', service.responsavel.rg, y);
  y = drawKeyValueRow(doc, 'Telefone', service.responsavel.telefone, 'Contratação', formatDate(service.dataContratacao), y);
  y = drawKeyValueRow(doc, 'Endereço', service.responsavel.endereco, null, null, y);

  y += 2;
  y = drawSectionTitle(doc, '2. Dados do Falecido e Sepultamento', y);
  y = drawKeyValueRow(doc, 'Nome Completo', service.falecido.nomeCompleto, 'Data do Óbito', `${formatDate(service.falecido.dataObito)} ${service.falecido.horarioObito || ''}`, y);
  y = drawKeyValueRow(doc, 'Local do Óbito', service.falecido.localObito, 'Nº Decl. Óbito', service.falecido.numeroDeclaracaoObito || '—', y);
  y = drawKeyValueRow(doc, 'Causa do Óbito', service.falecido.causaObito || 'Não informada', 'Médico / CRM', service.falecido.medicoResponsavel ? `${service.falecido.medicoResponsavel} (${service.falecido.crmMedico || ''})` : '—', y);
  y = drawKeyValueRow(doc, 'Velório', service.falecido.localVelorio || '—', 'Cemitério', service.falecido.cemiterio || '—', y);
  y = drawKeyValueRow(
    doc,
    'Sepultamento',
    service.falecido.dataSepultamento ? `${formatDate(service.falecido.dataSepultamento)} ${service.falecido.horarioSepultamento || ''}` : '—',
    'Jazigo / Quadra',
    service.falecido.jazigoQuadra || '—',
    y
  );

  y += 2;
  y = drawSectionTitle(doc, '3. Discriminação de Serviços e Despesas', y);

  const selectedExpenses = service.despesas.filter((d) => d.selecionado);
  const pageWidth = doc.internal.pageSize.getWidth();

  // Cabeçalho da tabela
  doc.setFillColor(241, 245, 249);
  doc.rect(14, y - 4, pageWidth - 28, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Descrição do Serviço / Despesa', 17, y + 0.5);
  doc.text('Valor (R$)', pageWidth - 17, y + 0.5, { align: 'right' });
  y += 7;

  selectedExpenses.forEach((item) => {
    if (y > 268) {
      doc.addPage();
      y = 20;
    }
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(item.descricao, 17, y);
    doc.text(formatCurrency(item.valor), pageWidth - 17, y, { align: 'right' });
    doc.setDrawColor(226, 232, 240);
    doc.line(14, y + 2, pageWidth - 14, y + 2);
    y += 6.5;
  });

  // Linha de total
  doc.setFillColor(15, 37, 55);
  doc.rect(14, y - 1, pageWidth - 28, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text('VALOR TOTAL DO SERVIÇO FUNERÁRIO', 17, y + 5);
  doc.text(formatCurrency(service.valorTotal), pageWidth - 17, y + 5, { align: 'right' });
  y += 14;

  if (service.formaPagamento || service.observacoes) {
    y = drawSectionTitle(doc, '4. Condições e Observações', y);
    if (service.formaPagamento) {
      y = drawKeyValueRow(doc, 'Pagamento', service.formaPagamento, null, null, y);
    }
    if (service.observacoes) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      const wrapped = doc.splitTextToSize(service.observacoes, 178);
      doc.text(wrapped, 16, y);
      y += wrapped.length * 5 + 4;
    }
  }

  // Nota final sem simular assinatura
  y += 4;
  if (y > 255) {
    doc.addPage();
    y = 24;
  }
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, y, 182, 16, 1.5, 1.5, 'FD');
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Espelho administrativo gerado pelo sistema Gestão Funerária. Documentos físicos arquivados: ${service.anexosContrato.length} foto(s) do contrato assinado e ${service.anexosDeclaracaoObito.length} anexo(s) de declaração de óbito.`,
    18,
    y + 6.5,
    { maxWidth: 174 }
  );

  drawFooter(doc);
  doc.save(`${service.numeroServico}_${service.falecido.nomeCompleto.replace(/\s+/g, '_')}.pdf`);
}

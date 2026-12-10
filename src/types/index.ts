export type PlanType = 'normal' | 'luxo';
export type ClientStatus = 'ativo' | 'inativo';
export type FinancialStatus = 'em_dia' | 'atrasado' | 'antecipado';
export type CompetenceStatus = 'pago' | 'atrasado' | 'a_vencer' | 'pago_antecipado';
export type PaymentMethod = 'Dinheiro' | 'PIX' | 'Cartão de Débito' | 'Cartão de Crédito' | 'Transferência' | 'Cobrança em Residência';

export interface AttachmentRef {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  /** Preview leve em dataURL apenas para imagens sintéticas de seed; arquivos reais vão para IndexedDB */
  previewUrl?: string;
}

export interface Dependent {
  id: string;
  nomeCompleto: string;
  dataNascimento: string;
  parentesco: string;
  cpf?: string;
}

export interface PaymentRecord {
  id: string;
  competence: string; // Formato YYYY-MM
  amount: number;
  paymentDate: string; // Formato YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
}

export interface AssociationContract {
  id: string;
  numeroContrato: string;
  dataAssinatura: string; // YYYY-MM-DD
  carenciaDias: number;
  testemunha1?: string;
  testemunha2?: string;
  clausulasObservacoes?: string;
  anexos: AttachmentRef[];
  createdAt: string;
  updatedAt: string;
}

export interface ClientAddress {
  rua: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  pontoReferencia?: string;
}

export interface Client {
  id: string;
  codigo: string; // Ex: ASS-001
  nomeCompleto: string;
  cpf: string;
  rg: string;
  dataNascimento: string; // YYYY-MM-DD
  telefone: string;
  estadoCivil: string;
  profissao: string;
  filiacao: string;
  endereco: ClientAddress;
  plano: PlanType;
  valorMensalidade: number;
  dataAdesao: string; // YYYY-MM-DD
  diaVencimento: number; // 1 a 28
  localCobranca: string;
  observacoes?: string;
  status: ClientStatus;
  dependentes: Dependent[];
  pagamentos: PaymentRecord[];
  contrato?: AssociationContract;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceExpenseItem {
  id: string;
  descricao: string;
  selecionado: boolean;
  valor: number;
  personalizado?: boolean;
}

export interface FuneralService {
  id: string;
  numeroServico: string; // Ex: SRV-2026-001
  dataContratacao: string; // YYYY-MM-DD
  responsavel: {
    nomeCompleto: string;
    cpf: string;
    rg: string;
    telefone: string;
    endereco: string;
    parentesco: string;
    profissao?: string;
    estadoCivil?: string;
  };
  falecido: {
    nomeCompleto: string;
    dataNascimento?: string;
    cpf?: string;
    dataObito: string; // YYYY-MM-DD
    horarioObito: string; // HH:mm
    localObito: string;
    causaObito?: string;
    medicoResponsavel?: string;
    crmMedico?: string;
    numeroDeclaracaoObito?: string;
    localVelorio?: string;
    cemiterio?: string;
    dataSepultamento?: string;
    horarioSepultamento?: string;
    jazigoQuadra?: string;
  };
  despesas: ServiceExpenseItem[];
  valorTotal: number;
  formaPagamento?: string;
  observacoes?: string;
  anexosContrato: AttachmentRef[];
  anexosDeclaracaoObito: AttachmentRef[];
  createdAt: string;
  updatedAt: string;
}

export type BackupRetention = 7 | 15 | 30;
export type BackupFrequency = 'diaria' | 'semanal';
export type BackupStatus = 'concluido' | 'falha';

export interface BackupRecord {
  id: string;
  fileName: string;
  createdAt: string; // ISO string
  sizeMb: number;
  status: BackupStatus;
  clientsCount: number;
  servicesCount: number;
  attachmentsCount: number;
}

export interface DriveConnection {
  connected: boolean;
  email: string;
  accountName: string;
  connectedAt?: string;
  usedGb: number;
  totalGb: number;
  folderName: string;
}

export interface BackupSettings {
  autoBackupEnabled: boolean;
  frequency: BackupFrequency;
  preferredTime: string; // HH:mm
  retentionLimit: BackupRetention;
}

export interface AppData {
  clients: Client[];
  services: FuneralService[];
  driveConnection: DriveConnection;
  backupSettings: BackupSettings;
  backupHistory: BackupRecord[];
}

export type NavModule = 'dashboard' | 'clientes' | 'servicos' | 'configuracoes';

export interface ClientPrefillData {
  sourceServiceNumber?: string;
  nomeCompleto?: string;
  cpf?: string;
  rg?: string;
  telefone?: string;
  estadoCivil?: string;
  profissao?: string;
  endereco?: Partial<ClientAddress>;
}

export type ClientView =
  | { type: 'list' }
  | { type: 'new'; prefill?: ClientPrefillData }
  | { type: 'detail'; clientId: string }
  | { type: 'edit'; clientId: string }
  | { type: 'contract-form'; clientId: string }
  | { type: 'contract-view'; clientId: string };

export type ServiceView =
  | { type: 'list' }
  | { type: 'new' }
  | { type: 'detail'; serviceId: string }
  | { type: 'edit'; serviceId: string }
  | { type: 'contract-view'; serviceId: string };

export interface ClientFilters {
  search: string;
  financial: 'todos' | FinancialStatus;
  plan: 'todos' | PlanType;
  status: 'todos' | ClientStatus;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  description?: string;
}

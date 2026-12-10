import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AppData,
  AssociationContract,
  BackupRecord,
  BackupSettings,
  Client,
  ClientFilters,
  ClientPrefillData,
  ClientView,
  DriveConnection,
  FuneralService,
  NavModule,
  PaymentMethod,
  PaymentRecord,
  ServiceView,
  ToastMessage,
} from '../types';
import { createSeedData } from '../services/seedData';
import { loadAppData, saveAppData } from '../services/storage';
import { generateId, parseAddressString } from '../utils/formatters';

interface AppContextValue {
  data: AppData;
  activeModule: NavModule;
  clientView: ClientView;
  serviceView: ServiceView;
  clientFilters: ClientFilters;
  toasts: ToastMessage[];
  setActiveModule: (mod: NavModule) => void;
  setClientView: (view: ClientView) => void;
  setServiceView: (view: ServiceView) => void;
  setClientFilters: React.Dispatch<React.SetStateAction<ClientFilters>>;
  navigateToClientsWithFilter: (partial: Partial<ClientFilters>) => void;
  navigateToClientDetail: (clientId: string) => void;
  navigateToNewClient: (prefill?: ClientPrefillData) => void;
  navigateToNewClientFromService: (service: FuneralService) => void;
  navigateToNewService: () => void;
  navigateToServiceDetail: (serviceId: string) => void;
  addClient: (client: Omit<Client, 'id' | 'codigo' | 'pagamentos' | 'createdAt' | 'updatedAt'>) => Client;
  updateClient: (clientId: string, updates: Partial<Client>) => void;
  registerPayments: (
    clientId: string,
    competences: string[],
    paymentDate: string,
    paymentMethod: PaymentMethod,
    notes?: string
  ) => { added: number; skipped: number };
  removePayment: (clientId: string, paymentId: string) => void;
  saveAssociationContract: (clientId: string, contract: AssociationContract) => void;
  addService: (service: Omit<FuneralService, 'id' | 'numeroServico' | 'createdAt' | 'updatedAt'>) => FuneralService;
  updateService: (serviceId: string, updates: Partial<FuneralService>) => void;
  updateDriveConnection: (updates: Partial<DriveConnection>) => void;
  updateBackupSettings: (updates: Partial<BackupSettings>) => void;
  addBackupRecord: (record: BackupRecord) => void;
  applyBackupRetention: (limit: number) => void;
  resetDemoData: () => void;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_CLIENT_FILTERS: ClientFilters = {
  search: '',
  financial: 'todos',
  plan: 'todos',
  status: 'todos',
};

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<AppData>(() => {
    const saved = loadAppData();
    if (saved && Array.isArray(saved.clients) && Array.isArray(saved.services)) {
      return saved;
    }
    const seed = createSeedData();
    saveAppData(seed);
    return seed;
  });

  const [activeModule, setActiveModuleState] = useState<NavModule>('dashboard');
  const [clientView, setClientView] = useState<ClientView>({ type: 'list' });
  const [serviceView, setServiceView] = useState<ServiceView>({ type: 'list' });
  const [clientFilters, setClientFilters] = useState<ClientFilters>(DEFAULT_CLIENT_FILTERS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  const setActiveModule = useCallback((mod: NavModule) => {
    setActiveModuleState(mod);
    if (mod === 'clientes') {
      setClientView({ type: 'list' });
    } else if (mod === 'servicos') {
      setServiceView({ type: 'list' });
    }
  }, []);

  const navigateToClientsWithFilter = useCallback((partial: Partial<ClientFilters>) => {
    setClientFilters({ ...DEFAULT_CLIENT_FILTERS, ...partial });
    setActiveModuleState('clientes');
    setClientView({ type: 'list' });
  }, []);

  const navigateToClientDetail = useCallback((clientId: string) => {
    setActiveModuleState('clientes');
    setClientView({ type: 'detail', clientId });
  }, []);

  const navigateToNewClient = useCallback((prefill?: ClientPrefillData) => {
    setActiveModuleState('clientes');
    setClientView({ type: 'new', prefill });
  }, []);

  const navigateToNewClientFromService = useCallback((service: FuneralService) => {
    const parsedAddress = parseAddressString(service.responsavel.endereco);
    const prefill: ClientPrefillData = {
      sourceServiceNumber: service.numeroServico,
      nomeCompleto: service.responsavel.nomeCompleto,
      cpf: service.responsavel.cpf,
      rg: service.responsavel.rg,
      telefone: service.responsavel.telefone,
      estadoCivil: service.responsavel.estadoCivil,
      profissao: service.responsavel.profissao,
      endereco: parsedAddress,
    };
    setActiveModuleState('clientes');
    setClientView({ type: 'new', prefill });
  }, []);

  const navigateToNewService = useCallback(() => {
    setActiveModuleState('servicos');
    setServiceView({ type: 'new' });
  }, []);

  const navigateToServiceDetail = useCallback((serviceId: string) => {
    setActiveModuleState('servicos');
    setServiceView({ type: 'detail', serviceId });
  }, []);

  const addClient = useCallback(
    (input: Omit<Client, 'id' | 'codigo' | 'pagamentos' | 'createdAt' | 'updatedAt'>): Client => {
      const now = new Date().toISOString();
      const nextNum =
        data.clients.reduce((max, c) => {
          const match = c.codigo.match(/(\d+)$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;

      const newClient: Client = {
        ...input,
        id: generateId('cli'),
        codigo: `ASS-${String(nextNum).padStart(3, '0')}`,
        pagamentos: [],
        dependentes: input.plano === 'luxo' ? input.dependentes : [],
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        clients: [newClient, ...prev.clients],
      }));
      return newClient;
    },
    [data.clients]
  );

  const updateClient = useCallback((clientId: string, updates: Partial<Client>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        const merged = { ...c, ...updates, updatedAt: now };
        if (merged.plano === 'normal') {
          merged.dependentes = [];
        }
        return merged;
      }),
    }));
  }, []);

  const registerPayments = useCallback(
    (
      clientId: string,
      competences: string[],
      paymentDate: string,
      paymentMethod: PaymentMethod,
      notes?: string
    ) => {
      let added = 0;
      let skipped = 0;
      const now = new Date().toISOString();

      setData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => {
          if (c.id !== clientId) return c;
          const existing = new Set(c.pagamentos.map((p) => p.competence));
          const newRecords: PaymentRecord[] = [];
          for (const comp of competences) {
            if (existing.has(comp)) {
              skipped += 1;
              continue;
            }
            existing.add(comp);
            added += 1;
            newRecords.push({
              id: generateId('pay'),
              competence: comp,
              amount: c.valorMensalidade,
              paymentDate,
              paymentMethod,
              notes: notes?.trim() || undefined,
              createdAt: now,
            });
          }
          const updatedPayments = [...c.pagamentos, ...newRecords].sort((a, b) =>
            a.competence.localeCompare(b.competence)
          );
          return {
            ...c,
            pagamentos: updatedPayments,
            updatedAt: now,
          };
        }),
      }));

      return { added, skipped };
    },
    []
  );

  const removePayment = useCallback((clientId: string, paymentId: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) => {
        if (c.id !== clientId) return c;
        return {
          ...c,
          pagamentos: c.pagamentos.filter((p) => p.id !== paymentId),
          updatedAt: now,
        };
      }),
    }));
  }, []);

  const saveAssociationContract = useCallback((clientId: string, contract: AssociationContract) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      clients: prev.clients.map((c) =>
        c.id === clientId
          ? {
              ...c,
              contrato: contract,
              updatedAt: now,
            }
          : c
      ),
    }));
  }, []);

  const addService = useCallback(
    (input: Omit<FuneralService, 'id' | 'numeroServico' | 'createdAt' | 'updatedAt'>): FuneralService => {
      const now = new Date().toISOString();
      const year = new Date().getFullYear();
      const nextNum =
        data.services.reduce((max, s) => {
          const match = s.numeroServico.match(/(\d+)$/);
          return match ? Math.max(max, Number(match[1])) : max;
        }, 0) + 1;

      const newService: FuneralService = {
        ...input,
        id: generateId('srv'),
        numeroServico: `SRV-${year}-${String(nextNum).padStart(3, '0')}`,
        createdAt: now,
        updatedAt: now,
      };

      setData((prev) => ({
        ...prev,
        services: [newService, ...prev.services],
      }));
      return newService;
    },
    [data.services]
  );

  const updateService = useCallback((serviceId: string, updates: Partial<FuneralService>) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      services: prev.services.map((s) => (s.id === serviceId ? { ...s, ...updates, updatedAt: now } : s)),
    }));
  }, []);

  const updateDriveConnection = useCallback((updates: Partial<DriveConnection>) => {
    setData((prev) => ({
      ...prev,
      driveConnection: { ...prev.driveConnection, ...updates },
    }));
  }, []);

  const applyRetentionList = (history: BackupRecord[], limit: number): BackupRecord[] => {
    let successCount = 0;
    return history.filter((item) => {
      if (item.status === 'concluido') {
        successCount += 1;
        return successCount <= limit;
      }
      return true;
    });
  };

  const updateBackupSettings = useCallback((updates: Partial<BackupSettings>) => {
    setData((prev) => {
      const nextSettings = { ...prev.backupSettings, ...updates };
      return {
        ...prev,
        backupSettings: nextSettings,
      };
    });
  }, []);

  const addBackupRecord = useCallback((record: BackupRecord) => {
    setData((prev) => {
      const merged = [record, ...prev.backupHistory];
      // Só aplica retenção quando o novo backup concluiu com sucesso
      const finalHistory =
        record.status === 'concluido'
          ? applyRetentionList(merged, prev.backupSettings.retentionLimit)
          : merged;
      return {
        ...prev,
        backupHistory: finalHistory,
      };
    });
  }, []);

  const applyBackupRetention = useCallback((limit: number) => {
    setData((prev) => ({
      ...prev,
      backupHistory: applyRetentionList(prev.backupHistory, limit),
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const seed = createSeedData();
    setData(seed);
    setActiveModuleState('dashboard');
    setClientView({ type: 'list' });
    setServiceView({ type: 'list' });
    setClientFilters(DEFAULT_CLIENT_FILTERS);
    addToast({
      type: 'info',
      title: 'Dados de demonstração restaurados',
      description: 'Os registros fictícios iniciais foram recarregados.',
    });
  }, [addToast]);

  return (
    <AppContext.Provider
      value={{
        data,
        activeModule,
        clientView,
        serviceView,
        clientFilters,
        toasts,
        setActiveModule,
        setClientView,
        setServiceView,
        setClientFilters,
        navigateToClientsWithFilter,
        navigateToClientDetail,
        navigateToNewClient,
        navigateToNewClientFromService,
        navigateToNewService,
        navigateToServiceDetail,
        addClient,
        updateClient,
        registerPayments,
        removePayment,
        saveAssociationContract,
        addService,
        updateService,
        updateDriveConnection,
        updateBackupSettings,
        addBackupRecord,
        applyBackupRetention,
        resetDemoData,
        addToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser utilizado dentro de AppProvider');
  return ctx;
}

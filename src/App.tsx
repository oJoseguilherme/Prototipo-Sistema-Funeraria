import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/ui/ToastContainer';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsListPage } from './pages/clients/ClientsListPage';
import { ClientFormPage } from './pages/clients/ClientFormPage';
import { ClientDetailPage } from './pages/clients/ClientDetailPage';
import { AssociationContractFormPage } from './pages/clients/AssociationContractFormPage';
import { AssociationContractViewPage } from './pages/clients/AssociationContractViewPage';
import { ServicesListPage } from './pages/services/ServicesListPage';
import { ServiceFormPage } from './pages/services/ServiceFormPage';
import { ServiceDetailPage } from './pages/services/ServiceDetailPage';
import { ServiceContractViewPage } from './pages/services/ServiceContractViewPage';
import { SettingsPage } from './pages/SettingsPage';

const MainContent: React.FC = () => {
  const { activeModule, clientView, serviceView, data, setClientView, setServiceView } = useApp();

  const renderClientsModule = () => {
    if (clientView.type === 'list') return <ClientsListPage />;
    if (clientView.type === 'new') return <ClientFormPage prefill={clientView.prefill} />;

    const client = data.clients.find((c) => c.id === clientView.clientId);
    if (!client) {
      setClientView({ type: 'list' });
      return <ClientsListPage />;
    }

    switch (clientView.type) {
      case 'detail':
        return <ClientDetailPage client={client} />;
      case 'edit':
        return <ClientFormPage existingClient={client} />;
      case 'contract-form':
        return <AssociationContractFormPage client={client} />;
      case 'contract-view':
        return client.contrato ? (
          <AssociationContractViewPage client={client} />
        ) : (
          <AssociationContractFormPage client={client} />
        );
    }
  };

  const renderServicesModule = () => {
    if (serviceView.type === 'list') return <ServicesListPage />;
    if (serviceView.type === 'new') return <ServiceFormPage />;

    const service = data.services.find((s) => s.id === serviceView.serviceId);
    if (!service) {
      setServiceView({ type: 'list' });
      return <ServicesListPage />;
    }

    switch (serviceView.type) {
      case 'detail':
        return <ServiceDetailPage service={service} />;
      case 'edit':
        return <ServiceFormPage existingService={service} />;
      case 'contract-view':
        return <ServiceContractViewPage service={service} />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#F4F6F9]">
      <Sidebar />
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1400px] px-6 py-6 lg:px-8">
          {activeModule === 'dashboard' && <DashboardPage />}
          {activeModule === 'clientes' && renderClientsModule()}
          {activeModule === 'servicos' && renderServicesModule()}
          {activeModule === 'configuracoes' && <SettingsPage />}
        </div>
      </main>
      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <MainContent />
    </AppProvider>
  );
}

export default App;

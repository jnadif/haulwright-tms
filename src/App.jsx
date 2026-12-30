import { useState } from 'react';
import { StoreProvider } from './store';
import { Toasts } from './components/ui';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import LoadDrawer from './components/LoadDrawer';
import RateConModal from './components/RateConModal';
import DispatchBoard from './views/DispatchBoard';
import Invoicing from './views/Invoicing';
import Settlements from './views/Settlements';
import Compliance from './views/Compliance';
import DriverMobile from './views/DriverMobile';

export default function App() {
  const [role, setRole] = useState('office');
  const [view, setView] = useState('dispatch');
  const [rateConOpen, setRateConOpen] = useState(false);
  const [drawerId, setDrawerId] = useState(null);

  const openRateCon = () => setRateConOpen(true);

  return (
    <StoreProvider>
      <div className="flex h-full flex-col">
        <TopBar role={role} onRole={setRole} onUpload={openRateCon} />
        {role === 'office' ? (
          <div className="flex min-h-0 flex-1">
            <Sidebar view={view} onView={setView} onUpload={openRateCon} />
            <main className="min-w-0 flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <div className="mx-auto max-w-[1400px]">
                {view === 'dispatch' && <DispatchBoard onOpen={setDrawerId} onUpload={openRateCon} />}
                {view === 'invoicing' && <Invoicing onOpen={setDrawerId} />}
                {view === 'settlements' && <Settlements onOpen={setDrawerId} />}
                {view === 'compliance' && <Compliance />}
              </div>
            </main>
          </div>
        ) : (
          <DriverMobile />
        )}
        <LoadDrawer loadId={drawerId} onClose={() => setDrawerId(null)} />
        <RateConModal open={rateConOpen} onClose={() => setRateConOpen(false)} onCreated={() => setView('dispatch')} />
        <Toasts />
      </div>
    </StoreProvider>
  );
}

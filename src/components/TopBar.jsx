import { Monitor, Plus, Smartphone, Truck } from 'lucide-react';
import { CARRIER } from '../data/seed';
import { Button } from './ui';

const ROLES = [
  { id: 'office', label: 'Office Dispatcher & Admin Portal', short: 'Office', icon: Monitor },
  { id: 'driver', label: 'Driver Mobile View', short: 'Driver', icon: Smartphone },
];

export default function TopBar({ role, onRole, onUpload }) {
  return (
    <header className="z-30 flex h-14 shrink-0 items-center gap-4 border-b border-line bg-white px-4">
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
          <Truck size={17} />
        </span>
        <div className="leading-tight">
          <p className="whitespace-nowrap font-display text-[15px] font-bold">Haulwright TMS</p>
          <p className="tnum hidden whitespace-nowrap text-[11px] text-muted lg:block">
            {CARRIER.name} · {CARRIER.mc} · {CARRIER.dot}
          </p>
        </div>
      </div>

      <div role="tablist" aria-label="Role" className="mx-auto flex rounded-lg border border-line bg-app p-0.5">
        {ROLES.map(({ id, label, short, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={role === id}
            onClick={() => onRole(id)}
            className={`flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
              role === id ? 'bg-white text-ink shadow-sm ring-1 ring-line' : 'text-muted hover:text-ink'
            }`}
          >
            <Icon size={15} className={role === id ? 'text-brand' : ''} />
            <span className="hidden whitespace-nowrap xl:inline">{label}</span>
            <span className="xl:hidden">{short}</span>
          </button>
        ))}
      </div>

      <Button onClick={onUpload}>
        <Plus size={16} />
        <span className="hidden sm:inline">AI Upload Rate Con</span>
        <span className="sm:hidden">Rate Con</span>
      </Button>
    </header>
  );
}

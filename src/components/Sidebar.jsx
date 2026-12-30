import { LayoutDashboard, Receipt, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { kpis } from '../lib/calc';
import { daysFromNow } from '../lib/format';

export default function Sidebar({ view, onView, onUpload }) {
  const { loads, drivers } = useStore();
  const pending = kpis(loads).pending;
  const unbilled = loads.filter((l) => l.status === 'Delivered').length;
  const alerts = drivers.reduce(
    (n, d) => n + [d.cdlExp, d.medExp, d.dotExp].filter((x) => daysFromNow(x) <= 30).length,
    0,
  );

  const items = [
    { id: 'dispatch', label: 'Dispatch & Load Board', icon: LayoutDashboard, count: pending, hint: 'rate cons pending' },
    { id: 'ratecon', label: 'AI Rate Con Ingestion', icon: Sparkles, modal: true },
    { id: 'invoicing', label: 'Invoicing & Factoring', icon: Receipt, count: unbilled, hint: 'unbilled loads' },
    { id: 'settlements', label: 'Driver Settlements', icon: Wallet },
    { id: 'compliance', label: 'Fleet, IFTA & Compliance', icon: ShieldCheck, count: alerts, hint: 'compliance alerts', alert: true },
  ];

  return (
    <nav aria-label="Main" className="flex w-16 shrink-0 flex-col gap-1 border-r border-line bg-white p-2 lg:w-64 lg:p-3">
      <p className="hidden px-2 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-slate-400 lg:block">Operations</p>
      {items.map(({ id, label, icon: Icon, count, hint, modal, alert }) => {
        const active = !modal && view === id;
        return (
          <button
            key={id}
            title={label}
            aria-current={active ? 'page' : undefined}
            onClick={() => (modal ? onUpload() : onView(id))}
            className={`flex h-10 items-center gap-2.5 rounded-md px-3 text-left text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
              active ? 'bg-brand-soft text-brand' : 'text-muted hover:bg-slate-50 hover:text-ink'
            }`}
          >
            <Icon size={17} className="shrink-0" />
            <span className="hidden flex-1 truncate lg:block">{label}</span>
            {count > 0 && (
              <span
                aria-label={`${count} ${hint}`}
                className={`tnum hidden rounded-full px-1.5 text-xs lg:block ${alert ? 'bg-[#FEE2E2] text-[#991B1B]' : 'bg-slate-100 text-slate-600'}`}
              >
                {count}
              </span>
            )}
          </button>
        );
      })}
      <p className="mt-auto hidden px-2 pb-1 text-xs text-slate-400 lg:block">Demo data · changes reset on reload</p>
    </nav>
  );
}

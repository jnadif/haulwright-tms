import { useState } from 'react';
import { ArrowRight, FileText, Gauge, Inbox, MoreHorizontal, PanelRight, Search, Sparkles, Truck, DollarSign, CheckCircle2 } from 'lucide-react';
import { useStore } from '../store';
import { Button, Card, Empty, StatusBadge, inputCls, tdCls, thCls } from '../components/ui';
import { NEXT_STATUS, STATUSES, dest, gross, kpis, origin, place, rpm } from '../lib/calc';
import { fmtDate, fmtTime, num, usd } from '../lib/format';

function Kpi({ icon: Icon, label, value, sub }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between text-muted">
        <p className="text-sm">{label}</p>
        <Icon size={16} />
      </div>
      <p className="tnum mt-2 font-display text-2xl font-bold">{value}</p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </Card>
  );
}

function RowMenu({ load, anchor, onClose, onOpen }) {
  const { advanceStatus, generateInvoice } = useStore();
  const items = [{ label: 'Open load details', icon: PanelRight, fn: () => onOpen(load.id) }];
  if (load.status === 'Draft - AI Review') items.push({ label: 'Review & dispatch', icon: Sparkles, fn: () => onOpen(load.id) });
  if (NEXT_STATUS[load.status]) items.push({ label: `Mark ${NEXT_STATUS[load.status]}`, icon: CheckCircle2, fn: () => advanceStatus(load.id) });
  if (load.status === 'Delivered')
    items.push({
      label: load.docs.pod ? 'Generate invoice & packet' : 'Generate invoice (POD missing)',
      icon: FileText,
      disabled: !load.docs.pod,
      fn: () => generateInvoice(load.id),
    });

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        role="menu"
        style={{ top: anchor.bottom + 4, left: Math.max(8, anchor.right - 240) }}
        className="fixed z-50 w-60 animate-fade-in rounded-lg border border-line bg-white p-1 shadow-lg"
      >
        {items.map(({ label, icon: Icon, fn, disabled }) => (
          <button
            key={label}
            role="menuitem"
            disabled={disabled}
            onClick={() => { fn(); onClose(); }}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-slate-50 disabled:text-slate-400 disabled:hover:bg-transparent"
          >
            <Icon size={15} className="text-muted" />
            {label}
          </button>
        ))}
      </div>
    </>
  );
}

export default function DispatchBoard({ onOpen, onUpload }) {
  const { loads, driverOf } = useStore();
  const [filter, setFilter] = useState('All');
  const [q, setQ] = useState('');
  const [menu, setMenu] = useState(null);
  const k = kpis(loads);

  const counts = Object.fromEntries(STATUSES.map((s) => [s, loads.filter((l) => l.status === s).length]));
  const needle = q.trim().toLowerCase();
  const rows = loads
    .filter((l) => filter === 'All' || l.status === filter)
    .filter((l) => {
      if (!needle) return true;
      const d = driverOf(l);
      return [l.id, l.broker, l.ref, place(origin(l)), place(dest(l)), d?.name, d?.truck]
        .filter(Boolean)
        .some((x) => x.toLowerCase().includes(needle));
    })
    .sort((a, b) => new Date(origin(b).appt) - new Date(origin(a).appt));

  const menuLoad = menu && loads.find((l) => l.id === menu.id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dispatch & Load Board</h1>
          <p className="mt-0.5 text-sm text-muted">Every load from rate confirmation to paid.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi icon={Truck} label="Active Loads" value={k.active} sub="Dispatched through at delivery" />
        <Kpi icon={DollarSign} label="Weekly Gross Revenue" value={usd(k.weeklyGross, 0)} sub={`${k.weeklyLoads} loads · last 7 days and booked`} />
        <Kpi icon={Gauge} label="Average Rate Per Mile" value={usd(k.avgRpm)} sub="Linehaul ÷ loaded miles, same loads" />
        <Kpi icon={Inbox} label="Pending Rate Cons" value={k.pending} sub="Drafts awaiting AI review" />
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-3">
          <div role="tablist" aria-label="Filter by status" className="flex flex-1 flex-wrap gap-1.5">
            {['All', ...STATUSES].map((s) => {
              const n = s === 'All' ? loads.length : counts[s];
              const on = filter === s;
              return (
                <button
                  key={s}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setFilter(s)}
                  className={`tnum h-8 rounded-full border px-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-brand ${
                    on ? 'border-brand bg-brand text-white' : 'border-line bg-white text-muted hover:text-ink'
                  }`}
                >
                  {s} <span className={on ? 'text-white/80' : 'text-slate-400'}>{n}</span>
                </button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-64">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search loads"
              placeholder="Load #, broker, city, driver"
              className={`${inputCls} pl-9`}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px]">
            <thead className="border-b border-line bg-slate-50/60">
              <tr>
                <th className={thCls}>Load #</th>
                <th className={thCls}>Broker</th>
                <th className={thCls}>Route</th>
                <th className={thCls}>Pickup / Delivery</th>
                <th className={thCls}>Driver & Truck</th>
                <th className={`${thCls} text-right`}>Rate & RPM</th>
                <th className={thCls}>Status</th>
                <th className={`${thCls} w-12`}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((l) => {
                const o = origin(l);
                const d = dest(l);
                const drv = driverOf(l);
                return (
                  <tr key={l.id} onClick={() => onOpen(l.id)} className="cursor-pointer hover:bg-slate-50/70">
                    <td className={tdCls}>
                      <button onClick={(e) => { e.stopPropagation(); onOpen(l.id); }} className="whitespace-nowrap font-semibold text-brand hover:underline">
                        {l.id}
                      </button>
                      <p className="whitespace-nowrap text-xs text-muted">Ref {l.ref}</p>
                    </td>
                    <td className={tdCls}>
                      <p className="whitespace-nowrap font-medium">{l.broker}</p>
                      <p className="text-xs text-muted">{l.brokerMc}</p>
                    </td>
                    <td className={tdCls}>
                      <p className="flex items-center gap-1.5 whitespace-nowrap font-medium">
                        {place(o)} <ArrowRight size={13} className="text-slate-400" /> {place(d)}
                      </p>
                      <p className="text-xs text-muted">
                        {num(l.miles)} mi{l.stops.length > 2 ? ` · ${l.stops.length - 2} extra stop` : ''}
                      </p>
                    </td>
                    <td className={tdCls}>
                      <p className="whitespace-nowrap">{fmtDate(o.appt)} <span className="text-muted">{fmtTime(o.appt)}</span></p>
                      <p className="whitespace-nowrap">{fmtDate(d.appt)} <span className="text-muted">{fmtTime(d.appt)}</span></p>
                    </td>
                    <td className={tdCls}>
                      {drv ? (
                        <>
                          <p className="whitespace-nowrap font-medium">{drv.name}</p>
                          <p className="text-xs text-muted">Truck #{drv.truck}</p>
                        </>
                      ) : (
                        <span className="text-muted">Unassigned</span>
                      )}
                    </td>
                    <td className={`${tdCls} text-right`}>
                      <p className="font-semibold">{usd(gross(l))}</p>
                      <p className="text-xs text-muted">{usd(rpm(l))} / mi</p>
                    </td>
                    <td className={tdCls}><StatusBadge load={l} /></td>
                    <td className={tdCls}>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Actions for ${l.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenu({ id: l.id, anchor: e.currentTarget.getBoundingClientRect() });
                        }}
                      >
                        <MoreHorizontal size={16} />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && (
          <Empty icon={Inbox} title={needle ? `No loads match "${q}"` : `No loads in ${filter}`}>
            {needle ? 'Check the spelling or clear the search.' : 'Upload a rate confirmation to add a load.'}
            <span className="mt-3 block">
              <Button size="sm" variant="outline" onClick={() => (needle ? setQ('') : onUpload())}>
                {needle ? 'Clear search' : 'AI Upload Rate Con'}
              </Button>
            </span>
          </Empty>
        )}
      </Card>

      {menuLoad && <RowMenu load={menuLoad} anchor={menu.anchor} onClose={() => setMenu(null)} onOpen={onOpen} />}
    </div>
  );
}

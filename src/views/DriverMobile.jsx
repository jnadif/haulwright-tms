import { useState } from 'react';
import { Camera, Check, CircleDollarSign, FileText, Fuel, MapPin, Navigation, Package, Receipt, ScanLine, Truck, X } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Button, Card, StatusBadge, inputCls } from '../components/ui';
import { AdvanceTracker } from './Settlements';
import { ACTIVE, DONE, DRIVER_ACTION, dest, gross, kpis, origin, payLabel, place, settlement } from '../lib/calc';
import { fmtDateTime, num, usd } from '../lib/format';

const STEPS = ['At Pickup', 'In Transit', 'At Delivery', 'Delivered'];
const SCANS = [
  { kind: 'pod', label: 'POD', sub: 'Proof of Delivery', icon: FileText },
  { kind: 'bol', label: 'BOL', sub: 'Bill of Lading', icon: FileText },
  { kind: 'Fuel', label: 'Fuel Receipt', sub: 'Logs gallons for IFTA', icon: Fuel },
  { kind: 'Lumper', label: 'Lumper Receipt', sub: 'Sent for reimbursement', icon: Receipt },
];

/** Simulated camera: frame the page, capture, add details for receipts, attach. */
function Scanner({ scan, load, driver, onClose }) {
  const { attachDoc, addReceipt, ifta } = useStore();
  const [captured, setCaptured] = useState(false);
  const [amount, setAmount] = useState('');
  const [gallons, setGallons] = useState('');
  const [st, setSt] = useState(ifta[0].state);
  const isDoc = scan.kind === 'pod' || scan.kind === 'bol';
  const isFuel = scan.kind === 'Fuel';
  const valid = isDoc || (Number(amount) > 0 && (!isFuel || Number(gallons) > 0));

  const attach = () => {
    if (isDoc) attachDoc(load.id, scan.kind, 'Driver app');
    else addReceipt({ type: scan.kind, amount: Number(amount), gallons: Number(gallons) || 0, state: st, loadId: load.id, driverId: driver.id });
    onClose();
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-slate-950 text-white">
      <div className="flex items-center justify-between px-4 pb-2 pt-10">
        <p className="text-sm font-medium">Scan {scan.label} · {load.id}</p>
        <button onClick={onClose} aria-label="Close scanner" className="rounded-full p-2 hover:bg-white/10"><X size={18} /></button>
      </div>
      <div className="relative mx-5 flex-1 overflow-hidden rounded-xl bg-slate-800">
        <div className={`absolute inset-6 rounded-sm bg-slate-100 p-4 text-[9px] leading-relaxed text-slate-500 shadow-lg transition-transform ${captured ? 'scale-100' : 'rotate-2 scale-95'}`}>
          <p className="text-[11px] font-bold text-slate-700">{scan.sub.toUpperCase()}</p>
          <p className="tnum mt-1">{load.id} · Ref {load.ref}</p>
          <p>{origin(load).facility}</p>
          <p>{dest(load).facility}</p>
          <div className="mt-3 space-y-1.5">{[90, 75, 82, 60, 70].map((w, i) => <div key={i} className="h-1.5 rounded bg-slate-300" style={{ width: `${w}%` }} />)}</div>
          <p className="mt-4 font-serif text-sm italic text-slate-600">{isDoc ? 'Recv’d — J. Alvarez' : ''}</p>
        </div>
        {!captured && <div className="absolute left-4 right-4 h-0.5 animate-scan bg-teal-400 shadow-[0_0_12px_2px_rgba(45,212,191,0.7)]" />}
        {captured && <Badge tone="emerald" className="absolute left-3 top-3"><Check size={11} /> Captured · edges detected</Badge>}
      </div>

      {!captured ? (
        <div className="flex flex-col items-center gap-2 py-6">
          <button onClick={() => setCaptured(true)} aria-label="Capture" className="flex h-16 w-16 items-center justify-center rounded-full border-4 border-white/40 bg-white text-slate-900 active:scale-95">
            <Camera size={22} />
          </button>
          <p className="text-xs text-white/60">Line up the page and tap to capture</p>
        </div>
      ) : (
        <div className="space-y-3 rounded-t-2xl bg-white p-4 text-ink">
          {!isDoc && (
            <div className="grid grid-cols-2 gap-2">
              <label className="col-span-2 text-xs font-medium text-muted">
                Receipt total ($)
                <input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min="0" step="0.01" inputMode="decimal" placeholder="e.g. 85.00" className={`${inputCls} tnum mt-1 h-11`} />
              </label>
              {isFuel && (
                <>
                  <label className="text-xs font-medium text-muted">
                    Gallons
                    <input value={gallons} onChange={(e) => setGallons(e.target.value)} type="number" min="0" step="0.1" inputMode="decimal" placeholder="e.g. 118.4" className={`${inputCls} tnum mt-1 h-11`} />
                  </label>
                  <label className="text-xs font-medium text-muted">
                    State purchased
                    <select value={st} onChange={(e) => setSt(e.target.value)} className={`${inputCls} mt-1 h-11`}>
                      {ifta.map((r) => <option key={r.state}>{r.state}</option>)}
                    </select>
                  </label>
                </>
              )}
            </div>
          )}
          <div className="flex gap-2">
            <Button variant="outline" size="lg" className="flex-1" onClick={() => setCaptured(false)}>Retake</Button>
            <Button size="lg" className="flex-[2]" disabled={!valid} onClick={attach}>Attach to {load.id}</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function StopRow({ s, label }) {
  return (
    <div className="flex gap-3">
      <MapPin size={16} className="mt-0.5 shrink-0 text-brand" />
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{label}</p>
        <p className="text-sm font-semibold">{place(s)}</p>
        <p className="truncate text-xs text-muted">{s.facility}</p>
        <p className="tnum text-xs text-muted">Appt {fmtDateTime(s.appt)}</p>
      </div>
    </div>
  );
}

export default function DriverMobile() {
  const { drivers, loads, receipts, advanceStatus } = useStore();
  const [driverId, setDriverId] = useState('d1');
  const [tab, setTab] = useState('load');
  const [scan, setScan] = useState(null);

  const driver = drivers.find((d) => d.id === driverId);
  const mine = loads.filter((l) => l.driverId === driverId);
  const active = mine.filter((l) => ACTIVE.includes(l.status)).sort((a, b) => new Date(origin(a).appt) - new Date(origin(b).appt))[0];
  const lastDone = mine.filter((l) => DONE.includes(l.status)).sort((a, b) => new Date(dest(b).departedAt) - new Date(dest(a).departedAt))[0];
  // Scans can go to the active load or a delivered one still open; default to a delivered load that lacks its POD.
  const scanChoices = [active, ...mine.filter((l) => DONE.includes(l.status) && !l.settled)].filter(Boolean);
  const [scanLoadId, setScanLoadId] = useState(null);
  const docLoad =
    scanChoices.find((l) => l.id === scanLoadId) ?? scanChoices.find((l) => DONE.includes(l.status) && !l.docs.pod) ?? active ?? lastDone;
  const s = settlement(driver, loads, receipts);
  const stepIdx = active ? STEPS.indexOf(active.status) : -1;
  // Navigate to the stop the driver is heading to next.
  const target = active && (active.status === 'Dispatched' || active.status === 'At Pickup' ? origin(active) : dest(active));
  const k = kpis(loads);

  return (
    <div className="flex min-h-0 flex-1 items-start justify-center gap-8 overflow-y-auto px-4 py-6">
      <div className="relative h-[780px] w-[390px] shrink-0 overflow-hidden rounded-[44px] border-[10px] border-slate-900 bg-app shadow-2xl">
        <div className="absolute left-1/2 top-2 z-30 h-6 w-28 -translate-x-1/2 rounded-full bg-slate-900" />

        <div className="flex h-full flex-col">
          <header className="bg-brand px-5 pb-4 pt-11 text-white">
            <p className="text-xs text-white/75">Truck #{driver.truck} · {driver.type}</p>
            <div className="mt-0.5 flex items-center justify-between gap-2">
              <h1 className="text-xl font-bold">{driver.name}</h1>
              <select
                value={driverId} onChange={(e) => { setDriverId(e.target.value); setTab('load'); setScanLoadId(null); }}
                aria-label="Preview as driver"
                className="h-8 rounded-md border border-white/30 bg-white/10 px-2 text-xs text-white [&>option]:text-ink"
              >
                {drivers.map((d) => <option key={d.id} value={d.id}>{d.name.split(' ')[0]}</option>)}
              </select>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {tab === 'load' && (
              <>
                {active ? (
                  <>
                    <Card className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Active load</p>
                          <p className="tnum font-display text-lg font-bold">{active.id}</p>
                        </div>
                        <StatusBadge load={active} />
                      </div>
                      <div className="mt-3 space-y-3">
                        <StopRow s={origin(active)} label="Pickup" />
                        <StopRow s={dest(active)} label="Delivery" />
                      </div>
                      <p className="tnum mt-3 flex items-center gap-1.5 border-t border-line pt-3 text-xs text-muted">
                        <Package size={13} /> {active.commodity} · {num(active.weight)} lbs · {num(active.miles)} mi
                      </p>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${target.facility}, ${place(target)}`)}`}
                        target="_blank" rel="noreferrer"
                        className="mt-3 flex h-11 items-center justify-center gap-2 rounded-md border border-line bg-white text-sm font-medium hover:bg-slate-50"
                      >
                        <Navigation size={16} className="text-brand" /> Navigate to {place(target)}
                      </a>
                    </Card>

                    <Card className="p-4">
                      <ol className="flex items-start">
                        {STEPS.map((st, i) => (
                          <li key={st} className="flex flex-1 flex-col items-center text-center">
                            <div className="flex w-full items-center">
                              <span className={`h-0.5 flex-1 ${i === 0 ? 'invisible' : i <= stepIdx ? 'bg-brand' : 'bg-line'}`} />
                              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold ${i <= stepIdx ? 'bg-brand text-white' : 'bg-slate-100 text-muted'}`}>
                                {i <= stepIdx ? <Check size={13} /> : i + 1}
                              </span>
                              <span className={`h-0.5 flex-1 ${i === STEPS.length - 1 ? 'invisible' : i < stepIdx ? 'bg-brand' : 'bg-line'}`} />
                            </div>
                            <span className="mt-1.5 text-[10px] leading-tight text-muted">{st}</span>
                          </li>
                        ))}
                      </ol>
                      <button
                        onClick={() => advanceStatus(active.id)}
                        className="mt-4 flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-base font-semibold text-white transition-colors hover:bg-brand-hover active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      >
                        <Check size={18} /> {DRIVER_ACTION[active.status]}
                      </button>
                      <p className="mt-2 text-center text-xs text-muted">One tap updates dispatch right away.</p>
                    </Card>
                  </>
                ) : (
                  <Card className="p-6 text-center">
                    <Truck size={24} className="mx-auto text-slate-400" />
                    <p className="mt-2 text-sm font-medium">No active load</p>
                    <p className="mt-1 text-xs text-muted">
                      {lastDone ? `${lastDone.id} is delivered. Scan the POD if you haven't, then wait for your next dispatch.` : 'Dispatch will send your next load here.'}
                    </p>
                  </Card>
                )}
              </>
            )}

            {tab === 'scan' && (
              <>
                {docLoad ? (
                  <label className="block px-1 text-xs font-medium text-muted">
                    Attach scans to
                    <select value={docLoad.id} onChange={(e) => setScanLoadId(e.target.value)} className={`${inputCls} tnum mt-1 h-11`}>
                      {(scanChoices.length ? scanChoices : [docLoad]).map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.id} · {place(dest(l))} · {l.status}{DONE.includes(l.status) && !l.docs.pod ? ' — POD needed' : ''}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <p className="px-1 text-xs text-muted">You need a load before you can scan documents.</p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {SCANS.map((sc) => {
                    const done = docLoad && (sc.kind === 'pod' || sc.kind === 'bol') && docLoad.docs[sc.kind];
                    return (
                      <button
                        key={sc.kind} disabled={!docLoad} onClick={() => setScan(sc)}
                        className="flex h-32 flex-col items-start justify-between rounded-xl border border-line bg-white p-3.5 text-left hover:border-brand disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-brand"
                      >
                        <span className="flex w-full items-center justify-between">
                          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-soft text-brand"><sc.icon size={18} /></span>
                          {done && <Badge tone="emerald"><Check size={11} /> On file</Badge>}
                        </span>
                        <span>
                          <span className="block text-sm font-semibold">{sc.label}</span>
                          <span className="block text-xs text-muted">{sc.sub}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
                {docLoad && (
                  <Card className="p-4">
                    <p className="text-xs font-medium uppercase tracking-wide text-muted">My receipts on {docLoad.id}</p>
                    {receipts.filter((r) => r.loadId === docLoad.id).length === 0 && <p className="mt-2 text-sm text-muted">None yet.</p>}
                    {receipts.filter((r) => r.loadId === docLoad.id).map((r) => (
                      <p key={r.id} className="tnum mt-2 flex items-center justify-between text-sm">
                        <span>{r.type} · {usd(r.amount)}</span>
                        <Badge tone={r.status === 'Pending' ? 'amber' : 'emerald'}>{r.status}</Badge>
                      </p>
                    ))}
                  </Card>
                )}
              </>
            )}

            {tab === 'pay' && (
              <>
                <Card className="p-4">
                  <p className="text-[11px] font-medium uppercase tracking-wide text-muted">Upcoming weekly settlement</p>
                  <p className="tnum mt-1 font-display text-3xl font-bold text-brand">{usd(s.net)}</p>
                  <p className="text-xs text-muted">{payLabel(driver)} · {s.lines.length} delivered load{s.lines.length === 1 ? '' : 's'} · {num(s.miles)} mi</p>
                  <div className="tnum mt-3 space-y-1.5 border-t border-line pt-3 text-sm">
                    <p className="flex justify-between"><span className="text-muted">Load earnings</span><span>{usd(s.earnings)}</span></p>
                    <p className="flex justify-between"><span className="text-muted">Reimbursements</span><span>+{usd(s.reimbTotal)}</span></p>
                    <p className="flex justify-between"><span className="text-muted">Deductions</span><span>−{usd(s.dedTotal)}</span></p>
                  </div>
                  {s.pending.length > 0 && (
                    <p className="tnum mt-3 rounded-md bg-[#FEF3C7] px-2.5 py-1.5 text-xs text-[#92400E]">
                      {s.pending.length} receipt{s.pending.length > 1 ? 's' : ''} ({usd(s.pending.reduce((a, r) => a + r.amount, 0))}) waiting on office approval
                    </p>
                  )}
                </Card>
                <Card className="p-4">
                  <ul className="space-y-2">
                    {s.lines.length === 0 && <li className="text-sm text-muted">No delivered loads in this settlement yet.</li>}
                    {s.lines.map(({ load, earn }) => (
                      <li key={load.id} className="tnum flex items-center justify-between text-sm">
                        <span>
                          <span className="font-medium">{load.id}</span>
                          <span className="block text-xs text-muted">{place(origin(load))} → {place(dest(load))}</span>
                        </span>
                        <span className="font-semibold">{usd(earn)}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card className="p-4"><AdvanceTracker advance={driver.advance} installment={s.installment} compact /></Card>
              </>
            )}
          </div>

          <nav aria-label="Driver app" className="grid grid-cols-3 border-t border-line bg-white pb-3 pt-1.5">
            {[['load', 'Load', Truck], ['scan', 'Scan', ScanLine], ['pay', 'My Pay', CircleDollarSign]].map(([id, label, Icon]) => (
              <button
                key={id} onClick={() => setTab(id)} aria-current={tab === id ? 'page' : undefined}
                className={`flex h-12 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${tab === id ? 'text-brand' : 'text-muted'}`}
              >
                <Icon size={19} /> {label}
              </button>
            ))}
          </nav>
        </div>

        {scan && docLoad && <Scanner scan={scan} load={docLoad} driver={driver} onClose={() => setScan(null)} />}
      </div>

      <aside className="hidden w-80 shrink-0 space-y-3 pt-6 xl:block">
        <p className="text-xs font-medium uppercase tracking-wide text-muted">What the office sees — live</p>
        <Card className="p-4">
          {docLoad ? (
            <>
              <div className="flex items-center justify-between">
                <p className="tnum font-semibold">{docLoad.id}</p>
                <StatusBadge load={docLoad} />
              </div>
              <p className="mt-1 text-sm">{place(origin(docLoad))} → {place(dest(docLoad))}</p>
              <p className="tnum text-xs text-muted">{docLoad.broker} · {usd(gross(docLoad))}</p>
              <div className="mt-3 flex gap-1.5">
                <Badge tone={docLoad.docs.bol ? 'emerald' : 'slate'}>BOL {docLoad.docs.bol ? 'on file' : 'pending'}</Badge>
                <Badge tone={docLoad.docs.pod ? 'emerald' : 'slate'}>POD {docLoad.docs.pod ? 'on file' : 'pending'}</Badge>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted">No loads for this driver.</p>
          )}
        </Card>
        <Card className="tnum grid grid-cols-2 gap-3 p-4 text-sm">
          <div><p className="text-xs text-muted">Active loads</p><p className="font-display text-xl font-bold">{k.active}</p></div>
          <div><p className="text-xs text-muted">Unbilled delivered</p><p className="font-display text-xl font-bold">{loads.filter((l) => l.status === 'Delivered').length}</p></div>
        </Card>
        <p className="text-xs text-muted">Tap the status button or scan a document in the phone, then switch back to the office portal — the board, vault, settlements and IFTA all reflect it.</p>
      </aside>
    </div>
  );
}

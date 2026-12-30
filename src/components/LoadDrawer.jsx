import { useEffect, useState } from 'react';
import { ArrowRight, Check, FileText, Plus, Sparkles, X } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Button, Drawer, StatusBadge, inputCls } from './ui';
import { DONE, accTotal, dest, gross, origin, place, rpm } from '../lib/calc';
import { fmtDateLong, fmtDateTime, num, usd } from '../lib/format';

function Section({ title, action, children }) {
  return (
    <section className="border-b border-line px-6 py-5 last:border-b-0">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

function Timeline({ load }) {
  const last = load.stops.length - 1;
  const items = [
    { title: 'Dispatched to driver', done: !!load.dispatchedAt, lines: [load.dispatchedAt ? fmtDateTime(load.dispatchedAt) : 'Not dispatched yet'] },
    ...load.stops.map((s, i) => ({
      title: `${s.kind} — ${s.facility}`,
      place: place(s),
      done: !!s.departedAt,
      current: !!s.arrivedAt && !s.departedAt,
      lines: [
        `Appointment ${fmtDateTime(s.appt)}`,
        s.arrivedAt && `Arrived ${fmtDateTime(s.arrivedAt)}`,
        s.departedAt && `${i === last ? 'Delivered' : i === 0 ? 'Loaded, departed' : 'Departed'} ${fmtDateTime(s.departedAt)}`,
      ].filter(Boolean),
    })),
  ];
  return (
    <ol>
      {items.map((it, i) => (
        <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
          {i < items.length - 1 && <span className={`absolute left-[7px] top-4 h-full w-px ${it.done ? 'bg-brand' : 'bg-line'}`} />}
          <span
            className={`relative mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 ${
              it.done ? 'border-brand bg-brand' : it.current ? 'border-[#D97706] bg-[#FEF3C7]' : 'border-slate-300 bg-white'
            }`}
          />
          <div className="min-w-0">
            <p className="text-sm font-medium">
              {it.title} {it.current && <Badge tone="amber" className="ml-1">On site</Badge>}
            </p>
            {it.place && <p className="text-xs text-muted">{it.place}</p>}
            {it.lines.map((x) => (
              <p key={x} className="tnum text-xs text-muted">{x}</p>
            ))}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Money({ label, value, strong }) {
  return (
    <div className={`flex justify-between py-1.5 text-sm ${strong ? 'border-t border-line pt-2.5 font-semibold' : ''}`}>
      <span className={strong ? '' : 'text-muted'}>{label}</span>
      <span className="tnum">{usd(value)}</span>
    </div>
  );
}

function DocRow({ name, ok, detail, action }) {
  return (
    <div className="flex items-center gap-3 py-2">
      <FileText size={16} className={ok ? 'text-brand' : 'text-slate-300'} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{name}</p>
        <p className="text-xs text-muted">{detail}</p>
      </div>
      {ok ? <Badge tone="emerald"><Check size={11} /> On file</Badge> : action ?? <Badge tone="rose">Missing</Badge>}
    </div>
  );
}

export default function LoadDrawer({ loadId, onClose }) {
  const { loads, drivers, receipts, driverOf, dispatchDraft, addAccessorial, attachDoc, generateInvoice } = useStore();
  const load = loads.find((l) => l.id === loadId);
  const [driverId, setDriverId] = useState('');
  const [acc, setAcc] = useState({ type: 'Detention', amount: '' });

  useEffect(() => {
    setDriverId('');
    setAcc({ type: 'Detention', amount: '' });
  }, [loadId]);

  if (!load) return null;

  const o = origin(load);
  const d = dest(load);
  const drv = driverOf(load);
  const locked = !!load.invoice;
  const delivered = DONE.includes(load.status);
  const myReceipts = receipts.filter((r) => r.loadId === load.id);
  const amount = Number(acc.amount);

  let invoiceHint = null;
  if (!delivered) invoiceHint = 'Available once the load is delivered.';
  else if (!load.docs.bol || !load.docs.pod) invoiceHint = `Attach the ${!load.docs.pod ? 'POD' : 'BOL'} first — factors reject packets without it.`;

  return (
    <Drawer open onClose={onClose} label={`Load ${load.id}`}>
      <header className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="tnum text-lg font-bold">{load.id}</h2>
            <StatusBadge load={load} />
            {load.source === 'AI' && <Badge><Sparkles size={11} /> AI ingested</Badge>}
          </div>
          <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm font-medium">
            {place(o)} <ArrowRight size={13} className="text-slate-400" /> {place(d)}
            <span className="tnum font-normal text-muted">· {num(load.miles)} mi</span>
          </p>
          <p className="tnum mt-0.5 text-xs text-muted">
            {load.broker} · {load.brokerMc} · Ref {load.ref}
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close"><X size={16} /></Button>
      </header>

      <div className="flex-1 overflow-y-auto">
        <Section title="Assignment">
          {drv ? (
            <div className="flex items-center justify-between text-sm">
              <div>
                <p className="font-medium">{drv.name}</p>
                <p className="text-xs text-muted">{drv.type} · Truck #{drv.truck} · {drv.truckDesc}</p>
              </div>
              <p className="tnum text-xs text-muted">{drv.phone}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-[#FDE68A] bg-[#FFFBEB] p-3">
              <p className="text-sm font-medium text-[#92400E]">Extracted by AI — review, then assign a driver to dispatch.</p>
              <div className="mt-2.5 flex gap-2">
                <select value={driverId} onChange={(e) => setDriverId(e.target.value)} aria-label="Assign driver" className={inputCls}>
                  <option value="">Select driver…</option>
                  {drivers.map((x) => (
                    <option key={x.id} value={x.id}>{x.name} — Truck #{x.truck}</option>
                  ))}
                </select>
                <Button disabled={!driverId} onClick={() => dispatchDraft(load.id, driverId)}>Approve & Dispatch</Button>
              </div>
            </div>
          )}
          <p className="tnum mt-3 text-xs text-muted">
            {load.commodity} · {num(load.weight)} lbs
          </p>
        </Section>

        <Section title="Stop timeline">
          <Timeline load={load} />
        </Section>

        <Section title="Financials" action={<span className="tnum text-xs text-muted">{usd(rpm(load))} / mi linehaul</span>}>
          <Money label="Linehaul" value={load.linehaul} />
          <Money label="Detention" value={accTotal(load, 'Detention')} />
          <Money label="Lumper" value={accTotal(load, 'Lumper')} />
          {accTotal(load, 'Other') > 0 && <Money label="Other accessorials" value={accTotal(load, 'Other')} />}
          <Money label="Total Gross" value={gross(load)} strong />
          {load.accessorials.length > 0 && (
            <ul className="mt-2 space-y-0.5">
              {load.accessorials.map((a, i) => (
                <li key={i} className="tnum text-xs text-muted">{a.type} {usd(a.amount)}{a.note ? ` — ${a.note}` : ''}</li>
              ))}
            </ul>
          )}
          {locked ? (
            <p className="mt-3 text-xs text-muted">Charges are locked — invoice {load.invoice.number} has been issued.</p>
          ) : (
            <form
              className="mt-3 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!(amount > 0)) return;
                addAccessorial(load.id, { type: acc.type, amount, note: 'Added by dispatch' });
                setAcc({ ...acc, amount: '' });
              }}
            >
              <select value={acc.type} onChange={(e) => setAcc({ ...acc, type: e.target.value })} aria-label="Accessorial type" className={`${inputCls} w-36`}>
                <option>Detention</option>
                <option>Lumper</option>
                <option>Other</option>
              </select>
              <input
                value={acc.amount}
                onChange={(e) => setAcc({ ...acc, amount: e.target.value })}
                type="number" min="0" step="0.01" inputMode="decimal"
                aria-label="Accessorial amount in dollars" placeholder="Amount, e.g. 150.00"
                className={`${inputCls} tnum`}
              />
              <Button type="submit" variant="outline" disabled={!(amount > 0)}><Plus size={15} /> Add charge</Button>
            </form>
          )}
        </Section>

        <Section title="Document vault">
          <div className="divide-y divide-line">
            <DocRow name="Rate Confirmation" ok detail={`${load.broker} · PDF`} />
            <DocRow
              name="Bill of Lading (BOL)" ok={load.docs.bol} detail="Signed at shipper"
              action={<Button size="sm" variant="outline" onClick={() => attachDoc(load.id, 'bol')}>Attach BOL</Button>}
            />
            <DocRow
              name="Proof of Delivery (POD)" ok={load.docs.pod} detail={delivered ? 'Signed by consignee' : 'Due at delivery'}
              action={delivered ? <Button size="sm" variant="outline" onClick={() => attachDoc(load.id, 'pod')}>Attach POD</Button> : <Badge>Pending</Badge>}
            />
            {myReceipts.map((r) => (
              <div key={r.id} className="flex items-center gap-3 py-2">
                <FileText size={16} className="text-brand" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{r.type} receipt</p>
                  <p className="tnum text-xs text-muted">{r.id} · {usd(r.amount)} · {fmtDateLong(r.at)}</p>
                </div>
                <Badge tone={r.status === 'Pending' ? 'amber' : 'emerald'}>{r.status}</Badge>
              </div>
            ))}
          </div>
        </Section>
      </div>

      <footer className="border-t border-line bg-white px-6 py-4">
        {load.invoice ? (
          <div className="flex items-center justify-between text-sm">
            <div>
              <p className="tnum font-medium">{load.invoice.number} · {usd(gross(load))}</p>
              <p className="tnum text-xs text-muted">
                Issued {fmtDateLong(load.invoice.issuedAt)} · {load.factor ? `${load.factor.name} batch ${load.factor.batch}` : `Due ${fmtDateLong(load.invoice.dueAt)}`}
              </p>
            </div>
            <Badge tone="emerald"><Check size={11} /> Packet generated</Badge>
          </div>
        ) : (
          <>
            <Button size="lg" className="w-full" disabled={!!invoiceHint} onClick={() => generateInvoice(load.id)}>
              <FileText size={16} /> Generate Invoice & Factoring Packet
            </Button>
            {invoiceHint && <p className="mt-2 text-center text-xs text-muted">{invoiceHint}</p>}
          </>
        )}
      </footer>
    </Drawer>
  );
}

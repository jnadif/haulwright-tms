import { useState } from 'react';
import { FileStack, FileText, Send } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Button, Card, CardHeader, Empty, StatusBadge, tdCls, thCls } from '../components/ui';
import { CARRIER, FACTORS } from '../data/seed';
import { DONE, FACTORING_FEE, accTotal, dest, gross, isOverdue, origin, place } from '../lib/calc';
import { daysFromNow, fmtDate, fmtDateLong, usd } from '../lib/format';

const sum = (ls) => ls.reduce((s, l) => s + gross(l), 0);
const PAGES = ['Invoice', 'Rate Con', 'BOL', 'POD'];

function Stat({ label, loads, tone, note }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{label}</p>
        <Badge tone={tone}>{loads.length} load{loads.length === 1 ? '' : 's'}</Badge>
      </div>
      <p className="tnum mt-2 font-display text-2xl font-bold">{usd(sum(loads))}</p>
      <p className="mt-0.5 text-xs text-muted">{note}</p>
    </Card>
  );
}

/** Simulated first page of the merged packet. */
function InvoicePage({ load }) {
  return (
    <div className="tnum rounded-md border border-line bg-white p-5 text-[11px] leading-relaxed shadow-sm">
      <div className="flex justify-between">
        <div>
          <p className="font-display text-sm font-bold">{CARRIER.name}</p>
          <p className="text-muted">{CARRIER.mc} · {CARRIER.dot}</p>
          <p className="text-muted">{CARRIER.base}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-sm font-bold">INVOICE</p>
          <p>{load.invoice?.number ?? 'Number assigned on submit'}</p>
          <p className="text-muted">{fmtDateLong(load.invoice?.issuedAt ?? new Date().toISOString())}</p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 border-y border-line py-2">
        <div>
          <p className="text-muted">Bill to</p>
          <p className="font-medium">{load.broker}</p>
          <p>{load.brokerMc} · Ref {load.ref}</p>
        </div>
        <div>
          <p className="text-muted">Shipment</p>
          <p className="font-medium">{load.id}</p>
          <p>{place(origin(load))} → {place(dest(load))} · {load.miles} mi</p>
        </div>
      </div>
      <div className="mt-2 space-y-0.5">
        <p className="flex justify-between"><span>Linehaul</span><span>{usd(load.linehaul)}</span></p>
        {load.accessorials.map((a, i) => (
          <p key={i} className="flex justify-between"><span>{a.type}</span><span>{usd(a.amount)}</span></p>
        ))}
        <p className="flex justify-between border-t border-line pt-1 font-semibold"><span>Total due</span><span>{usd(gross(load))}</span></p>
      </div>
    </div>
  );
}

function BatchBuilder() {
  const { loads, driverOf, submitFactoring } = useStore();
  const [picked, setPicked] = useState([]);
  const [factor, setFactor] = useState(FACTORS[0]);

  const candidates = loads.filter((l) => l.status === 'Delivered' || l.status === 'Invoiced');
  const ready = (l) => l.docs.pod && l.docs.bol;
  const selected = candidates.filter((l) => picked.includes(l.id) && ready(l));
  const total = sum(selected);
  const fee = total * FACTORING_FEE;
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const readyIds = candidates.filter(ready).map((l) => l.id);
  const allOn = readyIds.length > 0 && readyIds.every((id) => picked.includes(id));

  return (
    <Card>
      <CardHeader
        title="Factoring Batch Builder"
        sub="Select delivered loads with a POD on file, preview the merged packet, then submit."
        action={
          <div role="radiogroup" aria-label="Factoring company" className="flex rounded-lg border border-line bg-app p-0.5">
            {FACTORS.map((f) => (
              <button
                key={f} role="radio" aria-checked={factor === f} onClick={() => setFactor(f)}
                className={`h-8 rounded-md px-3 text-sm font-medium ${factor === f ? 'bg-white text-ink shadow-sm ring-1 ring-line' : 'text-muted'}`}
              >
                {f}
              </button>
            ))}
          </div>
        }
      />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="border-b border-line lg:border-b-0 lg:border-r">
          {candidates.length === 0 ? (
            <Empty icon={FileStack} title="Nothing to factor right now">Delivered loads appear here as soon as drivers complete them.</Empty>
          ) : (
            <>
              <label className="flex items-center gap-3 border-b border-line bg-slate-50/60 px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-muted">
                <input
                  type="checkbox" className="h-4 w-4 accent-[#0F766E]" checked={allOn}
                  onChange={() => setPicked(allOn ? [] : readyIds)}
                />
                Select all eligible ({readyIds.length})
              </label>
              <ul className="divide-y divide-line">
                {candidates.map((l) => {
                  const ok = ready(l);
                  return (
                    <li key={l.id}>
                      <label className={`flex items-center gap-3 px-5 py-3 ${ok ? 'cursor-pointer hover:bg-slate-50/70' : 'opacity-60'}`}>
                        <input
                          type="checkbox" className="h-4 w-4 accent-[#0F766E]" disabled={!ok}
                          checked={ok && picked.includes(l.id)} onChange={() => toggle(l.id)}
                        />
                        <div className="min-w-0 flex-1">
                          <p className="tnum text-sm font-medium">{l.id} · {l.broker}</p>
                          <p className="tnum truncate text-xs text-muted">
                            {place(origin(l))} → {place(dest(l))} · {driverOf(l)?.name} · delivered {fmtDate(dest(l).departedAt)}
                          </p>
                        </div>
                        {ok ? <StatusBadge load={l} /> : <Badge tone="rose">POD missing</Badge>}
                        <span className="tnum w-24 text-right text-sm font-semibold">{usd(gross(l))}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </div>

        <div className="flex flex-col bg-slate-50/60 p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-muted">Merged PDF packet preview</p>
          {selected.length === 0 ? (
            <Empty icon={FileText} title="No loads selected">Tick one or more loads to build the packet: Invoice + Rate Con + BOL + POD for each.</Empty>
          ) : (
            <>
              <div className="mt-3"><InvoicePage load={selected[0]} /></div>
              <ul className="mt-3 space-y-1.5">
                {selected.map((l, i) => (
                  <li key={l.id} className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="tnum w-20 font-medium">{l.id}</span>
                    {PAGES.map((p, j) => (
                      <span key={p} className="tnum rounded border border-line bg-white px-1.5 py-0.5 text-muted">
                        p{i * 4 + j + 1} {p}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="tnum mt-auto space-y-1 pt-4 text-sm">
            <p className="flex justify-between"><span className="text-muted">Invoice total ({selected.length} loads, {selected.length * 4} pages)</span><span>{usd(total)}</span></p>
            <p className="flex justify-between"><span className="text-muted">Factoring fee ({(FACTORING_FEE * 100).toFixed(0)}%)</span><span>−{usd(fee)}</span></p>
            <p className="flex justify-between border-t border-line pt-1.5 font-semibold"><span>Advance to carrier</span><span>{usd(total - fee)}</span></p>
          </div>
          <Button
            size="lg" className="mt-4" disabled={selected.length === 0}
            onClick={() => { submitFactoring(selected.map((l) => l.id), factor); setPicked([]); }}
          >
            <Send size={15} /> Submit to Factoring ({factor})
          </Button>
        </div>
      </div>
    </Card>
  );
}

const TABS = ['All', 'Unbilled', 'Invoiced', 'Factored', 'Paid'];

export default function Invoicing({ onOpen }) {
  const { loads, generateInvoice, markPaid } = useStore();
  const [tab, setTab] = useState('All');

  const billable = loads.filter((l) => DONE.includes(l.status));
  const by = (s) => billable.filter((l) => l.status === s);
  const overdue = billable.filter(isOverdue);
  const label = (l) => (l.status === 'Delivered' ? 'Unbilled' : l.status);
  const rows = billable.filter((l) => tab === 'All' || label(l) === tab);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Invoicing & Factoring</h1>
        <p className="mt-0.5 text-sm text-muted">Bill delivered loads, batch them to your factor, and track what is still owed.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Stat label="Unbilled (delivered)" loads={by('Delivered')} tone="amber" note="Ready to invoice or factor" />
        <Stat label="Open receivables" loads={by('Invoiced')} tone={overdue.length ? 'rose' : 'slate'} note={overdue.length ? `${overdue.length} overdue · ${usd(sum(overdue))}` : 'None overdue'} />
        <Stat label="Factored" loads={by('Factored')} tone="sky" note="Advanced, awaiting broker payment" />
        <Stat label="Paid" loads={by('Paid')} tone="emerald" note="Closed out" />
      </div>

      <BatchBuilder />

      <Card>
        <CardHeader
          title="Receivables ledger"
          action={
            <div role="tablist" aria-label="Filter receivables" className="flex gap-1.5">
              {TABS.map((t) => (
                <button
                  key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
                  className={`h-8 rounded-full border px-3 text-xs font-medium ${tab === t ? 'border-brand bg-brand text-white' : 'border-line bg-white text-muted hover:text-ink'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px]">
            <thead className="border-b border-line bg-slate-50/60">
              <tr>
                <th className={thCls}>Invoice #</th>
                <th className={thCls}>Load</th>
                <th className={thCls}>Broker</th>
                <th className={thCls}>Issued / Due</th>
                <th className={`${thCls} text-right`}>Linehaul</th>
                <th className={`${thCls} text-right`}>Accessorials</th>
                <th className={`${thCls} text-right`}>Total</th>
                <th className={thCls}>Status</th>
                <th className={thCls}><span className="sr-only">Action</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((l) => {
                const late = isOverdue(l);
                return (
                  <tr key={l.id}>
                    <td className={`${tdCls} font-medium`}>{l.invoice?.number ?? <span className="font-normal text-muted">Not invoiced</span>}</td>
                    <td className={tdCls}>
                      <button onClick={() => onOpen(l.id)} className="font-semibold text-brand hover:underline">{l.id}</button>
                    </td>
                    <td className={tdCls}>{l.broker}</td>
                    <td className={tdCls}>
                      {l.invoice ? (
                        <>
                          <p>{fmtDate(l.invoice.issuedAt)} <span className="text-muted">→ {fmtDate(l.invoice.dueAt)}</span></p>
                          <p className={`text-xs ${late ? 'text-[#991B1B]' : 'text-muted'}`}>
                            {l.status === 'Paid' ? `Paid ${fmtDate(l.paidAt)}`
                              : l.factor ? `${l.factor.name} · ${l.factor.batch}`
                              : late ? `${-daysFromNow(l.invoice.dueAt)} days past due`
                              : `${l.invoice.terms} · due in ${daysFromNow(l.invoice.dueAt)} days`}
                          </p>
                        </>
                      ) : (
                        <span className="text-muted">Delivered {fmtDate(dest(l).departedAt)}</span>
                      )}
                    </td>
                    <td className={`${tdCls} text-right`}>{usd(l.linehaul)}</td>
                    <td className={`${tdCls} text-right`}>{usd(accTotal(l))}</td>
                    <td className={`${tdCls} text-right font-semibold`}>{usd(gross(l))}</td>
                    <td className={tdCls}>{l.status === 'Delivered' ? <Badge tone="amber">Unbilled</Badge> : <StatusBadge load={l} />}</td>
                    <td className={`${tdCls} text-right`}>
                      {l.status === 'Delivered' && (
                        <Button size="sm" variant="outline" disabled={!l.docs.pod} title={l.docs.pod ? '' : 'POD missing'} onClick={() => generateInvoice(l.id)}>
                          {l.docs.pod ? 'Generate invoice' : 'POD missing'}
                        </Button>
                      )}
                      {(l.status === 'Invoiced' || l.status === 'Factored') && (
                        <Button size="sm" variant="outline" onClick={() => markPaid(l.id)}>Mark paid</Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {rows.length === 0 && <Empty icon={FileText} title={`No ${tab.toLowerCase()} loads`} />}
      </Card>
    </div>
  );
}

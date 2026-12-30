import { useState } from 'react';
import { CheckCircle2, Wallet } from 'lucide-react';
import { useStore } from '../store';
import { Badge, Button, Card, CardHeader, Empty, tdCls, thCls } from '../components/ui';
import { dest, origin, payLabel, place, settlement } from '../lib/calc';
import { DAY, fmtDate, fmtDateLong, num, usd } from '../lib/format';

function Row({ label, value, sub, negative }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-1.5 text-sm">
      <span>
        {label}
        {sub && <span className="ml-2 text-xs text-muted">{sub}</span>}
      </span>
      <span className="tnum">{negative ? '−' : ''}{usd(value)}</span>
    </div>
  );
}

export function AdvanceTracker({ advance, installment, compact }) {
  if (advance.original === 0) return <p className="text-sm text-muted">No active cash advance.</p>;
  const paid = advance.original - advance.balance;
  const pct = Math.round((paid / advance.original) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">Cash Advance Tracker</span>
        <span className="tnum font-semibold">{usd(advance.balance)} <span className="font-normal text-muted">remaining</span></span>
      </div>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Advance repaid">
        <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
      </div>
      <p className="tnum mt-1.5 text-xs text-muted">
        {usd(paid)} of {usd(advance.original)} repaid ({pct}%)
        {!compact && installment > 0 && ` · ${usd(installment)} auto-deducted this week · ${usd(advance.balance - installment)} left after`}
        {advance.balance === 0 && ' · paid in full'}
      </p>
    </div>
  );
}

export default function Settlements({ onOpen }) {
  const { drivers, loads, receipts, settlements, approveReceipt, finalizeSettlement } = useStore();
  const [driverId, setDriverId] = useState(drivers[0].id);
  const driver = drivers.find((d) => d.id === driverId);
  const s = settlement(driver, loads, receipts);
  const history = settlements.filter((x) => x.driverId === driverId);
  const justApproved = history[0] && Date.now() - new Date(history[0].approvedAt).getTime() < 60e3;
  const period = `${fmtDate(new Date(Date.now() - 6 * DAY).toISOString())} – ${fmtDateLong(new Date().toISOString())}`;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Driver Settlements & Debt Ledger</h1>
        <p className="mt-0.5 text-sm text-muted">Weekly statements built from delivered loads, approved receipts and recurring deductions.</p>
      </div>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <Card className="self-start">
          <p className="border-b border-line px-4 py-3 text-xs font-medium uppercase tracking-wide text-muted">Drivers</p>
          <ul role="listbox" aria-label="Select driver" className="p-1.5">
            {drivers.map((d) => {
              const ds = settlement(d, loads, receipts);
              const on = d.id === driverId;
              return (
                <li key={d.id}>
                  <button
                    role="option" aria-selected={on} onClick={() => setDriverId(d.id)}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-brand ${on ? 'bg-brand-soft' : 'hover:bg-slate-50'}`}
                  >
                    <span>
                      <span className={`block text-sm font-medium ${on ? 'text-brand' : ''}`}>{d.name}</span>
                      <span className="block text-xs text-muted">{d.type} · #{d.truck}</span>
                    </span>
                    <span className="tnum text-right text-sm font-semibold">
                      {ds.empty ? <span className="text-xs font-normal text-muted">Settled</span> : usd(ds.net)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              title={`Settlement statement — ${driver.name}`}
              sub={`${driver.type} · ${payLabel(driver)} · Truck #${driver.truck} · Period ${period}`}
              action={<Badge tone={s.empty ? 'emerald' : 'amber'}>{s.empty ? 'Nothing open' : 'Pending Review'}</Badge>}
            />

            {s.empty ? (
              <Empty icon={CheckCircle2} title={justApproved ? `Settlement ${history[0].id} approved` : 'No open items for this driver'}>
                {justApproved
                  ? `Net pay ${usd(history[0].net)} is queued for ACH. New delivered loads will start the next statement.`
                  : 'Loads show up here the moment they are marked delivered.'}
              </Empty>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px]">
                    <thead className="border-b border-line bg-slate-50/60">
                      <tr>
                        <th className={thCls}>Load</th>
                        <th className={thCls}>Route</th>
                        <th className={thCls}>Delivered</th>
                        <th className={`${thCls} text-right`}>{driver.pay.kind === 'pct' ? 'Gross' : 'Miles'}</th>
                        <th className={`${thCls} text-right`}>Rate</th>
                        <th className={`${thCls} text-right`}>Earnings</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {s.lines.map(({ load, basis, earn }) => (
                        <tr key={load.id}>
                          <td className={tdCls}><button onClick={() => onOpen(load.id)} className="font-semibold text-brand hover:underline">{load.id}</button></td>
                          <td className={tdCls}>{place(origin(load))} → {place(dest(load))}</td>
                          <td className={tdCls}>{fmtDate(dest(load).departedAt)}</td>
                          <td className={`${tdCls} text-right`}>{driver.pay.kind === 'pct' ? usd(basis) : num(basis)}</td>
                          <td className={`${tdCls} text-right text-muted`}>{driver.pay.kind === 'pct' ? `${driver.pay.value * 100}%` : `$${driver.pay.value.toFixed(2)}`}</td>
                          <td className={`${tdCls} text-right font-semibold`}>{usd(earn)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {s.lines.length === 0 && <p className="px-5 py-3 text-sm text-muted">No delivered loads this period — reimbursements only.</p>}

                <div className="grid gap-x-10 border-t border-line px-5 py-4 md:grid-cols-2">
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Plus reimbursements</p>
                    {s.reimbursements.length === 0 && <p className="py-1.5 text-sm text-muted">No approved receipts.</p>}
                    {s.reimbursements.map((r) => (
                      <Row key={r.id} label={`${r.type} receipt`} sub={`${r.id} · ${r.loadId}`} value={r.amount} />
                    ))}
                  </div>
                  <div>
                    <p className="mb-1 text-xs font-medium uppercase tracking-wide text-muted">Minus recurring deductions</p>
                    {s.deductions.length === 0 && <p className="py-1.5 text-sm text-muted">No deductions on file.</p>}
                    {s.deductions.map((d) => (
                      <Row key={d.label} label={d.label} value={d.amount} negative />
                    ))}
                  </div>
                </div>
              </>
            )}

            {s.pending.length > 0 && (
              <div className="border-t border-line bg-[#FFFBEB] px-5 py-3">
                <p className="text-xs font-medium uppercase tracking-wide text-[#92400E]">Receipts awaiting approval</p>
                {s.pending.map((r) => (
                  <div key={r.id} className="tnum flex items-center justify-between gap-3 py-1.5 text-sm">
                    <span>{r.type} receipt · {r.id} · {r.loadId} · {usd(r.amount)}</span>
                    <Button size="sm" variant="outline" onClick={() => approveReceipt(r.id)}>Approve</Button>
                  </div>
                ))}
              </div>
            )}

            {!s.empty && (
              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-4">
                <dl className="tnum flex flex-wrap gap-x-8 gap-y-2 text-sm">
                  <div><dt className="text-xs text-muted">Gross earnings</dt><dd className="font-semibold">{usd(s.earnings)}</dd></div>
                  <div><dt className="text-xs text-muted">Reimbursements</dt><dd className="font-semibold">+{usd(s.reimbTotal)}</dd></div>
                  <div><dt className="text-xs text-muted">Deductions</dt><dd className="font-semibold">−{usd(s.dedTotal)}</dd></div>
                  <div><dt className="text-xs text-muted">Net pay</dt><dd className="font-display text-xl font-bold text-brand">{usd(s.net)}</dd></div>
                </dl>
                <Button size="lg" onClick={() => finalizeSettlement(driver.id)}>
                  <CheckCircle2 size={16} /> Finalize & Approve Settlement
                </Button>
              </div>
            )}
          </Card>

          <div className="grid gap-5 md:grid-cols-2">
            <Card className="p-5">
              <AdvanceTracker advance={driver.advance} installment={s.empty ? 0 : s.installment} />
            </Card>
            <Card>
              <p className="border-b border-line px-5 py-3 text-sm font-semibold">Settlement history</p>
              {history.length === 0 ? (
                <Empty icon={Wallet} title="No approved settlements yet" />
              ) : (
                <ul className="divide-y divide-line">
                  {history.map((h) => (
                    <li key={h.id} className="tnum flex items-center justify-between px-5 py-2.5 text-sm">
                      <span>
                        <span className="font-medium">{h.id}</span>
                        <span className="ml-2 text-xs text-muted">{fmtDateLong(h.approvedAt)} · {h.loads} loads</span>
                      </span>
                      <span className="font-semibold">{usd(h.net)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

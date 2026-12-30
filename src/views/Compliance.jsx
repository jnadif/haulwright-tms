import { useStore } from '../store';
import { Badge, Button, Card, CardHeader, tdCls, thCls } from '../components/ui';
import { ACTIVE, iftaSummary } from '../lib/calc';
import { daysFromNow, fmtDateLong, num, usd } from '../lib/format';

const state = (iso) => {
  const d = daysFromNow(iso);
  return d < 0 ? 'expired' : d <= 30 ? 'soon' : 'ok';
};

function Expiry({ iso, onRenew, label }) {
  const d = daysFromNow(iso);
  const s = state(iso);
  return (
    <div>
      <p>{fmtDateLong(iso)}</p>
      <div className="mt-1 flex items-center gap-2">
        {s === 'expired' && <Badge tone="rose">Expired {-d}d ago</Badge>}
        {s === 'soon' && <Badge tone="rose">Expiring Soon · {d}d</Badge>}
        {s === 'ok' && <Badge tone="emerald">Valid · {d}d</Badge>}
        {s !== 'ok' && (
          <button onClick={onRenew} aria-label={`Record renewal: ${label}`} className="text-xs font-medium text-brand hover:underline">
            Record renewal
          </button>
        )}
      </div>
    </div>
  );
}

export default function Compliance() {
  const { drivers, loads, ifta, renew } = useStore();
  const all = drivers.flatMap((d) => [d.cdlExp, d.medExp, d.dotExp]);
  const expired = all.filter((x) => state(x) === 'expired').length;
  const soon = all.filter((x) => state(x) === 'soon').length;
  const t = iftaSummary(ifta);
  const quarter = `Q${Math.floor(new Date().getMonth() / 3) + 1} ${new Date().getFullYear()}`;

  // A driver with an expired credential who is on an active load is the urgent case.
  const atRisk = drivers.filter(
    (d) => [d.cdlExp, d.medExp, d.dotExp].some((x) => state(x) === 'expired') && loads.some((l) => l.driverId === d.id && ACTIVE.includes(l.status)),
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">Fleet, IFTA & Compliance Vault</h1>
        <p className="mt-0.5 text-sm text-muted">Driver and equipment credentials with 30-day warnings, plus the quarter-to-date fuel tax estimate.</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Expired', expired, 'rose', 'Out of service until renewed'],
          ['Expiring within 30 days', soon, 'rose', 'Schedule renewals now'],
          ['Valid', all.length - expired - soon, 'emerald', `of ${all.length} tracked credentials`],
        ].map(([label, n, tone, note]) => (
          <Card key={label} className="p-4">
            <p className="text-sm text-muted">{label}</p>
            <p className="tnum mt-2 flex items-center gap-2 font-display text-2xl font-bold">
              {n} {n > 0 && tone === 'rose' && <Badge tone="rose">Action needed</Badge>}
            </p>
            <p className="mt-0.5 text-xs text-muted">{note}</p>
          </Card>
        ))}
      </div>

      {atRisk.map((d) => (
        <div key={d.id} role="alert" className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-5 py-3 text-sm text-[#991B1B]">
          <span className="font-semibold">{d.name}</span> is assigned to an active load with an expired credential. Reassign the load or record the renewal before the truck moves.
        </div>
      ))}

      <Card>
        <CardHeader title="Compliance Matrix" sub="CDL, DOT medical card and annual DOT inspection for each driver and assigned truck." />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead className="border-b border-line bg-slate-50/60">
              <tr>
                <th className={thCls}>Driver</th>
                <th className={thCls}>CDL Expiration</th>
                <th className={thCls}>Medical Card Expiration</th>
                <th className={thCls}>Truck</th>
                <th className={thCls}>Annual DOT Inspection Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td className={tdCls}>
                    <p className="font-medium">{d.name}</p>
                    <p className="text-xs text-muted">{d.type} · CDL {d.cdlNo}</p>
                  </td>
                  <td className={tdCls}><Expiry iso={d.cdlExp} label={`${d.name} CDL`} onRenew={() => renew(d.id, 'cdlExp', 365 * 4)} /></td>
                  <td className={tdCls}><Expiry iso={d.medExp} label={`${d.name} medical card`} onRenew={() => renew(d.id, 'medExp', 365 * 2)} /></td>
                  <td className={tdCls}>
                    <p className="font-medium">#{d.truck} · {d.truckDesc}</p>
                    <p className="text-xs text-muted">VIN {d.vin}</p>
                  </td>
                  <td className={tdCls}><Expiry iso={d.dotExp} label={`Truck ${d.truck} DOT inspection`} onRenew={() => renew(d.id, 'dotExp', 365)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader
          title={`IFTA Quarterly Estimator — ${quarter} to date`}
          sub={`Fleet average ${num(t.mpg, 2)} MPG (${num(t.miles)} mi ÷ ${num(t.gallons)} gal). Fuel receipts scanned by drivers update tax-paid gallons.`}
          action={<Badge tone={t.net > 0 ? 'amber' : 'emerald'}>{t.net > 0 ? `Est. owed ${usd(t.net)}` : `Est. credit ${usd(-t.net)}`}</Badge>}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px]">
            <thead className="border-b border-line bg-slate-50/60">
              <tr>
                <th className={thCls}>State</th>
                {['Miles driven', 'Taxable gallons', 'Gallons purchased', 'Net taxable gal', 'Tax rate', 'Net tax owed / (credit)'].map((h) => (
                  <th key={h} className={`${thCls} text-right`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {t.rows.map((r) => (
                <tr key={r.state}>
                  <td className={`${tdCls} font-semibold`}>{r.state}</td>
                  <td className={`${tdCls} text-right`}>{num(r.miles)}</td>
                  <td className={`${tdCls} text-right`}>{num(r.taxable, 1)}</td>
                  <td className={`${tdCls} text-right`}>{num(r.gallons, 1)}</td>
                  <td className={`${tdCls} text-right`}>{num(r.netGal, 1)}</td>
                  <td className={`${tdCls} text-right text-muted`}>${r.rate.toFixed(4)}</td>
                  <td className={`${tdCls} text-right font-semibold ${r.tax < 0 ? 'text-[#166534]' : ''}`}>
                    {r.tax < 0 ? `(${usd(-r.tax)})` : usd(r.tax)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t border-line bg-slate-50/60 font-semibold">
              <tr>
                <td className={tdCls}>Total</td>
                <td className={`${tdCls} text-right`}>{num(t.miles)}</td>
                <td className={`${tdCls} text-right`}>{num(t.gallons, 1)}</td>
                <td className={`${tdCls} text-right`}>{num(t.gallons, 1)}</td>
                <td className={`${tdCls} text-right`}>0.0</td>
                <td className={tdCls} />
                <td className={`${tdCls} text-right`}>{t.net < 0 ? `(${usd(-t.net)})` : usd(t.net)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="border-t border-line px-5 py-3 text-xs text-muted">
          Estimate only. Tax rates are approximate diesel rates per gallon — confirm against the current IFTA rate matrix before filing.
        </p>
      </Card>
    </div>
  );
}

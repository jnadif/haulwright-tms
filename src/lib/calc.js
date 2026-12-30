import { DAY, round2 } from './format';

export const STATUSES = [
  'Draft - AI Review',
  'Dispatched',
  'At Pickup',
  'In Transit',
  'At Delivery',
  'Delivered',
  'Invoiced',
  'Factored',
  'Paid',
];

export const ACTIVE = ['Dispatched', 'At Pickup', 'In Transit', 'At Delivery'];
export const DONE = ['Delivered', 'Invoiced', 'Factored', 'Paid'];

export const NEXT_STATUS = {
  Dispatched: 'At Pickup',
  'At Pickup': 'In Transit',
  'In Transit': 'At Delivery',
  'At Delivery': 'Delivered',
};

/** Label on the driver's one-tap button for each current status. */
export const DRIVER_ACTION = {
  Dispatched: 'Arrived at Pickup',
  'At Pickup': 'Loaded / In Transit',
  'In Transit': 'Arrived at Delivery',
  'At Delivery': 'Delivered',
};

export const FACTORING_FEE = 0.03;

export const origin = (l) => l.stops[0];
export const dest = (l) => l.stops[l.stops.length - 1];
export const place = (s) => `${s.city}, ${s.state}`;

export const accTotal = (l, type) =>
  l.accessorials.filter((a) => !type || a.type === type).reduce((sum, a) => sum + a.amount, 0);

export const gross = (l) => l.linehaul + accTotal(l);
export const rpm = (l) => (l.miles > 0 ? l.linehaul / l.miles : 0);

export const isOverdue = (l) =>
  l.status === 'Invoiced' && l.invoice && new Date(l.invoice.dueAt).getTime() < Date.now();

/** Loads counted in the weekly KPIs: booked loads picked up in the last 7 days or still ahead. */
const inWeek = (l) =>
  l.status !== 'Draft - AI Review' && new Date(origin(l).appt).getTime() >= Date.now() - 7 * DAY;

export function kpis(loads) {
  const week = loads.filter(inWeek);
  const linehaul = week.reduce((s, l) => s + l.linehaul, 0);
  const miles = week.reduce((s, l) => s + l.miles, 0);
  return {
    active: loads.filter((l) => ACTIVE.includes(l.status)).length,
    weeklyGross: week.reduce((s, l) => s + gross(l), 0),
    weeklyLoads: week.length,
    avgRpm: miles ? linehaul / miles : 0,
    pending: loads.filter((l) => l.status === 'Draft - AI Review').length,
  };
}

export const payLabel = (d) =>
  d.pay.kind === 'pct' ? `${Math.round(d.pay.value * 100)}% of gross` : `$${d.pay.value.toFixed(2)} / mile`;

/**
 * Open settlement for one driver: every delivered load not yet settled,
 * approved reimbursements, recurring deductions and the advance installment.
 */
export function settlement(driver, loads, receipts) {
  const lines = loads
    .filter((l) => l.driverId === driver.id && DONE.includes(l.status) && !l.settled)
    .map((l) => {
      // Owner-operators split linehaul + detention; lumper is a pass-through reimbursement.
      const basis =
        driver.pay.kind === 'pct' ? gross(l) - accTotal(l, 'Lumper') : l.miles;
      return { load: l, basis, earn: round2(basis * driver.pay.value) };
    });

  const mine = receipts.filter((r) => r.driverId === driver.id && !r.settled && r.type !== 'Fuel');
  const reimbursements = mine.filter((r) => r.status === 'Approved');
  const pending = mine.filter((r) => r.status === 'Pending');

  const installment = Math.min(driver.advance.weekly, driver.advance.balance);
  const deductions = [...driver.deductions];
  if (installment > 0) deductions.push({ label: 'Cash Advance Installment', amount: installment });

  const earnings = round2(lines.reduce((s, x) => s + x.earn, 0));
  const reimbTotal = round2(reimbursements.reduce((s, r) => s + r.amount, 0));
  const dedTotal = round2(deductions.reduce((s, d) => s + d.amount, 0));

  return {
    lines,
    reimbursements,
    pending,
    deductions,
    installment,
    earnings,
    reimbTotal,
    dedTotal,
    miles: lines.reduce((s, x) => s + x.load.miles, 0),
    net: round2(earnings + reimbTotal - dedTotal),
    empty: lines.length === 0 && reimbursements.length === 0,
  };
}

/** IFTA: taxable gallons per state = miles there / fleet MPG; owe tax on the shortfall vs. gallons bought there. */
export function iftaSummary(rows) {
  const miles = rows.reduce((s, r) => s + r.miles, 0);
  const gallons = rows.reduce((s, r) => s + r.gallons, 0);
  const mpg = gallons ? miles / gallons : 0;
  const out = rows.map((r) => {
    const taxable = mpg ? r.miles / mpg : 0;
    const netGal = taxable - r.gallons;
    return { ...r, taxable, netGal, tax: netGal * r.rate };
  });
  return { rows: out, miles, gallons, mpg, net: out.reduce((s, r) => s + r.tax, 0) };
}

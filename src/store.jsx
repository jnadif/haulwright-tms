import { createContext, useContext, useRef, useState } from 'react';
import { seedDrivers, seedIfta, seedLoads, seedReceipts, seedSettlements, stop } from './data/seed';
import { DAY } from './lib/format';
import { DONE, FACTORING_FEE, NEXT_STATUS, settlement } from './lib/calc';

const Ctx = createContext(null);
export const useStore = () => useContext(Ctx);

const nowIso = () => new Date().toISOString();

/** Single in-memory source of truth: every view reads from here, so one action updates them all. */
export function StoreProvider({ children }) {
  const [loads, setLoads] = useState(seedLoads);
  const [drivers, setDrivers] = useState(seedDrivers);
  const [receipts, setReceipts] = useState(seedReceipts);
  const [settlements, setSettlements] = useState(seedSettlements);
  const [ifta, setIfta] = useState(seedIfta);
  const [toasts, setToasts] = useState([]);
  const seq = useRef({ load: 10492, inv: 1188, batch: 3107, receipt: 1043, stl: 412, toast: 1 });

  const patchLoad = (id, fn) => setLoads((ls) => ls.map((l) => (l.id === id ? fn(l) : l)));
  const newInvoice = () => ({
    number: `INV-${seq.current.inv++}`,
    issuedAt: nowIso(),
    dueAt: new Date(Date.now() + 30 * DAY).toISOString(),
    terms: 'Net 30',
  });

  const toast = (message, tone = 'success') => {
    const id = seq.current.toast++;
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  };

  const createLoad = (f, driverId) => {
    const id = `TR-${seq.current.load++}`;
    const load = {
      id, broker: f.broker, brokerMc: f.brokerMc, ref: f.ref, source: 'AI',
      stops: [
        stop('Pickup', f.pickupFacility, f.pickupCity, f.pickupState.toUpperCase(), f.pickupAt),
        stop('Delivery', f.deliveryFacility, f.deliveryCity, f.deliveryState.toUpperCase(), f.deliveryAt),
      ],
      miles: Number(f.miles), linehaul: Number(f.linehaul), commodity: f.commodity, weight: Number(f.weight),
      accessorials: [], docs: { rateCon: true, bol: false, pod: false },
      status: driverId ? 'Dispatched' : 'Draft - AI Review',
      driverId: driverId || null, dispatchedAt: driverId ? nowIso() : null,
      invoice: null, factor: null, paidAt: null, settled: false,
    };
    setLoads((ls) => [load, ...ls]);
    toast(driverId ? `${id} created and dispatched` : `${id} saved as draft for review`);
    return id;
  };

  const dispatchDraft = (id, driverId) => {
    patchLoad(id, (l) => ({ ...l, status: 'Dispatched', driverId, dispatchedAt: nowIso() }));
    toast(`${id} dispatched to ${drivers.find((d) => d.id === driverId)?.name}`);
  };

  /** Driver app and dispatch both move a load forward with this; it stamps the matching stop. */
  const advanceStatus = (id) => {
    const load = loads.find((l) => l.id === id);
    const next = load && NEXT_STATUS[load.status];
    if (!next) return;
    const t = nowIso();
    const last = load.stops.length - 1;
    const stops = load.stops.map((s, i) => {
      if (next === 'At Pickup' && i === 0) return { ...s, arrivedAt: t };
      if (next === 'In Transit' && i === 0) return { ...s, departedAt: t };
      // Intermediate stops are closed out when the driver reaches the final delivery.
      if (next === 'At Delivery' && i > 0 && i < last) return { ...s, arrivedAt: s.arrivedAt ?? t, departedAt: s.departedAt ?? t };
      if (next === 'At Delivery' && i === last) return { ...s, arrivedAt: t };
      if (next === 'Delivered' && i === last) return { ...s, departedAt: t };
      return s;
    });
    patchLoad(id, (l) => ({ ...l, status: next, stops, docs: next === 'In Transit' ? { ...l.docs, bol: true } : l.docs }));
    toast(`${id} is now ${next}`);
  };

  const addAccessorial = (id, acc) => {
    patchLoad(id, (l) => ({ ...l, accessorials: [...l.accessorials, acc] }));
    toast(`${acc.type} added to ${id}`);
  };

  const attachDoc = (id, key, by = 'Office') => {
    patchLoad(id, (l) => ({ ...l, docs: { ...l.docs, [key]: true } }));
    toast(`${key.toUpperCase()} attached to ${id} (${by})`);
  };

  const addReceipt = (r) => {
    const id = `R-${seq.current.receipt++}`;
    const fuel = r.type === 'Fuel';
    setReceipts((rs) => [{ ...r, id, status: fuel ? 'Logged' : 'Pending', settled: false, at: nowIso() }, ...rs]);
    if (fuel && r.gallons > 0) {
      setIfta((rows) =>
        rows.some((x) => x.state === r.state)
          ? rows.map((x) => (x.state === r.state ? { ...x, gallons: x.gallons + r.gallons } : x))
          : rows,
      );
    }
    toast(fuel ? `Fuel receipt logged — ${r.gallons} gal in ${r.state} added to IFTA` : `${r.type} receipt sent for approval`);
  };

  const approveReceipt = (id) => {
    const r = receipts.find((x) => x.id === id);
    if (!r) return;
    setReceipts((rs) => rs.map((x) => (x.id === id ? { ...x, status: 'Approved' } : x)));
    const load = loads.find((l) => l.id === r.loadId);
    // An approved lumper receipt is also billed back to the broker while the load is still unbilled.
    const billable = r.type === 'Lumper' && load && !load.invoice;
    if (billable) {
      patchLoad(load.id, (l) => ({
        ...l,
        accessorials: [...l.accessorials, { type: 'Lumper', amount: r.amount, note: `Driver receipt ${r.id}` }],
      }));
    }
    toast(billable ? `${r.id} approved — reimbursed and billed to broker` : `${r.id} approved for reimbursement`);
  };

  const generateInvoice = (id) => {
    const invoice = newInvoice();
    patchLoad(id, (l) => ({ ...l, status: 'Invoiced', invoice }));
    toast(`${invoice.number} generated — packet merged (Invoice + Rate Con + BOL + POD)`);
  };

  const submitFactoring = (ids, factorName) => {
    const batch = `FB-${seq.current.batch++}`;
    const invoices = Object.fromEntries(
      ids.map((id) => [id, loads.find((l) => l.id === id)?.invoice ?? newInvoice()]),
    );
    const factor = { name: factorName, batch, submittedAt: nowIso(), feePct: FACTORING_FEE };
    setLoads((ls) =>
      ls.map((l) => (ids.includes(l.id) ? { ...l, status: 'Factored', invoice: invoices[l.id], factor } : l)),
    );
    toast(`Batch ${batch} submitted to ${factorName} — ${ids.length} load${ids.length > 1 ? 's' : ''} factored`);
  };

  const markPaid = (id) => {
    patchLoad(id, (l) => ({ ...l, status: 'Paid', paidAt: nowIso() }));
    toast(`${id} marked paid`);
  };

  const finalizeSettlement = (driverId) => {
    const driver = drivers.find((d) => d.id === driverId);
    const s = settlement(driver, loads, receipts);
    if (s.empty) return;
    const id = `STL-0${seq.current.stl++}`;
    const loadIds = s.lines.map((x) => x.load.id);
    const receiptIds = s.reimbursements.map((r) => r.id);
    setLoads((ls) => ls.map((l) => (loadIds.includes(l.id) ? { ...l, settled: true } : l)));
    setReceipts((rs) => rs.map((r) => (receiptIds.includes(r.id) ? { ...r, settled: true } : r)));
    setDrivers((ds) =>
      ds.map((d) =>
        d.id === driverId ? { ...d, advance: { ...d.advance, balance: d.advance.balance - s.installment } } : d,
      ),
    );
    setSettlements((ss) => [
      { id, driverId, approvedAt: nowIso(), loads: s.lines.length, earnings: s.earnings, reimbTotal: s.reimbTotal, dedTotal: s.dedTotal, net: s.net },
      ...ss,
    ]);
    toast(`${id} approved for ${driver.name}`);
  };

  const renew = (driverId, key, days) => {
    setDrivers((ds) =>
      ds.map((d) => (d.id === driverId ? { ...d, [key]: new Date(Date.now() + days * DAY).toISOString() } : d)),
    );
    toast('Compliance record renewed');
  };

  const value = {
    loads, drivers, receipts, settlements, ifta, toasts,
    driverOf: (l) => drivers.find((d) => d.id === l.driverId),
    unsettledFor: (driverId) => loads.filter((l) => l.driverId === driverId && DONE.includes(l.status) && !l.settled),
    toast, createLoad, dispatchDraft, advanceStatus, addAccessorial, attachDoc, addReceipt, approveReceipt,
    generateInvoice, submitFactoring, markPaid, finalizeSettlement, renew,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

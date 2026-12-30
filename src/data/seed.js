import { DAY } from '../lib/format';
import { STATUSES } from '../lib/calc';

/*
 * All dates are relative to "now" so the demo always looks live:
 * at(-3, 8, 30) = three days ago at 08:30, rel(-4.5) = four and a half hours ago.
 */
export const at = (dayOffset, h = 8, m = 0) => {
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return new Date(d.getTime() + dayOffset * DAY).toISOString();
};
export const rel = (hours) => {
  const q = 15 * 6e4;
  return new Date(Math.round((Date.now() + hours * 36e5) / q) * q).toISOString();
};
const plus = (iso, min) => new Date(new Date(iso).getTime() + min * 6e4).toISOString();

export const CARRIER = {
  name: 'Tidewater Ridge Transport LLC',
  mc: 'MC-1284573',
  dot: 'USDOT 3619842',
  base: 'Richmond, VA',
  scac: 'TWRT',
};

export const BROKERS = {
  tql: { broker: 'Total Quality Logistics', brokerMc: 'MC-322572' },
  chr: { broker: 'C.H. Robinson', brokerMc: 'MC-384859' },
  coyote: { broker: 'Coyote Logistics', brokerMc: 'MC-561135' },
  echo: { broker: 'Echo Global Logistics', brokerMc: 'MC-511639' },
  rxo: { broker: 'RXO', brokerMc: 'MC-175953' },
  jbh: { broker: 'J.B. Hunt 360', brokerMc: 'MC-135797' },
  landstar: { broker: 'Landstar Ranger', brokerMc: 'MC-178439' },
  uber: { broker: 'Uber Freight', brokerMc: 'MC-987790' },
};

export const FACTORS = ['RTS Financial', 'OTR Solutions'];

const OO_DEDUCTIONS = [
  { label: 'ELD Fee', amount: 35 },
  { label: 'Cargo Insurance', amount: 125 },
  { label: 'Escrow', amount: 100 },
];

export const seedDrivers = [
  {
    id: 'd1', name: 'Marcus Whitfield', type: 'Owner-Operator', pay: { kind: 'pct', value: 0.8 },
    truck: '114', truckDesc: '2021 Freightliner Cascadia', vin: '3AKJHHDR5MSLK4471', phone: '(804) 555-0142',
    cdlNo: 'VA T62481193', cdlExp: at(212), medExp: at(18), dotExp: at(140),
    deductions: OO_DEDUCTIONS, advance: { original: 2500, balance: 1500, weekly: 250 },
  },
  {
    id: 'd2', name: 'Darnell Hayes', type: 'Company Driver', pay: { kind: 'mile', value: 0.65 },
    truck: '207', truckDesc: '2022 Kenworth T680', vin: '1XKYD49X4NJ118203', phone: '(804) 555-0177',
    cdlNo: 'VA B40917752', cdlExp: at(401), medExp: at(96), dotExp: at(9),
    deductions: [], advance: { original: 600, balance: 400, weekly: 100 },
  },
  {
    id: 'd3', name: 'Luis Ortega', type: 'Owner-Operator', pay: { kind: 'pct', value: 0.8 },
    truck: '131', truckDesc: '2020 Volvo VNL 760', vin: '4V4NC9EH2LN230916', phone: '(757) 555-0119',
    cdlNo: 'NC 000028841763', cdlExp: at(27), medExp: at(250), dotExp: at(75),
    deductions: OO_DEDUCTIONS, advance: { original: 0, balance: 0, weekly: 0 },
  },
  {
    id: 'd4', name: 'Tamika Brooks', type: 'Company Driver', pay: { kind: 'mile', value: 0.65 },
    truck: '212', truckDesc: '2023 Freightliner Cascadia', vin: '3AKJHHDR9PSNB7725', phone: '(540) 555-0164',
    cdlNo: 'VA K77203418', cdlExp: at(580), medExp: at(-4), dotExp: at(188),
    deductions: [], advance: { original: 0, balance: 0, weekly: 0 },
  },
  {
    id: 'd5', name: 'Ray Kowalski', type: 'Company Driver', pay: { kind: 'mile', value: 0.62 },
    truck: '219', truckDesc: '2019 Peterbilt 579', vin: '1XPBDP9X1KD604358', phone: '(717) 555-0108',
    cdlNo: 'PA 31884207', cdlExp: at(133), medExp: at(44), dotExp: at(260),
    deductions: [], advance: { original: 1000, balance: 750, weekly: 125 },
  },
];

export const stop = (kind, facility, city, state, appt) => ({
  kind, facility, city, state, appt, arrivedAt: null, departedAt: null,
});
const S = stop;

/** Fill in timestamps and document flags that follow from the load's status. */
function mk(l) {
  const i = STATUSES.indexOf(l.status);
  const stops = l.stops.map((s, n, arr) => {
    const first = n === 0;
    const last = n === arr.length - 1;
    let arrived = false;
    let departed = false;
    if (i >= 5) arrived = departed = true;
    else if (l.status === 'At Delivery') { arrived = true; departed = !last; }
    else if (l.status === 'In Transit') arrived = departed = first;
    else if (l.status === 'At Pickup') arrived = first;
    return {
      ...s,
      arrivedAt: arrived ? plus(s.appt, -12) : null,
      departedAt: departed ? plus(s.appt, first ? 95 : 70) : null,
    };
  });
  return {
    accessorials: [], invoice: null, factor: null, paidAt: null, settled: false, driverId: null,
    ...l,
    stops,
    dispatchedAt: l.driverId ? plus(stops[0].appt, -14 * 60) : null,
    docs: { rateCon: true, bol: i >= 3, pod: i >= 5 && !l.podMissing },
  };
}

const inv = (number, issued) => ({ number, issuedAt: at(issued), dueAt: at(issued + 30), terms: 'Net 30' });

export const seedLoads = [
  mk({
    id: 'TR-10491', ...BROKERS.uber, ref: 'UF-7719403', status: 'Draft - AI Review', source: 'AI',
    stops: [S('Pickup', 'Lamberts Point Marine Terminal', 'Norfolk', 'VA', at(2, 7, 0)),
      S('Delivery', 'Three Rivers Building Supply', 'Pittsburgh', 'PA', at(2, 17, 30))],
    miles: 431, linehaul: 1120, commodity: 'Engineered lumber', weight: 43800,
  }),
  mk({
    id: 'TR-10490', ...BROKERS.echo, ref: 'ECH-60412288', status: 'Draft - AI Review', source: 'AI',
    stops: [S('Pickup', 'Keystone Confection Plant', 'Harrisburg', 'PA', at(2, 9, 0)),
      S('Delivery', 'Queen City Distribution Center', 'Charlotte', 'NC', at(3, 6, 0))],
    miles: 472, linehaul: 1245, commodity: 'Packaged confectionery', weight: 38650,
  }),
  mk({
    id: 'TR-10489', ...BROKERS.landstar, ref: 'LS-5530871', status: 'Dispatched', driverId: 'd4',
    stops: [S('Pickup', 'Maumee Glass Works', 'Toledo', 'OH', at(1, 8, 0)),
      S('Delivery', 'Rappahannock Home Center DC', 'Fredericksburg', 'VA', at(2, 9, 0))],
    miles: 512, linehaul: 1385, commodity: 'Flat glass (crated)', weight: 40200,
  }),
  mk({
    id: 'TR-10488', ...BROKERS.chr, ref: '448317052', status: 'Dispatched', driverId: 'd1',
    stops: [S('Pickup', 'James River Paper Mill', 'Richmond', 'VA', rel(2)),
      S('Delivery', 'Lehigh Valley Fulfillment Center', 'Allentown', 'PA', rel(20))],
    miles: 318, linehaul: 940, commodity: 'Paper rolls', weight: 42100,
  }),
  mk({
    id: 'TR-10487', ...BROKERS.rxo, ref: 'RXO-9041276', status: 'At Pickup', driverId: 'd3',
    stops: [S('Pickup', 'Cape Fear Bulk Terminal', 'Wilmington', 'NC', rel(-0.25)),
      S('Delivery', 'Greenbrier Crossdock', 'Chesapeake', 'VA', rel(7))],
    miles: 262, linehaul: 815, commodity: 'Bagged fertilizer', weight: 44000,
  }),
  mk({
    id: 'TR-10486', ...BROKERS.tql, ref: '29917740', status: 'In Transit', driverId: 'd5',
    stops: [S('Pickup', 'Cumberland Valley Logistics Park', 'Carlisle', 'PA', rel(-4.5)),
      S('Delivery', 'Triad Retail Consolidation Center', 'Greensboro', 'NC', rel(4))],
    miles: 392, linehaul: 1060, commodity: 'General merchandise', weight: 31400,
  }),
  mk({
    id: 'TR-10485', ...BROKERS.coyote, ref: 'CY-22871904', status: 'In Transit', driverId: 'd2',
    stops: [S('Pickup', 'Shenandoah Apple Packers', 'Winchester', 'VA', rel(-3.5)),
      S('Delivery', 'Summit Foods Distribution', 'Akron', 'OH', rel(3))],
    miles: 296, linehaul: 830, commodity: 'Fresh apples (reefer 34°F)', weight: 39900,
  }),
  mk({
    id: 'TR-10484', ...BROKERS.echo, ref: 'ECH-60398117', status: 'Delivered', driverId: 'd5',
    stops: [S('Pickup', 'Antietam Beverage Co.', 'Hagerstown', 'MD', at(-2, 7, 30)),
      S('Delivery', 'Bull City Wholesale', 'Durham', 'NC', at(-2, 15, 0))],
    miles: 334, linehaul: 870, commodity: 'Bottled beverages', weight: 43500,
  }),
  mk({
    id: 'TR-10483', ...BROKERS.jbh, ref: 'JBH-3381605', status: 'Delivered', driverId: 'd4', podMissing: true,
    stops: [S('Pickup', 'Blue Ridge Steel Fabricators', 'Roanoke', 'VA', at(-3, 6, 0)),
      S('Delivery', 'Queensgate Industrial Supply', 'Cincinnati', 'OH', at(-3, 15, 30))],
    miles: 402, linehaul: 1005, commodity: 'Steel coils', weight: 44600,
  }),
  mk({
    id: 'TR-10482', ...BROKERS.tql, ref: '29911306', status: 'Delivered', driverId: 'd3',
    stops: [S('Pickup', 'Allegheny Appliance Works', 'Pittsburgh', 'PA', at(-4, 7, 0)),
      S('Stop', 'Southside Home Outlet', 'Richmond', 'VA', at(-4, 15, 0)),
      S('Delivery', 'Tidewater Appliance Wholesale', 'Norfolk', 'VA', at(-3, 8, 0))],
    miles: 428, linehaul: 1115, commodity: 'Household appliances', weight: 28700,
    accessorials: [{ type: 'Lumper', amount: 120, note: 'Unload at Norfolk — receipt R-1042' }],
  }),
  mk({
    id: 'TR-10481', ...BROKERS.chr, ref: '448290664', status: 'Delivered', driverId: 'd1',
    stops: [S('Pickup', 'Catawba Textile Mills', 'Charlotte', 'NC', at(-4, 9, 0)),
      S('Delivery', 'Dundalk Marine Warehouse', 'Baltimore', 'MD', at(-3, 7, 30))],
    miles: 441, linehaul: 1325, commodity: 'Rolled fabric', weight: 36300,
    accessorials: [{ type: 'Detention', amount: 100, note: '2 hrs past free time at consignee' }],
  }),
  mk({
    id: 'TR-10480', ...BROKERS.rxo, ref: 'RXO-9029951', status: 'Invoiced', driverId: 'd2',
    stops: [S('Pickup', 'Scioto Auto Parts Depot', 'Columbus', 'OH', at(-6, 8, 0)),
      S('Delivery', 'Commonwealth Fleet Supply', 'Richmond', 'VA', at(-5, 8, 30))],
    miles: 468, linehaul: 1170, commodity: 'Auto parts', weight: 33100, invoice: inv('INV-1187', -4),
  }),
  mk({
    id: 'TR-10478', ...BROKERS.tql, ref: '29904815', status: 'Invoiced', driverId: 'd5',
    stops: [S('Pickup', 'Lehigh Valley Fulfillment Center', 'Allentown', 'PA', at(-8, 6, 30)),
      S('Delivery', 'Capital Grocers DC', 'Raleigh', 'NC', at(-7, 5, 0))],
    miles: 446, linehaul: 1205, commodity: 'Dry grocery', weight: 41900, invoice: inv('INV-1186', -6),
    accessorials: [{ type: 'Lumper', amount: 85, note: 'Unload at Raleigh — receipt R-1039' }],
  }),
  mk({
    id: 'TR-10476', ...BROKERS.echo, ref: 'ECH-60377420', status: 'Factored', driverId: 'd4', settled: true,
    stops: [S('Pickup', 'Dundalk Marine Warehouse', 'Baltimore', 'MD', at(-12, 7, 0)),
      S('Delivery', 'Cuyahoga Industrial Park', 'Cleveland', 'OH', at(-12, 16, 0))],
    miles: 377, linehaul: 1095, commodity: 'Machine parts', weight: 37250, invoice: inv('INV-1183', -10),
    factor: { name: 'OTR Solutions', batch: 'FB-3106', submittedAt: at(-10), feePct: 0.03 },
  }),
  mk({
    id: 'TR-10474', ...BROKERS.coyote, ref: 'CY-22790318', status: 'Invoiced', driverId: 'd3', settled: true,
    stops: [S('Pickup', 'Piedmont Furniture Works', 'Greensboro', 'NC', at(-48, 8, 0)),
      S('Delivery', 'Scioto Home Furnishings DC', 'Columbus', 'OH', at(-47, 7, 0))],
    miles: 424, linehaul: 1270, commodity: 'Furniture (blanket wrapped)', weight: 22400, invoice: inv('INV-1168', -46),
  }),
  mk({
    id: 'TR-10472', ...BROKERS.landstar, ref: 'LS-5518340', status: 'Paid', driverId: 'd1', settled: true,
    stops: [S('Pickup', 'Lamberts Point Marine Terminal', 'Norfolk', 'VA', at(-22, 6, 0)),
      S('Delivery', 'Susquehanna Crossdock', 'Harrisburg', 'PA', at(-22, 14, 0))],
    miles: 302, linehaul: 985, commodity: 'Imported tile (palletized)', weight: 44100, invoice: inv('INV-1174', -21),
    accessorials: [{ type: 'Detention', amount: 150, note: '3 hrs at terminal gate' }],
    factor: { name: 'RTS Financial', batch: 'FB-3104', submittedAt: at(-21), feePct: 0.03 }, paidAt: at(-19),
  }),
  mk({
    id: 'TR-10471', ...BROKERS.chr, ref: '448201937', status: 'Paid', driverId: 'd2', settled: true,
    stops: [S('Pickup', 'James River Paper Mill', 'Richmond', 'VA', at(-24, 7, 0)),
      S('Delivery', 'Queen City Distribution Center', 'Charlotte', 'NC', at(-24, 14, 30))],
    miles: 292, linehaul: 905, commodity: 'Paper rolls', weight: 42100, invoice: inv('INV-1171', -23), paidAt: at(-4),
  }),
];

export const seedReceipts = [
  { id: 'R-1042', driverId: 'd3', loadId: 'TR-10482', type: 'Lumper', amount: 120, status: 'Approved', settled: false, at: at(-3, 8, 40) },
  { id: 'R-1041', driverId: 'd1', loadId: 'TR-10481', type: 'Scale', amount: 13.5, status: 'Pending', settled: false, at: at(-4, 10, 5) },
  { id: 'R-1040', driverId: 'd2', loadId: 'TR-10480', type: 'Scale', amount: 13.5, status: 'Approved', settled: false, at: at(-6, 9, 20) },
  { id: 'R-1039', driverId: 'd5', loadId: 'TR-10478', type: 'Lumper', amount: 85, status: 'Approved', settled: false, at: at(-7, 5, 50) },
];

export const seedSettlements = [
  { id: 'STL-0411', driverId: 'd1', approvedAt: at(-7, 16, 0), loads: 2, earnings: 1908, reimbTotal: 0, dedTotal: 510, net: 1398 },
  { id: 'STL-0410', driverId: 'd3', approvedAt: at(-7, 16, 0), loads: 2, earnings: 1764, reimbTotal: 60, dedTotal: 260, net: 1564 },
];

/* Quarter-to-date miles and tax-paid gallons by jurisdiction. Rates are estimates in $/gal for diesel. */
export const seedIfta = [
  { state: 'VA', miles: 18420, gallons: 3410, rate: 0.327 },
  { state: 'NC', miles: 12680, gallons: 1620, rate: 0.403 },
  { state: 'PA', miles: 9340, gallons: 640, rate: 0.741 },
  { state: 'OH', miles: 7215, gallons: 1385, rate: 0.47 },
  { state: 'MD', miles: 4890, gallons: 310, rate: 0.4675 },
];

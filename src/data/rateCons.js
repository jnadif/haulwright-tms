import { at, CARRIER } from './seed';
import { fmtDateLong, fmtTime, num, usd } from '../lib/format';

/* Three sample broker rate confirmations the simulated parser cycles through. */
const SAMPLES = [
  {
    file: 'TQL_RateConfirmation_29918472.pdf',
    fields: {
      broker: 'Total Quality Logistics', brokerMc: 'MC-411443', ref: '29918472',
      pickupFacility: 'Tidewater Cold Storage', pickupCity: 'Chesapeake', pickupState: 'VA', pickupAt: at(1, 8, 0),
      deliveryFacility: 'Buckeye Grocers DC #4', deliveryCity: 'Columbus', deliveryState: 'OH', deliveryAt: at(2, 6, 30),
      commodity: 'Frozen poultry (reefer -10°F)', weight: 41280, linehaul: 1540, miles: 562,
    },
    conf: { broker: 99, brokerMc: 99, ref: 98, pickupFacility: 96, pickupAt: 94, deliveryFacility: 95, deliveryAt: 88, commodity: 91, weight: 97, linehaul: 99, miles: 82 },
    address: ['4289 Ivy Pointe Blvd, Cincinnati, OH 45245', 'Dispatch 800-580-3101'],
  },
  {
    file: 'Echo_LoadTender_60421553.pdf',
    fields: {
      broker: 'Echo Global Logistics', brokerMc: 'MC-393504', ref: 'ECH-60421553',
      pickupFacility: 'Susquehanna Crossdock', pickupCity: 'Harrisburg', pickupState: 'PA', pickupAt: at(1, 10, 0),
      deliveryFacility: 'Triad Retail Consolidation Center', deliveryCity: 'Greensboro', deliveryState: 'NC', deliveryAt: at(2, 7, 0),
      commodity: 'Consumer paper goods', weight: 29850, linehaul: 1040, miles: 385,
    },
    conf: { broker: 99, brokerMc: 97, ref: 99, pickupFacility: 93, pickupAt: 96, deliveryFacility: 97, deliveryAt: 95, commodity: 86, weight: 98, linehaul: 99, miles: 84 },
    address: ['600 W Chicago Ave, Suite 725, Chicago, IL 60654', 'Carrier support 800-354-7993'],
  },
  {
    file: 'Coyote_RateCon_CY-22880146.pdf',
    fields: {
      broker: 'Coyote Logistics', brokerMc: 'MC-561135', ref: 'CY-22880146',
      pickupFacility: 'Catawba Textile Mills', pickupCity: 'Charlotte', pickupState: 'NC', pickupAt: at(1, 7, 30),
      deliveryFacility: 'Antietam Beverage Co.', deliveryCity: 'Hagerstown', deliveryState: 'MD', deliveryAt: at(1, 17, 0),
      commodity: 'PET preforms (gaylords)', weight: 34600, linehaul: 1120, miles: 388,
    },
    conf: { broker: 98, brokerMc: 99, ref: 99, pickupFacility: 97, pickupAt: 92, deliveryFacility: 90, deliveryAt: 93, commodity: 89, weight: 96, linehaul: 99, miles: 81 },
    address: ['2545 W Diversey Ave, Chicago, IL 60647', 'Carrier ops 877-626-9683'],
  },
];

const when = (iso) => `${fmtDateLong(iso)}  ${fmtTime(iso)}`;

/** Raw text of the document as the broker sent it; `k` ties a line to the field extracted from it. */
function docLines(s) {
  const f = s.fields;
  return [
    { t: f.broker.toUpperCase(), k: 'broker', h: true },
    { t: s.address[0] },
    { t: `${s.address[1]}   |   ${f.brokerMc}`, k: 'brokerMc' },
    { t: '' },
    { t: 'CARRIER RATE & LOAD CONFIRMATION', h: true },
    { t: `Load / PO #: ${f.ref}`, k: 'ref' },
    { t: `Carrier: ${CARRIER.name}   ${CARRIER.mc}   ${CARRIER.dot}` },
    { t: 'Equipment: 53\' Van / Reefer   Mode: TL   Team: No' },
    { t: '' },
    { t: 'STOP 1 — PICKUP', h: true },
    { t: `Shipper: ${f.pickupFacility}`, k: 'pickupFacility' },
    { t: `${f.pickupCity}, ${f.pickupState}`, k: 'pickupFacility' },
    { t: `Appointment: ${when(f.pickupAt)} (FCFS until 14:00)`, k: 'pickupAt' },
    { t: '' },
    { t: 'STOP 2 — DELIVERY', h: true },
    { t: `Consignee: ${f.deliveryFacility}`, k: 'deliveryFacility' },
    { t: `${f.deliveryCity}, ${f.deliveryState}`, k: 'deliveryFacility' },
    { t: `Appointment: ${when(f.deliveryAt)} — appt required`, k: 'deliveryAt' },
    { t: '' },
    { t: 'SHIPMENT', h: true },
    { t: `Commodity: ${f.commodity}`, k: 'commodity' },
    { t: `Weight: ${num(f.weight)} lbs   Pieces: 22 PLT`, k: 'weight' },
    { t: `Practical miles (est.): ${num(f.miles)}`, k: 'miles' },
    { t: '' },
    { t: 'CARRIER PAY', h: true },
    { t: `Line Haul — Flat Rate ............ ${usd(f.linehaul)}`, k: 'linehaul' },
    { t: `TOTAL CARRIER PAY (USD) .......... ${usd(f.linehaul)}`, k: 'linehaul' },
    { t: '' },
    { t: 'Detention: $50/hr after 2 hrs free, max 5 hrs, with in/out times on BOL.' },
    { t: 'Signed POD and BOL required within 48 hrs for payment. Net 30 / QuickPay 2%.' },
    { t: 'Driver must call for dispatch and track via broker app. No double brokering.' },
  ];
}

export const SAMPLE_COUNT = SAMPLES.length;

export function buildSample(i, fileName) {
  const s = SAMPLES[i % SAMPLES.length];
  return { file: fileName || s.file, fields: { ...s.fields }, conf: s.conf, lines: docLines(s) };
}

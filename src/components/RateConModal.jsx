import { useEffect, useRef, useState } from 'react';
import { Check, FileText, Loader2, Sparkles, Upload } from 'lucide-react';
import { useStore } from '../store';
import { Button, Modal, inputCls } from './ui';
import { buildSample } from '../data/rateCons';
import { toLocalInput, usd } from '../lib/format';

const PHASES = [
  'Reading document (OCR, 2 pages)',
  'Identifying broker and load reference',
  'Extracting stops, appointments and commodity',
  'Validating rate and lane mileage',
];

function Confidence({ value }) {
  const tone = value >= 95 ? ['bg-[#16A34A]', 'text-[#166534]', 'High'] : value >= 85 ? ['bg-[#D97706]', 'text-[#92400E]', 'Review'] : ['bg-[#DC2626]', 'text-[#991B1B]', 'Verify'];
  return (
    <span className={`tnum inline-flex items-center gap-1 text-[11px] font-medium ${tone[1]}`} title="Extraction confidence">
      <span className={`h-1.5 w-1.5 rounded-full ${tone[0]}`} /> {value}% · {tone[2]}
    </span>
  );
}

function Field({ label, k, conf, form, set, onHot, type = 'text', className = '', error, ...rest }) {
  const id = `rc-${k}`;
  return (
    <div className={className}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-muted">{label}</label>
        {conf != null && <Confidence value={conf} />}
      </div>
      <input
        id={id} type={type} value={form[k]} onChange={(e) => set(k, e.target.value)}
        onFocus={() => onHot(k)} onBlur={() => onHot(null)}
        aria-invalid={!!error}
        className={`${inputCls} tnum ${error ? 'border-[#DC2626]' : conf != null && conf < 90 ? 'border-[#FCD34D]' : ''}`}
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-[#991B1B]">{error}</p>}
    </div>
  );
}

export default function RateConModal({ open, onClose, onCreated }) {
  const { drivers, createLoad } = useStore();
  const [step, setStep] = useState('upload');
  const [phase, setPhase] = useState(0);
  const [sample, setSample] = useState(null);
  const [form, setForm] = useState(null);
  const [driverId, setDriverId] = useState('');
  const [hot, setHot] = useState(null);
  const [errors, setErrors] = useState({});
  const [dragging, setDragging] = useState(false);
  const count = useRef(0);
  const fileInput = useRef(null);

  useEffect(() => {
    if (open) { setStep('upload'); setPhase(0); setSample(null); setForm(null); setDriverId(''); setErrors({}); }
  }, [open]);

  // Step through the parsing phases, then show the review screen.
  useEffect(() => {
    if (step !== 'parsing') return undefined;
    const done = phase >= PHASES.length;
    const t = setTimeout(() => (done ? setStep('review') : setPhase((p) => p + 1)), done ? 300 : 650);
    return () => clearTimeout(t);
  }, [step, phase]);

  const start = (fileName) => {
    const s = buildSample(count.current++, fileName);
    setSample(s);
    setForm({ ...s.fields, pickupAt: toLocalInput(s.fields.pickupAt), deliveryAt: toLocalInput(s.fields.deliveryAt) });
    setPhase(0);
    setStep('parsing');
  };

  const set = (k, v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };

  const submit = (asDraft) => {
    const e = {};
    ['broker', 'ref', 'pickupFacility', 'pickupCity', 'deliveryFacility', 'deliveryCity', 'commodity'].forEach((k) => {
      if (!String(form[k]).trim()) e[k] = 'Required';
    });
    ['pickupState', 'deliveryState'].forEach((k) => { if (!/^[A-Za-z]{2}$/.test(form[k])) e[k] = '2 letters'; });
    if (!(Number(form.linehaul) > 0)) e.linehaul = 'Enter the rate in dollars';
    if (!(Number(form.miles) > 0)) e.miles = 'Enter loaded miles';
    if (!(Number(form.weight) > 0)) e.weight = 'Enter weight in lbs';
    if (!form.pickupAt) e.pickupAt = 'Required';
    if (!form.deliveryAt) e.deliveryAt = 'Required';
    else if (form.pickupAt && new Date(form.deliveryAt) <= new Date(form.pickupAt)) e.deliveryAt = 'Must be after pickup';
    setErrors(e);
    if (Object.keys(e).length) return;
    createLoad(
      { ...form, pickupAt: new Date(form.pickupAt).toISOString(), deliveryAt: new Date(form.deliveryAt).toISOString() },
      asDraft ? null : driverId,
    );
    onCreated();
    onClose();
  };

  const fp = { form, set, onHot: setHot };
  const rpm = form && Number(form.miles) > 0 ? Number(form.linehaul) / Number(form.miles) : 0;

  return (
    <Modal
      open={open} onClose={onClose}
      title="AI Rate Confirmation Ingestion"
      sub={step === 'review' ? `${sample.file} — check the highlighted fields, then create the load.` : 'Upload a broker rate con and the load is built for you.'}
      width={step === 'review' ? 'max-w-6xl' : 'max-w-xl'}
    >
      {step === 'upload' && (
        <div className="p-6">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); start(e.dataTransfer.files?.[0]?.name); }}
            className={`flex flex-col items-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors ${dragging ? 'border-brand bg-brand-soft' : 'border-line bg-app'}`}
          >
            <Upload size={26} className="text-brand" />
            <p className="mt-3 text-sm font-medium">Drop the rate confirmation PDF here</p>
            <p className="mt-1 text-xs text-muted">PDF, PNG or JPG up to 10 MB</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button variant="outline" onClick={() => fileInput.current?.click()}><FileText size={15} /> Choose file</Button>
              <Button onClick={() => start()}><Sparkles size={15} /> Load Sample Rate Con</Button>
            </div>
            <input ref={fileInput} type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => e.target.files?.[0] && start(e.target.files[0].name)} />
          </div>
          <p className="mt-3 text-xs text-muted">
            Prototype note: parsing is simulated. Any file you choose is read as one of three sample rate cons; nothing is uploaded.
          </p>
        </div>
      )}

      {step === 'parsing' && (
        <div className="p-6" aria-live="polite">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-app px-4 py-3">
            <FileText size={18} className="text-brand" />
            <p className="tnum min-w-0 flex-1 truncate text-sm font-medium">{sample.file}</p>
            <span className="tnum text-xs text-muted">{Math.min(100, Math.round((phase / PHASES.length) * 100))}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(phase / PHASES.length) * 100}%` }} />
          </div>
          <ul className="mt-5 space-y-3">
            {PHASES.map((p, i) => (
              <li key={p} className={`flex items-center gap-2.5 text-sm ${i > phase ? 'text-slate-400' : ''}`}>
                {i < phase ? <Check size={16} className="text-brand" /> : i === phase ? <Loader2 size={16} className="animate-spin text-brand" /> : <span className="h-4 w-4 rounded-full border border-line" />}
                {p}
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === 'review' && (
        <>
          <div className="grid lg:grid-cols-2">
            <div className="border-b border-line bg-slate-100 p-5 lg:border-b-0 lg:border-r">
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted">Source document · page 1 of 2</p>
              <div className="max-h-[60vh] overflow-y-auto rounded-md border border-line bg-white p-6 font-mono text-[11.5px] leading-[1.7] shadow-sm">
                {sample.lines.map((l, i) =>
                  l.t === '' ? <div key={i} className="h-3" /> : (
                    <p
                      key={i}
                      className={`-mx-1 whitespace-pre-wrap rounded px-1 transition-colors ${l.h ? 'font-bold' : ''} ${l.k && l.k === hot ? 'bg-[#CCFBF1] text-ink' : l.k ? 'text-ink' : 'text-muted'}`}
                    >
                      {l.t}
                    </p>
                  ),
                )}
              </div>
              <p className="mt-2 text-xs text-muted">Focus a field on the right to highlight where it was read from.</p>
            </div>

            <form className="max-h-[70vh] overflow-y-auto p-5" onSubmit={(e) => { e.preventDefault(); submit(false); }}>
              <p className="mb-3 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
                <Sparkles size={13} className="text-brand" /> Auto-extracted fields · editable
              </p>
              <div className="grid grid-cols-6 gap-3">
                <Field {...fp} k="broker" label="Broker Name" conf={sample.conf.broker} error={errors.broker} className="col-span-4" />
                <Field {...fp} k="brokerMc" label="Broker MC #" conf={sample.conf.brokerMc} className="col-span-2" />
                <Field {...fp} k="ref" label="Load Reference #" conf={sample.conf.ref} error={errors.ref} className="col-span-6" />

                <Field {...fp} k="pickupFacility" label="Pickup Facility" conf={sample.conf.pickupFacility} error={errors.pickupFacility} className="col-span-6" />
                <Field {...fp} k="pickupCity" label="City" error={errors.pickupCity} className="col-span-2" />
                <Field {...fp} k="pickupState" label="State" error={errors.pickupState} maxLength={2} className="col-span-1" />
                <Field {...fp} k="pickupAt" label="Pickup Date" type="datetime-local" conf={sample.conf.pickupAt} error={errors.pickupAt} className="col-span-3" />

                <Field {...fp} k="deliveryFacility" label="Delivery Facility" conf={sample.conf.deliveryFacility} error={errors.deliveryFacility} className="col-span-6" />
                <Field {...fp} k="deliveryCity" label="City" error={errors.deliveryCity} className="col-span-2" />
                <Field {...fp} k="deliveryState" label="State" error={errors.deliveryState} maxLength={2} className="col-span-1" />
                <Field {...fp} k="deliveryAt" label="Delivery Date" type="datetime-local" conf={sample.conf.deliveryAt} error={errors.deliveryAt} className="col-span-3" />

                <Field {...fp} k="commodity" label="Commodity" conf={sample.conf.commodity} error={errors.commodity} className="col-span-4" />
                <Field {...fp} k="weight" label="Weight (lbs)" type="number" min="0" conf={sample.conf.weight} error={errors.weight} className="col-span-2" />
                <Field {...fp} k="linehaul" label="Linehaul Rate ($)" type="number" min="0" step="0.01" conf={sample.conf.linehaul} error={errors.linehaul} className="col-span-3" />
                <Field {...fp} k="miles" label="Loaded Miles" type="number" min="0" conf={sample.conf.miles} error={errors.miles} className="col-span-3" />
              </div>

              <div className="tnum mt-4 flex items-center justify-between rounded-lg border border-line bg-app px-4 py-3 text-sm">
                <span className="text-muted">Rate per mile at these values</span>
                <span className="font-display text-lg font-bold">{usd(rpm)} <span className="text-xs font-normal text-muted">/ mi</span></span>
              </div>

              <div className="mt-4">
                <label htmlFor="rc-driver" className="mb-1 block text-xs font-medium text-muted">Assign driver (needed to dispatch)</label>
                <select id="rc-driver" value={driverId} onChange={(e) => setDriverId(e.target.value)} className={inputCls}>
                  <option value="">Leave unassigned — save as draft</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>{d.name} — Truck #{d.truck} ({d.type})</option>
                  ))}
                </select>
              </div>
            </form>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-6 py-4">
            <p className="text-xs text-muted">
              {driverId ? 'Creates the load as Dispatched on the board.' : 'No driver chosen — the load is added as Draft - AI Review.'}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>Discard</Button>
              <Button onClick={() => submit(!driverId)}><Check size={15} /> Confirm & Create Load</Button>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
}

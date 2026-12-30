import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { isOverdue } from '../lib/calc';
import { useStore } from '../store';

const TONES = {
  emerald: 'bg-[#DCFCE7] text-[#166534]',
  amber: 'bg-[#FEF3C7] text-[#92400E]',
  sky: 'bg-[#E0F2FE] text-[#075985]',
  rose: 'bg-[#FEE2E2] text-[#991B1B]',
  slate: 'bg-slate-100 text-slate-700',
};

export function Badge({ tone = 'slate', className = '', children }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}

export const STATUS_TONE = {
  'Draft - AI Review': 'amber',
  Dispatched: 'sky',
  'At Pickup': 'amber',
  'In Transit': 'amber',
  'At Delivery': 'amber',
  Delivered: 'emerald',
  Invoiced: 'slate',
  Factored: 'sky',
  Paid: 'emerald',
};

export function StatusBadge({ load, status }) {
  if (load && isOverdue(load)) return <Badge tone="rose">Overdue</Badge>;
  const s = status ?? load.status;
  return <Badge tone={STATUS_TONE[s] ?? 'slate'}>{s}</Badge>;
}

const BTN = {
  primary: 'bg-brand text-white hover:bg-brand-hover',
  outline: 'border border-line bg-white text-ink hover:bg-slate-50',
  ghost: 'text-muted hover:bg-slate-100 hover:text-ink',
};
const BTN_SIZE = { sm: 'h-8 px-2.5 text-xs', md: 'h-9 px-3.5 text-sm', lg: 'h-11 px-5 text-sm' };

export function Button({ variant = 'primary', size = 'md', className = '', type = 'button', ...props }) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${BTN[variant]} ${BTN_SIZE[size]} ${className}`}
      {...props}
    />
  );
}

export function Card({ className = '', children }) {
  return <section className={`rounded-xl border border-line bg-white ${className}`}>{children}</section>;
}

export function CardHeader({ title, sub, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-base font-semibold">{title}</h2>
        {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export const inputCls =
  'h-9 w-full rounded-md border border-line bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20';

export const thCls = 'px-4 py-2.5 text-left text-xs font-medium uppercase tracking-wide text-muted';
export const tdCls = 'whitespace-nowrap px-4 py-3 align-middle text-sm';

function useEscape(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const fn = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);
}

export function Modal({ open, onClose, title, sub, width = 'max-w-2xl', children }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto p-4 sm:p-8">
      <div className="fixed inset-0 animate-fade-in bg-slate-900/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-label={title} className={`relative w-full ${width} animate-rise rounded-xl border border-line bg-white shadow-xl`}>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {sub && <p className="mt-0.5 text-sm text-muted">{sub}</p>}
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close">
            <X size={16} />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, label, children }) {
  useEscape(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 animate-fade-in bg-slate-900/30" onClick={onClose} />
      <aside role="dialog" aria-modal="true" aria-label={label} className="absolute right-0 top-0 flex h-full w-full max-w-xl animate-slide-in flex-col border-l border-line bg-white shadow-xl">
        {children}
      </aside>
    </div>
  );
}

export function Toasts() {
  const { toasts } = useStore();
  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[60] flex w-80 flex-col gap-2" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex animate-rise items-start gap-2.5 rounded-lg border border-line bg-white px-3.5 py-3 text-sm shadow-lg">
          {t.tone === 'warn' ? (
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-[#92400E]" />
          ) : (
            <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-brand" />
          )}
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-col items-center px-6 py-10 text-center">
      {Icon && <Icon size={22} className="mb-2 text-slate-400" />}
      <p className="text-sm font-medium">{title}</p>
      {children && <p className="mt-1 max-w-sm text-sm text-muted">{children}</p>}
    </div>
  );
}

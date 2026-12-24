const severityStyles = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-sky-100 text-sky-800',
  high: 'bg-amber-100 text-amber-800',
  critical: 'bg-rose-100 text-rose-800',
};

const statusStyles = {
  open: 'bg-blue-100 text-blue-800',
  investigating: 'bg-violet-100 text-violet-800',
  resolved: 'bg-emerald-100 text-emerald-800',
  closed: 'bg-slate-200 text-slate-700',
};

export function SeverityBadge({ value }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${severityStyles[value] || 'bg-slate-100 text-slate-700'}`}>
      {value}
    </span>
  );
}

export function StatusBadge({ value }) {
  return (
    <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${statusStyles[value] || 'bg-slate-100 text-slate-700'}`}>
      {value}
    </span>
  );
}

export function SlaBadge({ overdue, label }) {
  return (
    <span
      className={`inline-flex rounded-md px-2 py-0.5 text-xs font-semibold ${
        overdue ? 'bg-rose-600 text-white' : 'bg-emerald-50 text-emerald-700'
      }`}
    >
      {label}
    </span>
  );
}

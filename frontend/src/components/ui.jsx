import { X, Loader2, CheckCircle2, AlertCircle, Clock } from 'lucide-react'

export const Spinner = ({ className = 'h-4 w-4' }) => <Loader2 className={`animate-spin ${className}`} />

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 max-w-xl text-sm text-stone-500 dark:text-stone-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function Field({ label, error, children }) {
  return (
    <div>
      {label && <label className="label">{label}</label>}
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}

const tones = {
  green: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  red: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
  gray: 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-300',
}
export const Badge = ({ tone = 'gray', children }) => (
  <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>
)

const statusMap = {
  indexed: ['green', 'Indexed', CheckCircle2], ready: ['green', 'Ready', CheckCircle2],
  indexing: ['amber', 'Indexing', Clock], pending: ['gray', 'Pending', Clock], failed: ['red', 'Failed', AlertCircle],
  ANSWERED: ['green', 'Answered', CheckCircle2], PARTIALLY_ANSWERED: ['amber', 'Partially answered', AlertCircle], NOT_FOUND: ['red', 'Not found', AlertCircle],
  NO_SOURCES: ['amber', 'No sources', AlertCircle], INDEXING: ['amber', 'Indexing', Clock], SOURCE_FAILED: ['red', 'Source failed', AlertCircle],
}
export function StatusBadge({ status }) {
  const [tone, label, Icon] = statusMap[status] || ['gray', status, Clock]
  return <Badge tone={tone}><Icon className="h-3 w-3" />{label}</Badge>
}

export const ProgressBar = ({ value }) => (
  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-800">
    <div className="h-full rounded-full bg-teal-600 transition-all duration-500" style={{ width: `${value}%` }} />
  </div>
)

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-3 rounded-full bg-stone-100 p-3 dark:bg-stone-800"><Icon className="h-6 w-6 text-stone-500" /></div>
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-stone-500 dark:text-stone-400">{text}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function Modal({ open, onClose, title, children, footer }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="card w-full max-w-lg p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        {children}
        {footer && <div className="mt-5 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  )
}

export const formatSize = (b = 0) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)
export const formatDate = (d) => new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

import { AlertTriangle, CheckCircle2, X } from 'lucide-react'
import { CARD_SHADOW } from '../../utils/ui'

export function Card({ icon: Icon, iconColor = '#adadad', title, right, children, bodyClass = 'px-5 py-4', className = '' }) {
  return (
    <div className={`card-hover bg-bg-900 border border-border rounded-md overflow-hidden ${className}`} style={{ boxShadow: CARD_SHADOW }}>
      {title && (
        <div className="flex items-center gap-2 px-5 py-3.5 flex-wrap" style={{ borderBottom: '1px solid var(--border)' }}>
          {Icon && <Icon size={13} style={{ color: iconColor }} />}
          <span className="text-xs font-semibold text-text-secondary" style={{ color: '#adadad' }}>{title}</span>
          {right && <div className="ml-auto flex items-center gap-2 flex-wrap">{right}</div>}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </div>
  )
}

export function StatTile({ label, value, sub, color = '#ffffff', loading }) {
  return (
    <div className="card-hover bg-bg-900 border border-border rounded-md px-4 py-3.5" style={{ boxShadow: CARD_SHADOW }}>
      <p className="text-xs font-semibold" style={{ color: '#adadad' }}>{label}</p>
      <p className="font-mono text-2xl font-medium leading-tight mt-1" style={{ color }}>{loading ? '…' : value}</p>
      {sub && <p className="text-[11px] truncate mt-0.5" style={{ color: '#9a9a9a' }}>{sub}</p>}
    </div>
  )
}

export function Empty({ icon: Icon, title, children }) {
  return (
    <div className="py-10 text-center">
      {Icon && (
        <div className="w-11 h-11 rounded-md mx-auto mb-3 flex items-center justify-center" style={{ background: 'var(--surface-raised)' }}>
          <Icon size={20} style={{ color: '#adadad' }} />
        </div>
      )}
      {title && <p className="text-sm font-semibold" style={{ color: '#ffffff' }}>{title}</p>}
      {children && <p className="text-xs mt-1 max-w-md mx-auto" style={{ color: '#adadad' }}>{children}</p>}
    </div>
  )
}

export function Banner({ kind = 'error', children, onClose }) {
  const s = kind === 'success'
    ? { bg: 'rgba(84,176,84,0.12)', color: '#54b054', border: 'rgba(84,176,84,0.28)', Icon: CheckCircle2 }
    : kind === 'warning'
      ? { bg: 'rgba(255,200,61,0.12)', color: '#ffc83d', border: 'rgba(255,200,61,0.30)', Icon: AlertTriangle }
      : { bg: 'rgba(241,112,123,0.12)', color: '#f1707b', border: 'rgba(241,112,123,0.28)', Icon: AlertTriangle }
  return (
    <div className="flex items-center gap-2 px-4 py-3 rounded text-xs font-semibold"
      style={{ background: s.bg, color: s.color, border: `1px solid ${s.border}` }}>
      <s.Icon size={14} className="shrink-0" />
      <span className="flex-1">{children}</span>
      {onClose && <button onClick={onClose} className="p-1 rounded" aria-label="Dismiss notification"><X size={13} /></button>}
    </div>
  )
}

export function Segmented({ options, value, onChange }) {
  return (
    <div className="flex items-center gap-0.5 rounded p-0.5" style={{ background: 'var(--surface-raised)' }}>
      {options.map(o => {
        const [key, label] = Array.isArray(o) ? o : [o, o]
        return (
          <button key={key} onClick={() => onChange(key)}
            className={`min-h-8 px-3 py-1.5 rounded-md text-[11px] font-semibold transition-all ${value === key ? 'bg-bg-800 shadow-sm' : ''}`}
            style={{ color: value === key ? '#ffffff' : '#9a9a9a' }}>
            {label}
          </button>
        )
      })}
    </div>
  )
}

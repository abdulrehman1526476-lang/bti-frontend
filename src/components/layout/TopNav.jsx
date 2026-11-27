import { RefreshCw, Menu, Shield } from 'lucide-react'

export default function TopNav({ title, subtitle, onRefresh, loading, onMenuOpen }) {
  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between h-14 px-4 sm:px-6"
      style={{
        background: 'rgba(17,27,46,0.82)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border)',
        boxShadow: '0 1px 0 rgba(0,0,0,0.20)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuOpen}
          className="lg:hidden min-h-11 min-w-11 p-2 rounded text-text-muted hover:text-text-primary hover:bg-bg-800 transition-colors shrink-0"
        >
          <Menu size={18} />
        </button>

        <div
          className="hidden lg:flex items-center justify-center w-6 h-6 rounded-md shrink-0"
          style={{ background: '#0f6cbd' }}
        >
          <Shield size={12} className="text-white" />
        </div>

        <div className="min-w-0">
          <h1 className="text-sm font-semibold text-text-primary leading-none truncate">{title}</h1>
          {subtitle && (
            <p className="text-[11px] text-text-muted mt-0.5 truncate">{subtitle}</p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onRefresh && (
          <button
            onClick={onRefresh}
            disabled={loading}
            title="Refresh data"
            className="flex min-h-10 items-center gap-1.5 px-3 py-1.5 rounded text-text-muted hover:text-text-primary transition-all text-xs font-medium disabled:opacity-40"
            style={{ background: 'var(--surface-raised)', border: '1px solid var(--border)' }}
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
      </div>
    </header>
  )
}

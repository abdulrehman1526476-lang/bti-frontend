import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronRight, ShieldAlert, FolderOpen, Search, RefreshCw } from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'
import { RiskBadge } from '../components/ui/Badge'
import { StatTile } from '../components/ui/Surface'
import api from '../api/client'
import { formatDate } from '../utils/format'

const CARD_SHADOW = '0 1px 3px rgba(0,0,0,0.35)'

const STATUS_STYLE = {
  OPEN:          { color: '#f1707b', bg: 'rgba(241,112,123,0.12)', border: 'rgba(241,112,123,0.28)' },
  INVESTIGATING: { color: '#faa06b', bg: 'rgba(250,160,107,0.12)', border: 'rgba(250,160,107,0.28)' },
  CLOSED:        { color: '#54b054', bg: 'rgba(84,176,84,0.12)', border: 'rgba(84,176,84,0.28)' },
}

const BAND = {
  CRITICAL: { color: '#f1707b', bg: 'rgba(241,112,123,0.12)' },
  HIGH:     { color: '#faa06b', bg: 'rgba(250,160,107,0.12)' },
  MEDIUM:   { color: '#ffc83d', bg: 'rgba(255,200,61,0.12)' },
  LOW:      { color: '#54b054', bg: 'rgba(84,176,84,0.12)' },
}

export default function Incidents() {
  const [incidents, setIncidents] = useState([])
  const [filter, setFilter]       = useState('ALL')
  const [search, setSearch]       = useState('')
  const [loading, setLoading]     = useState(true)
  const navigate = useNavigate()

  const fetchIncidents = () => {
    api.get('/incidents')
      .then(r => setIncidents(r.data || []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchIncidents() }, [])

  const counts = {
    ALL:          incidents.length,
    OPEN:         incidents.filter(i => i.status?.toUpperCase() === 'OPEN').length,
    INVESTIGATING:incidents.filter(i => i.status?.toUpperCase() === 'INVESTIGATING').length,
    CLOSED:       incidents.filter(i => i.status?.toUpperCase() === 'CLOSED').length,
  }

  const filtered = incidents
    .filter(i => filter === 'ALL' || i.status?.toUpperCase() === filter)
    .filter(i => !search.trim() || i.user_id?.toLowerCase().includes(search.toLowerCase()) || i.case_number?.toLowerCase().includes(search.toLowerCase()))

  const STAT_TILES = [
    { label: 'Total Cases',   value: counts.ALL,          color: '#ffffff' },
    { label: 'Open',          value: counts.OPEN,          color: '#f1707b' },
    { label: 'Investigating', value: counts.INVESTIGATING, color: '#faa06b' },
    { label: 'Closed',        value: counts.CLOSED,        color: '#54b054' },
  ]

  return (
    <AppLayout title="Incident Management" subtitle="Case tracking and forensic investigation" onRefresh={fetchIncidents} loading={loading}>
      <div className="space-y-4">

        {/* ── Stat tiles ── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {STAT_TILES.map(({ label, value, color }) => (
            <StatTile key={label} label={label} value={value} color={color} />
          ))}
        </div>

        {/* ── Table card ── */}
        <div className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
          {/* Card header */}
          <div className="flex items-center gap-3 px-5 py-3.5 flex-wrap" style={{ borderBottom: '1px solid #1f1f1f' }}>
            <div className="flex items-center gap-2">
              <ShieldAlert size={15} className="text-text-muted" />
              <span className="text-sm font-semibold text-text-primary">Incident Cases</span>
              <span className="text-xs text-text-muted">· {filtered.length} shown</span>
            </div>

            <div className="flex-1" />

            {/* Search */}
            <div className="relative">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                className="input pl-7 text-xs py-1.5 w-40"
                placeholder="Search user / case…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Filter pills */}
            <div className="flex items-center gap-0.5 rounded p-0.5" style={{ background: '#1f1f1f' }}>
              {['ALL', 'OPEN', 'INVESTIGATING', 'CLOSED'].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all ${
                    filter === f ? 'bg-bg-900 text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'
                  }`}>
                  {f === 'ALL' ? 'All' : f[0] + f.slice(1).toLowerCase()}
                  {counts[f] > 0 && <span className="ml-1 opacity-60">{counts[f]}</span>}
                </button>
              ))}
            </div>

            <button onClick={fetchIncidents}
              className="p-1.5 rounded text-text-muted hover:text-text-primary hover:bg-bg-800 transition-colors">
              <RefreshCw size={13} />
            </button>
          </div>

          {/* Table */}
          {loading ? (
            <div className="p-5 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-10 shimmer rounded-md" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="w-12 h-12 rounded-md flex items-center justify-center" style={{ background: '#1f1f1f' }}>
                <FolderOpen size={22} className="text-text-muted" />
              </div>
              <p className="font-semibold text-text-primary text-sm">No incidents found</p>
              <p className="text-xs text-text-muted">
                {filter !== 'ALL' ? `No ${filter.toLowerCase()} cases.` : 'No incident cases yet.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr style={{ borderBottom: '1px solid #1f1f1f', background: '#292929' }}>
                    {['Case #', 'User', 'Severity', 'Status', 'Risk Score', 'Assigned', 'Created', ''].map(h => (
                      <th key={h} className={`px-5 py-3 text-left text-[11px] font-bold text-text-muted uppercase tracking-wider ${
                        h === 'Risk Score' ? 'hidden md:table-cell' :
                        h === 'Assigned'   ? 'hidden lg:table-cell' :
                        h === 'Created'    ? 'hidden sm:table-cell' : ''
                      }`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((inc, idx) => {
                    const band = (inc.severity || 'LOW').toUpperCase()
                    const b    = BAND[band] || BAND.LOW
                    const st   = STATUS_STYLE[inc.status?.toUpperCase()] || STATUS_STYLE.OPEN

                    return (
                      <tr
                        key={inc.id}
                        onClick={() => navigate(`/incidents/${inc.id}`)}
                        className="cursor-pointer transition-colors hover:bg-bg-800 group"
                        style={idx < filtered.length - 1 ? { borderBottom: '1px solid #1f1f1f' } : {}}
                      >
                        {/* Case # */}
                        <td className="px-5 py-3.5">
                          <span className="font-mono text-xs font-bold px-2 py-1 rounded"
                            style={{ background: '#1f1f1f', color: '#ffffff' }}>
                            {inc.case_number}
                          </span>
                        </td>

                        {/* User */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                              style={{ background: b.color }}>
                              {(inc.user_id || '?')[0]?.toUpperCase()}
                            </div>
                            <span className="text-sm font-semibold text-text-primary">{inc.user_id}</span>
                          </div>
                        </td>

                        {/* Severity */}
                        <td className="px-5 py-3.5">
                          <RiskBadge band={inc.severity} />
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5">
                          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full"
                            style={{ background: st.bg, color: st.color, border: `1px solid ${st.border}` }}>
                            {inc.status}
                          </span>
                        </td>

                        {/* Risk Score */}
                        <td className="px-5 py-3.5 hidden md:table-cell">
                          <div className="flex items-center gap-1.5">
                            <div className="w-16 h-1.5 bg-bg-700 rounded-full overflow-hidden">
                              <div className="h-full rounded-full transition-all"
                                style={{ width: `${inc.risk_score || 0}%`, background: b.color }} />
                            </div>
                            <span className="font-mono text-xs font-bold text-text-primary">
                              {inc.risk_score?.toFixed(0) ?? '—'}
                            </span>
                          </div>
                        </td>

                        {/* Assigned */}
                        <td className="px-5 py-3.5 hidden lg:table-cell">
                          <span className="text-xs text-text-muted">{inc.assigned_to || '—'}</span>
                        </td>

                        {/* Created */}
                        <td className="px-5 py-3.5 hidden sm:table-cell">
                          <span className="text-xs text-text-muted">{formatDate(inc.created_at)}</span>
                        </td>

                        {/* Arrow */}
                        <td className="px-4 py-3.5">
                          <ChevronRight size={14} className="text-text-muted group-hover:text-text-primary transition-colors" />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}

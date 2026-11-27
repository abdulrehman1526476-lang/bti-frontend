import { useState, useEffect } from 'react'
import { ChevronDown, ChevronUp, Check, Monitor, Usb, FileUp, FileDown,
  Clock, Shield, Wifi, WifiOff, Globe, Mail, AlertTriangle, Bell, RefreshCw,
  ScanLine, ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'
import { RiskBadge, StatusBadge } from '../components/ui/Badge'
import { StatTile } from '../components/ui/Surface'
import api from '../api/client'
import { formatDate } from '../utils/format'

const utcDate = (iso) =>
  iso ? new Date(!iso.endsWith('Z') && !iso.match(/[+-]\d{2}:\d{2}$/) ? iso + 'Z' : iso) : null

function parseHostname(message = '') {
  const m = message.match(/ on ([^\s.]+)\./)
  return m ? m[1] : null
}
function parseEventLabel(message = '') {
  const m = message.match(/^([^—]+)—/)
  return m ? m[1].trim() : null
}
function formatBytes(bytes) {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api/v1'
const FETCH_LIMIT = 500

const BAND = {
  CRITICAL: { color: '#f1707b', bg: 'rgba(241,112,123,0.12)', border: 'rgba(241,112,123,0.28)', rgb: '220,38,38' },
  HIGH:     { color: '#faa06b', bg: 'rgba(250,160,107,0.12)', border: 'rgba(250,160,107,0.28)', rgb: '234,88,12' },
  MEDIUM:   { color: '#ffc83d', bg: 'rgba(255,200,61,0.12)', border: 'rgba(255,200,61,0.30)', rgb: '202,138,4' },
  LOW:      { color: '#54b054', bg: 'rgba(84,176,84,0.12)', border: 'rgba(84,176,84,0.28)', rgb: '22,163,74' },
}

const CARD_SHADOW = '0 1px 3px rgba(0,0,0,0.35)'

/* ─── AlertCard ──────────────────────────────────────────────── */
function AlertCard({ alert, onAck }) {
  const [expanded, setExpanded] = useState(false)
  const [explain, setExplain]   = useState(null)
  const [acking, setAcking]     = useState(false)

  const loadExplain = () => {
    if (expanded) { setExpanded(false); return }
    if (!explain) {
      api.get(`/explain/user/${alert.user_id}`)
        .then(r => setExplain(r.data))
        .catch(() => setExplain({}))
    }
    setExpanded(true)
  }

  const ack = (e) => {
    e.stopPropagation()
    setAcking(true)
    api.put(`/alerts/${alert.id}/acknowledge`)
      .then(() => onAck(alert.id))
      .catch(() => onAck(alert.id))
      .finally(() => setAcking(false))
  }

  const eventLabel   = parseEventLabel(alert.message)
  const cleanMessage = (alert.message || '').replace(/^\[BTI Alert\]\s*/i, '')
  const b            = BAND[alert.risk_band] || BAND.LOW

  return (
    <div className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
      <div className="flex">
        <div className="w-[3px] shrink-0" style={{ backgroundColor: b.color }} />
        <div className="flex-1 min-w-0 px-4 py-3.5">
          <div className="flex items-center gap-2 flex-wrap">
            <RiskBadge band={alert.risk_band} />
            <StatusBadge status={alert.status} />
            {alert.email_status === 'sent' && (
              <span className="flex items-center gap-1 text-[11px] font-medium" style={{ color: '#54b054' }}>
                <Mail size={10} /> Email sent
              </span>
            )}
            <span className="ml-auto text-[11px] text-text-muted flex items-center gap-1 shrink-0">
              <Clock size={10} /> {formatDate(alert.created_at)}
            </span>
          </div>
          {eventLabel && (
            <p className="text-sm font-semibold text-text-primary mt-2 leading-snug">{eventLabel}</p>
          )}
          <p className="text-xs text-text-secondary mt-1 leading-relaxed line-clamp-2">
            {eventLabel ? cleanMessage.replace(eventLabel, '').replace(/^[—\s]+/, '') : cleanMessage}
          </p>
          {expanded && explain && (
            <div className="mt-3 rounded-md p-3 space-y-2 animate-fade-in"
              style={{ background: '#292929', border: '1px solid #3d3d3d' }}>
              <p className="text-[10px] font-bold text-text-muted uppercase tracking-wider">Top Risk Drivers</p>
              {(explain.top_features || []).slice(0, 4).map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className={`font-bold text-sm ${f.direction === 'increased_risk' ? 'text-red-500' : 'text-green-500'}`}>
                    {f.direction === 'increased_risk' ? '↑' : '↓'}
                  </span>
                  <span className="flex-1 text-xs text-text-secondary capitalize">{f.feature?.replace(/_/g, ' ')}</span>
                  <span className="font-mono text-[11px] text-text-muted">SHAP {f.shap_value?.toFixed(3)}</span>
                </div>
              ))}
              {(!explain.top_features || !explain.top_features.length) && (
                <p className="text-xs text-text-muted">No explanation data.</p>
              )}
            </div>
          )}
        </div>
        <div className="flex flex-col items-center justify-start gap-1.5 px-2 py-3 shrink-0"
          style={{ borderLeft: '1px solid #1f1f1f' }}>
          <button onClick={loadExplain} title={expanded ? 'Hide' : 'Explain risk'}
            className="p-1.5 rounded hover:bg-bg-800 text-text-muted hover:text-text-primary transition-colors">
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          <button onClick={ack} disabled={acking} title="Acknowledge"
            className="p-1.5 rounded hover:bg-bg-800 text-text-muted hover:text-[#54b054] transition-colors disabled:opacity-40">
            <Check size={14} />
          </button>
        </div>
      </div>
    </div>
  )
}

/* ─── USB Panel ──────────────────────────────────────────────── */
function UsbActivityPanel({ userId }) {
  const [sessions, setSessions] = useState(null)
  const [loading, setLoading]   = useState(true)

  useEffect(() => {
    let alive = true
    const fetchAll = () =>
      api.get(`/usb/activity/${userId}`)
        .then(r => { if (alive) { setSessions(r.data || []); setLoading(false) } })
        .catch(() => { if (alive) { setSessions([]); setLoading(false) } })
    fetchAll()
    const token = localStorage.getItem('bti_token')
    const es    = new EventSource(`${API_BASE}/usb/stream/${userId}${token ? `?token=${token}` : ''}`)
    es.onmessage = (e) => { try { const d = JSON.parse(e.data); if (d.type !== 'connected') fetchAll() } catch {} }
    es.onerror   = () => {}
    // Poll every 15s as a fallback — SSE drops silently after a backend restart
    const poll = setInterval(fetchAll, 15000)
    return () => { alive = false; es.close(); clearInterval(poll) }
  }, [userId])

  if (loading) return <p className="text-xs text-text-muted py-8 text-center">Loading USB activity…</p>
  if (!sessions?.length) return <p className="text-xs text-text-muted py-8 text-center">No USB activity recorded.</p>

  return (
    <div className="space-y-3">
      {sessions.map((session, i) => (
        <div key={i} className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
          <div className="flex items-center gap-2 px-4 py-2.5" style={{ borderBottom: '1px solid #1f1f1f', background: '#292929' }}>
            <Usb size={13} style={{ color: '#479ef5' }} className="shrink-0" />
            <span className="text-xs font-semibold text-text-primary">{session.device_name}</span>
            <span className="text-xs text-text-muted ml-auto">Drive: {session.drive}</span>
          </div>
          <div className="px-4 py-3 space-y-2">
            <div className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
              <span className="text-[#54b054] font-medium">Inserted</span>
              <span className="text-text-muted ml-auto">{utcDate(session.inserted_at)?.toLocaleTimeString()}</span>
            </div>
            {session.files.length > 0 ? (
              <div className="ml-3 border-l-2 border-border pl-3 space-y-1.5">
                {session.files.map((f, fi) => (
                  <div key={fi} className="flex items-start gap-2 text-xs py-0.5">
                    {f.direction === 'OUT'
                      ? <FileUp   size={11} style={{ color: '#faa06b' }} className="shrink-0 mt-0.5" />
                      : <FileDown size={11} style={{ color: '#479ef5' }} className="shrink-0 mt-0.5" />}
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold" style={{ color: f.direction === 'OUT' ? '#faa06b' : '#479ef5' }}>
                        {f.direction === 'OUT' ? '↑ TO USB' : '↓ FROM USB'}:&nbsp;
                      </span>
                      <span className="text-text-primary break-all">{f.file_name}</span>
                      {f.file_size_bytes > 0 && <span className="text-text-muted ml-1">({formatBytes(f.file_size_bytes)})</span>}
                    </div>
                    <span className="text-text-muted shrink-0">{utcDate(f.timestamp)?.toLocaleTimeString()}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-muted ml-3 pl-3 border-l-2 border-border">No file transfers</p>
            )}
            {session.ejected_at ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                <span className="font-medium" style={{ color: '#f1707b' }}>Ejected</span>
                <span className="text-text-muted ml-auto">{utcDate(session.ejected_at)?.toLocaleTimeString()}</span>
              </div>
            ) : Date.now() - (utcDate(session.inserted_at)?.getTime() ?? 0) > 6 * 60 * 60 * 1000 ? (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-slate-400 shrink-0" />
                <span className="text-text-muted">Session ended (agent offline)</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="w-2 h-2 rounded-full bg-yellow-400 shrink-0" />
                <span className="text-yellow-600 font-medium">Still connected</span>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

/* ─── Email Panel ────────────────────────────────────────────── */
function EmailActivityPanel({ userId }) {
  const [events, setEvents]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    api.get(`/connectors/gmail/activity/${userId}`)
      .then(r => { if (alive) { setEvents(r.data || []); setLoading(false) } })
      .catch(() => { if (alive) { setEvents([]); setLoading(false) } })
    return () => { alive = false }
  }, [userId])

  if (loading) return <p className="text-xs text-text-muted py-8 text-center">Loading email activity…</p>
  if (!events?.filter(e => e.emails_sent > 0).length)
    return <p className="text-xs text-text-muted py-8 text-center">No email activity recorded.</p>

  return (
    <div className="space-y-2">
      {events.filter(ev => ev.emails_sent > 0).map((ev) => (
        <div key={ev.id} className="bg-bg-900 rounded-md px-4 py-3 flex items-center gap-3" style={{ boxShadow: CARD_SHADOW }}>
          <Mail size={14} style={{ color: '#479ef5' }} className="shrink-0" />
          <div className="flex-1 min-w-0 text-xs">
            <span className="font-semibold text-text-primary">{ev.emails_sent} sent</span>
            {ev.emails_after_hours > 0 && <span className="ml-2 font-medium inline-flex items-center gap-1" style={{ color: '#faa06b' }}><AlertTriangle size={12} strokeWidth={2} /> {ev.emails_after_hours} after hours</span>}
            {ev.avg_attachments > 0 && <span className="ml-2 text-text-muted">{ev.avg_attachments} avg attachments</span>}
          </div>
          <span className="text-[11px] text-text-muted shrink-0 flex items-center gap-1">
            <Clock size={10} />{ev.timestamp ? utcDate(ev.timestamp)?.toLocaleTimeString() : '—'}
          </span>
        </div>
      ))}
    </div>
  )
}

/* ─── VPN Panel ──────────────────────────────────────────────── */
function VpnActivityPanel({ userId }) {
  const [events, setEvents]   = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    api.get(`/connectors/vpn/activity/${userId}`)
      .then(r => { if (alive) { setEvents(r.data || []); setLoading(false) } })
      .catch(() => { if (alive) { setEvents([]); setLoading(false) } })
    return () => { alive = false }
  }, [userId])

  if (loading) return <p className="text-xs text-text-muted py-8 text-center">Loading VPN activity…</p>
  if (!events?.length) return <p className="text-xs text-text-muted py-8 text-center">No VPN activity recorded.</p>

  return (
    <div className="space-y-2">
      {events.map((ev) => {
        const isConnect = ev.action === 'CONNECT'
        return (
          <div key={ev.id} className="bg-bg-900 rounded-md px-4 py-3 flex items-center gap-3" style={{ boxShadow: CARD_SHADOW }}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ background: isConnect ? '#54b054' : '#f1707b' }} />
            <span className="text-xs font-semibold w-24 shrink-0" style={{ color: isConnect ? '#54b054' : '#f1707b' }}>
              {isConnect ? 'Connected' : 'Disconnected'}
            </span>
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              {isConnect
                ? <Wifi size={11} style={{ color: '#479ef5' }} className="shrink-0" />
                : <WifiOff size={11} className="text-text-muted shrink-0" />}
              <span className="text-xs text-text-primary truncate">{ev.gateway || 'VPN'}</span>
            </div>
            {ev.client_ip && ev.client_ip !== 'browser-extension' && (
              <div className="flex items-center gap-1.5 shrink-0">
                <Globe size={10} style={{ color: ev.external ? '#faa06b' : '#adadad' }} />
                <span className="text-xs font-mono" style={{ color: ev.external ? '#faa06b' : '#adadad' }}>{ev.client_ip}</span>
                {ev.external && (
                  <span className="text-[10px] font-bold" style={{ color: '#faa06b' }}>External</span>
                )}
              </div>
            )}
            <span className="text-[11px] text-text-muted shrink-0 flex items-center gap-1">
              <Clock size={10} />{ev.timestamp ? utcDate(ev.timestamp)?.toLocaleTimeString() : '—'}
            </span>
          </div>
        )
      })}
    </div>
  )
}

/* ─── File Scan Panel ────────────────────────────────────────── */
function FileScanPanel({ userId }) {
  const [scans, setScans]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let alive = true
    api.get(`/ingestion/file-scans?user_id=${encodeURIComponent(userId)}&limit=50`)
      .then(r => { if (alive) { setScans(r.data || []); setLoading(false) } })
      .catch(() => { if (alive) { setScans([]); setLoading(false) } })
    return () => { alive = false }
  }, [userId])

  if (loading) return <p className="text-xs text-text-muted py-8 text-center">Loading file scans…</p>
  if (!scans?.length) return <p className="text-xs text-text-muted py-8 text-center">No file scans recorded.</p>

  return (
    <div className="space-y-2">
      {scans.map((scan) => {
        const tier = scan.final_risk_tier || 'UNKNOWN'
        const b    = BAND[tier] || { color: '#adadad', bg: '#1b1b1b', border: '#3d3d3d', rgb: '148,163,184' }
        const VerdictIcon  = scan.is_malicious ? ShieldAlert : scan.is_disguised ? ShieldQuestion : ShieldCheck
        const verdictColor = scan.is_malicious ? '#f1707b' : scan.is_disguised ? '#faa06b' : '#54b054'

        return (
          <div key={scan.id} className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
            <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ borderBottom: '1px solid #1f1f1f', background: '#292929' }}>
              <VerdictIcon size={14} style={{ color: verdictColor }} className="shrink-0" />
              <span className="flex-1 min-w-0 text-xs font-semibold text-text-primary truncate">{scan.filename}</span>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                style={{ background: `rgba(${b.rgb},0.12)`, color: b.color }}>
                {tier}
              </span>
              <span className="text-[11px] text-text-muted shrink-0 flex items-center gap-1">
                <Clock size={10} />{scan.timestamp ? utcDate(scan.timestamp)?.toLocaleTimeString() : '—'}
              </span>
            </div>
            <div className="px-4 py-3 space-y-1.5">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-20 text-text-muted shrink-0">Extension</span>
                <span className="text-text-primary font-mono">{scan.extension || '—'}</span>
                {scan.is_disguised && scan.real_extension && (
                  <span className="font-medium ml-1 inline-flex items-center gap-1" style={{ color: '#faa06b' }}><AlertTriangle size={12} strokeWidth={2} /> actually {scan.real_extension}</span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className="w-20 text-text-muted shrink-0">VirusTotal</span>
                {scan.vt_checked
                  ? scan.vt_malicious > 0
                    ? <span className="font-medium" style={{ color: '#f1707b' }}>{scan.vt_malicious}/{scan.vt_engines_total} flagged</span>
                    : scan.vt_suspicious > 0
                    ? <span className="font-medium" style={{ color: '#ffc83d' }}>{scan.vt_suspicious} suspicious</span>
                    : <span style={{ color: '#54b054' }}>Clean</span>
                  : <span className="text-text-muted">Not checked</span>
                }
              </div>
              {scan.vt_threat_name && (
                <div className="flex items-center gap-2 text-xs">
                  <span className="w-20 text-text-muted shrink-0">Threat</span>
                  <span className="font-mono" style={{ color: '#f1707b' }}>{scan.vt_threat_name}</span>
                </div>
              )}
              {scan.sha256 && (
                <div className="flex items-start gap-2 text-xs">
                  <span className="w-20 text-text-muted shrink-0">SHA256</span>
                  <span className="text-text-muted font-mono text-[11px] break-all">{scan.sha256.slice(0, 20)}…</span>
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/* ─── Detail Pane ────────────────────────────────────────────── */
function DetailPane({ pc, onAck, filter }) {
  const [tab, setTab] = useState('alerts')

  const filtered = filter === 'ALL' ? pc.alerts : pc.alerts.filter(a => a.risk_band === filter)

  const TABS = [
    { key: 'alerts', label: 'Alerts',     icon: Bell,     count: pc.alerts.length },
    { key: 'scans',  label: 'File Scans', icon: ScanLine, count: null },
    { key: 'usb',    label: 'USB',        icon: Usb,      count: null },
    { key: 'vpn',    label: 'VPN',        icon: Shield,   count: null },
    { key: 'email',  label: 'Email',      icon: Mail,     count: null },
  ]

  return (
    <div className="flex flex-col h-full bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
      {/* Header */}
      <div className="px-5 py-4 shrink-0" style={{ borderBottom: '1px solid #1f1f1f' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-md flex items-center justify-center shrink-0 font-bold text-sm"
            style={{ background: '#292929', color: '#d6d6d6' }}>
            {(pc.userId || '?')[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-bold text-text-primary text-[15px] truncate">{pc.userId}</h2>
            <p className="text-xs text-text-muted mt-0.5">
              {pc.hostname ? `Endpoint: ${pc.hostname}` : 'Endpoint Agent'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0 flex-wrap justify-end">
            {['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map(band => {
              const n = pc.alerts.filter(a => a.risk_band === band).length
              if (!n) return null
              const s = BAND[band]
              return (
                <span key={band} className="text-[11px] font-bold" style={{ color: s.color }}>
                  {n} {band}
                </span>
              )
            })}
          </div>
        </div>
      </div>

      {/* Tab bar */}
      <div className="flex overflow-x-auto shrink-0 px-4 gap-0.5"
        style={{ borderBottom: '1px solid #1f1f1f', background: '#292929' }}>
        {TABS.map(({ key, label, icon: Icon, count }) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 px-3 py-3 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === key
                ? 'border-[#479ef5] text-[#479ef5]'
                : 'border-transparent text-text-muted hover:text-text-primary hover:border-border'
            }`}>
            <Icon size={12} />
            {label}
            {count !== null && (
              <span className={`ml-0.5 text-[11px] font-bold ${
                tab === key ? 'text-[#479ef5]' : 'text-text-muted'
              }`}>
                {count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5" style={{ background: '#1b1b1b' }}>
        {tab === 'alerts' && (
          filtered.length === 0
            ? <div className="text-center py-12 text-text-muted text-sm">No alerts match the current filter.</div>
            : filtered.map(a => <AlertCard key={a.id} alert={a} onAck={onAck} />)
        )}
        {tab === 'scans' && <FileScanPanel       userId={pc.userId} />}
        {tab === 'usb'   && <UsbActivityPanel   userId={pc.userId} />}
        {tab === 'vpn'   && <VpnActivityPanel   userId={pc.userId} />}
        {tab === 'email' && <EmailActivityPanel userId={pc.userId} />}
      </div>
    </div>
  )
}

/* ─── Page ───────────────────────────────────────────────────── */
export default function Alerts() {
  const [alerts, setAlerts]     = useState([])
  const [loading, setLoading]   = useState(true)
  const [filter, setFilter]     = useState('ALL')
  const [selected, setSelected] = useState(null)

  const fetchAlerts = () => {
    api.get(`/alerts?limit=${FETCH_LIMIT}`)
      .then(r => setAlerts(r.data || []))
      .catch(() => setAlerts([]))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchAlerts()
    const t = setInterval(fetchAlerts, 15000)
    return () => clearInterval(t)
  }, [])

  const onAck = (id) => setAlerts(v => v.filter(x => x.id !== id))

  const grouped = alerts.reduce((acc, a) => {
    const key = a.user_id
    if (!acc[key]) acc[key] = { userId: key, hostname: parseHostname(a.message), alerts: [] }
    acc[key].alerts.push(a)
    if (!acc[key].hostname) acc[key].hostname = parseHostname(a.message)
    return acc
  }, {})

  const pcs = Object.values(grouped).sort((a, b) => {
    const order = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW']
    const top   = (g) => order.findIndex(b => g.alerts.some(a => a.risk_band === b))
    return top(a) - top(b)
  })

  // Auto-select first endpoint on load
  useEffect(() => {
    if (pcs.length && !selected) setSelected(pcs[0].userId)
  }, [pcs.length])

  // When filter changes, if selected endpoint has no matching alerts, switch to first that does
  useEffect(() => {
    if (filter === 'ALL') return
    const current = pcs.find(p => p.userId === selected)
    const hasMatch = current?.alerts.some(a => a.risk_band === filter)
    if (!hasMatch) {
      const first = pcs.find(p => p.alerts.some(a => a.risk_band === filter))
      if (first) setSelected(first.userId)
    }
  }, [filter])

  const counts = {
    ALL:      alerts.length,
    CRITICAL: alerts.filter(a => a.risk_band === 'CRITICAL').length,
    HIGH:     alerts.filter(a => a.risk_band === 'HIGH').length,
    MEDIUM:   alerts.filter(a => a.risk_band === 'MEDIUM').length,
    LOW:      alerts.filter(a => a.risk_band === 'LOW').length,
  }

  // Only show endpoints that have alerts matching the active filter
  const visiblePcs = filter === 'ALL'
    ? pcs
    : pcs.filter(p => p.alerts.some(a => a.risk_band === filter))

  const selectedPc = visiblePcs.find(p => p.userId === selected)

  const STAT_TILES = [
    { label: 'Active Alerts', value: counts.ALL,      color: '#ffffff' },
    { label: 'Critical',      value: counts.CRITICAL, color: '#f1707b' },
    { label: 'High',          value: counts.HIGH,     color: '#faa06b' },
    { label: 'Medium',        value: counts.MEDIUM,   color: '#ffc83d' },
    { label: 'Low',           value: counts.LOW,      color: '#54b054' },
  ]

  return (
    <AppLayout title="Alert Inbox" subtitle="Real-time threat notifications" onRefresh={fetchAlerts} loading={loading} fullHeight>
      <div className="flex flex-col h-full gap-4">

        {/* ── Stats row ── */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 shrink-0">
          {STAT_TILES.map(({ label, value, color }) => (
            <StatTile key={label} label={label} value={value} color={color} />
          ))}
        </div>

        {/* ── Main content ── */}
        {loading ? (
          <div className="flex-1 flex items-center justify-center text-text-muted text-sm">Loading alerts…</div>
        ) : pcs.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 bg-bg-900 rounded-md" style={{ boxShadow: CARD_SHADOW }}>
            <ShieldCheck size={28} style={{ color: '#54b054' }} />
            <p className="font-semibold text-text-primary">All clear</p>
            <p className="text-sm text-text-muted">No active alerts across all endpoints.</p>
          </div>
        ) : (
          <div className="flex flex-col md:flex-row flex-1 min-h-0 gap-3">

            {/* ── Left: endpoint list ── */}
            <div className="w-full md:w-72 shrink-0 flex flex-col bg-bg-900 rounded-md overflow-hidden max-h-48 md:max-h-none"
              style={{ boxShadow: CARD_SHADOW }}>
              {/* List header with filter */}
              <div className="px-4 py-3 shrink-0 flex items-center gap-2 flex-wrap"
                style={{ borderBottom: '1px solid #1f1f1f' }}>
                <p className="text-[11px] font-bold text-text-muted uppercase tracking-wider flex-1">
                  Endpoints · {visiblePcs.length}
                </p>
                <div className="flex items-center gap-0.5 rounded p-0.5" style={{ background: '#1f1f1f' }}>
                  {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM'].map(f => (
                    <button key={f} onClick={() => setFilter(f)}
                      className={`px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
                        filter === f ? 'bg-bg-900 text-text-primary shadow-sm' : 'text-text-muted hover:text-text-primary'
                      }`}>
                      {f === 'ALL' ? 'All' : f[0] + f.slice(1).toLowerCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto py-2 px-2">
                {visiblePcs.map(pc => {
                  const topBand  = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].find(b => pc.alerts.some(a => a.risk_band === b)) || 'LOW'
                  const b        = BAND[topBand]
                  const isActive = selected === pc.userId
                  const visible  = filter === 'ALL' ? pc.alerts : pc.alerts.filter(a => a.risk_band === filter)

                  return (
                    <button key={pc.userId} onClick={() => setSelected(pc.userId)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-left transition-all mb-1 ${
                        isActive ? '' : 'hover:bg-bg-800'
                      }`}
                      style={isActive ? { background: '#292929', border: '1px solid #525252' } : { border: '1px solid transparent' }}>
                      <div className="w-8 h-8 rounded flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: '#292929', color: '#d6d6d6' }}>
                        {(pc.userId || '?')[0]?.toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">{pc.userId}</p>
                        {pc.hostname && <p className="text-[11px] text-text-muted truncate">{pc.hostname}</p>}
                      </div>
                      <span className="text-[11px] font-bold font-mono shrink-0" style={{ color: b.color }}>
                        {visible.length}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* ── Right: detail pane ── */}
            <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
              {selectedPc
                ? <DetailPane pc={selectedPc} onAck={onAck} filter={filter} />
                : <div className="flex-1 flex items-center justify-center text-text-muted text-sm bg-bg-900 rounded-md"
                    style={{ boxShadow: CARD_SHADOW }}>Select an endpoint from the list</div>
              }
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

import { useState, useEffect, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Shield, Siren, Activity, Clock, TrendingUp, ChevronRight,
  AlertTriangle, Target, Users, Brain, Lightbulb, Gauge,
  CheckCircle2, AlertCircle,
} from 'lucide-react'
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import AppLayout from '../components/layout/AppLayout'
import { Card } from '../components/ui/Surface'
import { RiskBadge } from '../components/ui/Badge'
import { CARD_SHADOW } from '../utils/ui'
import Skeleton from '../components/ui/Skeleton'
import api from '../api/client'
import { formatDate, scoreColor, riskBandClass } from '../utils/format'

const BAND_COLORS = {
  CRITICAL: '#f1707b',
  HIGH:     '#faa06b',
  MEDIUM:   '#ffc83d',
  LOW:      '#54b054',
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-bg-900 rounded py-1.5 px-2.5 text-[11px]" style={{ boxShadow: '0 4px 16px rgba(0,0,0,0.12)' }}>
      <p className="text-text-muted">{label}</p>
      <p className="font-bold text-risk-high">{payload[0].value} alerts</p>
    </div>
  )
}

export default function Dashboard() {
  const [data, setData]       = useState({ stats: null, users: [], alerts: [], incidents: [] })
  const [feedback, setFeedback] = useState(null)
  const [loading, setLoading] = useState(true)
  const [connStatus, setConnStatus] = useState('connecting') // 'connecting' | 'live' | 'offline'
  const navigate = useNavigate()

  const fetchAll = () => {
    Promise.allSettled([
      api.get('/risk/scores/top'),
      api.get('/alerts'),
      api.get('/incidents'),
      api.get('/incidents/metrics'),
      api.get('/anomaly/feedback/report'),
    ]).then(([top, alerts, incidents, metrics, fb]) => {
      const anySuccess = [top, alerts, incidents, metrics, fb].some(r => r.status === 'fulfilled')
      const allFailed  = [top, alerts, incidents, metrics, fb].every(r => r.status === 'rejected')
      setConnStatus(allFailed ? 'offline' : anySuccess ? 'live' : 'offline')
      setData({
        users:     top.value?.data || [],
        alerts:    alerts.value?.data || [],
        incidents: incidents.value?.data || [],
        stats:     metrics.value?.data || null,
      })
      setFeedback(fb.value?.data || null)
      setLoading(false)
    })
  }

  useEffect(() => { fetchAll(); const t = setInterval(fetchAll, 10000); return () => clearInterval(t) }, [])

  const openIncidents  = data.incidents.filter(i => i.status?.toUpperCase() === 'OPEN').length
  const criticalAlerts = data.alerts.filter(a => a.risk_band === 'CRITICAL').length
  const highAlerts     = data.alerts.filter(a => a.risk_band === 'HIGH').length
  const critAndHigh    = criticalAlerts + highAlerts
  const mttdLabel = data.stats?.avg_mttd_seconds >= 60
    ? `${(data.stats.avg_mttd_seconds / 60).toFixed(1)}m`
    : data.stats?.avg_mttd_seconds >= 1 ? `${Math.round(data.stats.avg_mttd_seconds)}s` : 'N/A'
  const precisionLabel = feedback?.precision != null
    ? `${(feedback.precision * 100).toFixed(0)}%` : 'N/A'

  const alertTrend = useMemo(() => {
    // Index alerts by day timestamp (midnight)
    const byDay = {}
    data.alerts.forEach(a => {
      if (!a.created_at) return
      const d = new Date(a.created_at)
      const ts = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
      byDay[ts] = (byDay[ts] || 0) + 1
    })
    // Always show the last 30 calendar days anchored to today, zero-filling gaps
    const today = new Date()
    return Array.from({ length: 30 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (29 - i))
      return {
        date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        count: byDay[d.getTime()] || 0,
      }
    })
  }, [data.alerts])

  const riskDistribution = useMemo(() => {
    const counts = { LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0 }
    data.users.forEach(u => { if (counts[u.risk_band] !== undefined) counts[u.risk_band]++ })
    const total = data.users.length || 1
    return [
      { key: 'LOW',      color: '#54b054', pct: Math.round(counts.LOW / total * 100) },
      { key: 'MED',      color: '#ffc83d', pct: Math.round(counts.MEDIUM / total * 100) },
      { key: 'HIGH',     color: '#faa06b', pct: Math.round(counts.HIGH / total * 100) },
      { key: 'CRIT',     color: '#f1707b', pct: Math.round(counts.CRITICAL / total * 100) },
    ]
  }, [data.users])

  const insightText = criticalAlerts > 0
    ? `${criticalAlerts} CRITICAL alert${criticalAlerts !== 1 ? 's' : ''}${highAlerts > 0 ? ` and ${highAlerts} HIGH` : ''} require immediate attention.`
    : highAlerts > 0
    ? `${highAlerts} HIGH-risk alert${highAlerts !== 1 ? 's' : ''} require analyst attention.`
    : openIncidents > 0
    ? `${openIncidents} open incident ${openIncidents === 1 ? 'case' : 'cases'} pending SOC response.`
    : 'All systems within normal behavioral parameters.'

  const kpis = [
    { value: data.alerts.length, label: 'Open Alerts',  icon: Siren },
    { value: openIncidents,      label: 'Open Cases',   icon: AlertCircle },
    { value: data.users.length,  label: 'At-Risk Users',icon: Users },
    { value: mttdLabel,          label: 'Avg MTTD',     icon: Clock },
    { value: precisionLabel,     label: 'Precision',    icon: Brain },
  ]

  return (
    <AppLayout title="Security Operations Center" subtitle="Live threat monitoring" onRefresh={fetchAll} loading={loading}>

      {/* ── KPI row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-4">
        {kpis.map(k => (
          <div key={k.label} className="card-hover bg-bg-900 rounded-md border border-border px-4 py-3.5" style={{ boxShadow: CARD_SHADOW }}>
            <div className="flex items-center gap-2 mb-2">
              <k.icon size={14} style={{ color: '#adadad' }} />
              <span className="text-[11px] font-semibold text-text-secondary truncate">{k.label}</span>
            </div>
            {loading
              ? <Skeleton height={22} className="w-16" />
              : <p className="font-mono text-[22px] font-bold leading-none text-text-primary">{k.value ?? '—'}</p>}
          </div>
        ))}
      </div>

      {/* ── Insight + risk distribution ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <Card icon={Lightbulb} title="Operational Insight" className="lg:col-span-2">
          <p className="text-[13px] text-text-secondary leading-relaxed">{insightText}</p>
          <div className="flex items-center gap-1.5 mt-3">
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${
              connStatus === 'live'    ? 'bg-emerald-400' :
              connStatus === 'offline' ? 'bg-red-400'     :
                                         'bg-amber-400'
            }`} />
            <span className={`text-[11px] font-medium ${
              connStatus === 'live'    ? 'text-emerald-400' :
              connStatus === 'offline' ? 'text-red-400'     :
                                         'text-amber-400'
            }`}>
              {connStatus === 'live'    ? 'Connected · BTI Platform active' :
               connStatus === 'offline' ? 'Disconnected · backend unreachable' :
                                          'Connecting…'}
            </span>
          </div>
        </Card>

        <Card icon={Gauge} title="Risk Distribution"
          right={<span className="text-[11px] text-text-muted">{data.users.length} users</span>}>
          <div className="flex h-2 rounded-full overflow-hidden gap-0.5 mb-3">
            {data.users.length === 0
              ? <div className="flex-1 rounded-full bg-bg-800" />
              : riskDistribution.map(d => d.pct > 0 && (
                <div key={d.key} style={{ width: `${d.pct}%`, background: d.color }} />
              ))}
          </div>
          <div className="space-y-1.5">
            {riskDistribution.map(d => (
              <div key={d.key} className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ background: d.color }} />
                  <span className="text-[11px] text-text-secondary font-medium">{d.key}</span>
                </div>
                <span className="text-[11px] font-mono font-bold text-text-primary">{loading ? '—' : `${d.pct}%`}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ── Bottom section ── */}
      <div className="space-y-4">

        {/* Row 1: At-Risk Users + Recent Incidents */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">

          {/* At-Risk Users — wider */}
          <Card
            className="lg:col-span-2"
            icon={AlertTriangle}
            title="Top At-Risk Users"
            bodyClass=""
            right={
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-text-muted">{data.users.length} total</span>
                <button onClick={() => navigate('/heatmap')}
                  className="text-[11px] font-semibold text-text-secondary hover:text-text-primary transition-colors">
                  View heatmap
                </button>
              </div>
            }
          >
            <div className="divide-y" style={{ borderColor: '#1f1f1f' }}>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-5 py-3 flex items-center gap-3">
                  <Skeleton height={34} className="w-8 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton height={13} className="w-32" />
                    <Skeleton height={10} className="w-20" />
                  </div>
                  <Skeleton height={18} className="w-16" />
                </div>
              )) : data.users.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <CheckCircle2 size={28} className="text-risk-low mx-auto mb-2 opacity-40" />
                  <p className="text-text-muted text-sm">No at-risk users detected</p>
                </div>
              ) : data.users.slice(0, 8).map((u, idx) => (
                <div
                  key={u.user_id}
                  onClick={() => navigate(`/users/${u.user_id}`)}
                  className="flex items-center gap-4 px-5 py-3 hover:bg-bg-800 cursor-pointer transition-colors group"
                >
                  <span className="w-5 text-[11px] font-bold text-text-muted text-right shrink-0">{idx + 1}</span>
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[12px] font-bold shrink-0"
                    style={{ background: '#292929', color: '#d6d6d6' }}
                  >
                    {(u.user_id || '?').replace(/[^a-zA-Z]/g, '')[0]?.toUpperCase() || '#'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-semibold text-text-primary truncate">{u.user_id}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className="w-24 h-1.5 bg-bg-700 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all"
                          style={{ width: `${u.display_score || 0}%`, background: scoreColor(u.display_score) }} />
                      </div>
                      <span className="font-mono text-[10px] font-bold" style={{ color: scoreColor(u.display_score) }}>{u.display_score}</span>
                    </div>
                  </div>
                  <RiskBadge band={u.risk_band} />
                  <ChevronRight size={13} className="text-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          </Card>

          {/* Recent Incidents */}
          <Card
            icon={Target}
            title="Recent Incidents"
            bodyClass=""
            right={
              <button onClick={() => navigate('/incidents')}
                className="text-[11px] font-semibold text-text-secondary hover:text-text-primary transition-colors">
                View all
              </button>
            }
          >
            <div className="divide-y" style={{ borderColor: '#1f1f1f' }}>
              {loading ? Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="px-4 py-3 space-y-1.5">
                  <Skeleton height={12} className="w-full" />
                  <Skeleton height={10} className="w-1/2" />
                </div>
              )) : data.incidents.length === 0 ? (
                <div className="px-4 py-12 text-center">
                  <Shield size={24} className="text-risk-low mx-auto mb-2 opacity-40" />
                  <p className="text-text-muted text-sm">No incidents yet</p>
                </div>
              ) : data.incidents.map((inc) => {
                const sev = (inc.severity || 'LOW').toUpperCase()
                const col = BAND_COLORS[sev] || '#adadad'
                return (
                  <div
                    key={inc.id}
                    onClick={() => navigate(`/incidents/${inc.id}`)}
                    className="relative flex items-center gap-3 px-4 py-3 hover:bg-bg-800 cursor-pointer transition-colors group"
                  >
                    <div className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full" style={{ background: col }} />
                    <div className="flex-1 min-w-0 pl-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold text-text-primary truncate">{inc.title || `Case #${inc.id}`}</p>
                        <span className={`${riskBandClass(sev)} shrink-0 text-[10px]`}>{sev}</span>
                      </div>
                      <p className="text-[10px] text-text-muted mt-0.5">{formatDate(inc.created_at)}</p>
                    </div>
                    <ChevronRight size={12} className="text-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                )
              })}
            </div>
          </Card>

        </div>

        {/* Row 2: Alert Activity — full width, split layout */}
        <Card
          icon={Activity}
          title="Alert Activity"
          bodyClass=""
          right={<span className="text-[11px] text-text-muted">Last 30 days</span>}
        >
          <div className="grid grid-cols-1 sm:grid-cols-4">
            {/* Stats column */}
            <div className="flex sm:flex-col justify-around sm:justify-center gap-4 sm:gap-6 px-6 py-5 sm:py-6 border-b sm:border-b-0 sm:border-r" style={{ borderColor: '#1f1f1f' }}>
              {[
                { label: 'Total Alerts',  value: data.alerts.length, icon: Siren },
                { label: 'Crit / High',   value: critAndHigh,        icon: AlertTriangle },
                { label: 'Total Cases',   value: data.incidents.length, icon: Target },
              ].map(s => (
                <div key={s.label} className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5">
                    <s.icon size={11} style={{ color: '#adadad' }} />
                    <span className="text-[10px] font-semibold text-text-muted uppercase tracking-wide">{s.label}</span>
                  </div>
                  <p className="font-bold text-2xl leading-none text-text-primary">{loading ? '—' : s.value}</p>
                </div>
              ))}
            </div>
            {/* Chart column */}
            <div className="sm:col-span-3 p-4 sm:p-5">
              {loading ? (
                <Skeleton height={160} className="w-full rounded-md" />
              ) : alertTrend.length === 0 ? (
                <div className="h-40 flex flex-col items-center justify-center text-center">
                  <TrendingUp size={22} className="text-text-muted mb-2 opacity-40" />
                  <p className="text-text-muted text-sm">No alert data yet</p>
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={160}>
                  <AreaChart data={alertTrend} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                    <defs>
                      <linearGradient id="alertGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%"  stopColor="#d13438" stopOpacity={0.14} />
                        <stop offset="95%" stopColor="#d13438" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="date" tick={{ fill: '#adadad', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#adadad', fontSize: 10 }} axisLine={false} tickLine={false} />
                    <Tooltip content={<ChartTooltip />} />
                    <Area type="monotone" dataKey="count" stroke="#d13438" strokeWidth={2}
                      fill="url(#alertGrad)"
                      dot={{ r: 3, fill: '#d13438', strokeWidth: 0 }}
                      activeDot={{ r: 5, fill: '#d13438', strokeWidth: 0 }} />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </Card>

      </div>
    </AppLayout>
  )
}

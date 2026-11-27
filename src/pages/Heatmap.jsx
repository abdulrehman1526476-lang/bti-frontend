import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts'
import { Grid3x3, Users, TrendingUp, AlertTriangle, ChevronRight } from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'
import { RiskBadge } from '../components/ui/Badge'
import { StatTile } from '../components/ui/Surface'
import api from '../api/client'

const CARD_SHADOW = '0 1px 3px rgba(0,0,0,0.35)'

const BAND = {
  CRITICAL: { color: '#f1707b', bg: 'rgba(241,112,123,0.12)', rgb: '220,38,38' },
  HIGH:     { color: '#faa06b', bg: 'rgba(250,160,107,0.12)', rgb: '234,88,12' },
  MEDIUM:   { color: '#ffc83d', bg: 'rgba(255,200,61,0.12)', rgb: '202,138,4' },
  LOW:      { color: '#54b054', bg: 'rgba(84,176,84,0.12)', rgb: '22,163,74' },
}
const bandOf = (s) => s >= 80 ? 'CRITICAL' : s >= 60 ? 'HIGH' : s >= 40 ? 'MEDIUM' : 'LOW'
const shortDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString([], { month: 'short', day: 'numeric', timeZone: 'UTC' })

function Card({ icon: Icon, iconColor = '#adadad', title, right, children, bodyClass = 'px-5 py-4' }) {
  return (
    <div className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
      <div className="flex items-center gap-2 px-5 py-3.5 flex-wrap" style={{ borderBottom: '1px solid #1f1f1f' }}>
        <Icon size={13} style={{ color: iconColor }} />
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#adadad' }}>{title}</span>
        {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
      </div>
      <div className={bodyClass}>{children}</div>
    </div>
  )
}

function HeatCell({ cell, onClick }) {
  if (cell.score === null) {
    return <div className="h-9 rounded-md" style={{ background: '#1b1b1b', border: '1px dashed #3d3d3d' }} title={`${shortDate(cell.date)}: no scores`} />
  }
  const b = BAND[bandOf(cell.score)]
  const alpha = 0.18 + (cell.score / 100) * 0.72
  return (
    <button onClick={onClick}
      className="h-9 w-full rounded-md flex items-center justify-center text-[11px] font-bold transition-transform hover:scale-105"
      style={{ background: `rgba(${b.rgb},${alpha})`, color: alpha > 0.55 ? '#fff' : b.color }}
      title={`${shortDate(cell.date)}: average ${cell.score} across ${cell.users} user${cell.users !== 1 ? 's' : ''}`}>
      {cell.score}
    </button>
  )
}

function TrendTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  const b = BAND[bandOf(p.score)]
  return (
    <div className="bg-bg-900 rounded-md p-3" style={{ boxShadow: '0 12px 32px rgba(0,0,0,0.12)', border: '1px solid #1f1f1f' }}>
      <p className="text-[11px] font-semibold mb-1" style={{ color: '#adadad' }}>{shortDate(p.date)}</p>
      <p className="text-sm font-bold" style={{ color: b.color }}>{p.score} <span className="text-[10px]">{bandOf(p.score)}</span></p>
      <p className="text-[10px]" style={{ color: '#adadad' }}>{p.users} user{p.users !== 1 ? 's' : ''} scored</p>
    </div>
  )
}

export default function Heatmap() {
  const navigate = useNavigate()
  const [depts, setDepts]       = useState([])
  const [grid, setGrid]         = useState({ dates: [], rows: [] })
  const [selected, setSelected] = useState(null)
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState('')

  const load = useCallback(() => {
    Promise.all([api.get('/heatmap/departments'), api.get('/heatmap/grid')])
      .then(([d, g]) => {
        const list = d.data || []
        setDepts(list)
        setGrid(g.data || { dates: [], rows: [] })
        setSelected(prev => prev && list.some(x => x.department === prev) ? prev : list[0]?.department || null)
        setError('')
      })
      .catch(() => setError('Could not load department risk data. Please try again.'))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const refresh = () => { setLoading(true); load() }

  const assigned   = depts.filter(d => d.department !== 'Unassigned')
  const topDept    = assigned[0]
  const allMembers = depts.flatMap(d => d.members.map(m => ({ ...m, department: d.department })))
  const topUser    = allMembers.reduce((a, m) => (!a || m.score > a.score ? m : a), null)
  const avgScore   = allMembers.length ? Math.round(allMembers.reduce((s, m) => s + m.score, 0) / allMembers.length) : 0

  const dept     = depts.find(d => d.department === selected)
  const row      = grid.rows.find(r => r.department === selected)
  const trend    = (row?.cells || []).filter(c => c.score !== null)
  const deptBand = dept ? BAND[bandOf(dept.avg_risk_score)] : BAND.LOW

  const tiles = [
    { label: 'Departments', value: assigned.length, sub: `${allMembers.length} scored users`, color: '#ffffff' },
    { label: 'Average risk', value: avgScore, sub: bandOf(avgScore), color: BAND[bandOf(avgScore)].color },
    { label: 'Highest department', value: topDept?.avg_risk_score ?? '—', sub: topDept?.department || 'none', color: topDept ? BAND[bandOf(topDept.avg_risk_score)].color : '#adadad' },
    { label: 'Highest individual', value: topUser?.score ?? '—', sub: topUser ? `${topUser.user_id} · ${topUser.department}` : 'none', color: topUser ? BAND[bandOf(topUser.score)].color : '#adadad' },
  ]

  return (
    <AppLayout title="Risk Heatmap" subtitle="Departmental threat posture over time" onRefresh={refresh} loading={loading}>
      <div className="space-y-4">

        {error && (
          <div className="flex items-center gap-2 px-4 py-3 rounded-md text-xs font-semibold"
            style={{ background: 'rgba(241,112,123,0.12)', color: '#d13438', border: '1px solid rgba(241,112,123,0.28)' }}>
            <AlertTriangle size={14} /> {error}
          </div>
        )}

        {/* Stat tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {tiles.map(t => (
            <StatTile key={t.label} label={t.label} value={t.value} sub={t.sub} color={t.color} loading={loading} />
          ))}
        </div>

        {/* Heatmap grid */}
        <Card icon={Grid3x3} iconColor="#adadad" title="Department × Day"
          right={grid.dates.length > 0 && (
            <span className="text-[10px]" style={{ color: '#adadad' }}>
              {shortDate(grid.dates[0])} to {shortDate(grid.dates[grid.dates.length - 1])} · daily average of members' risk scores
            </span>
          )}>
          {loading ? <div className="h-48 shimmer rounded-md" /> : grid.rows.length === 0 ? (
            <p className="text-xs text-center py-10" style={{ color: '#adadad' }}>No risk scores recorded yet.</p>
          ) : (
            <>
              <div className="overflow-x-auto">
                <div className="min-w-[640px]" style={{ display: 'grid', gridTemplateColumns: `170px repeat(${grid.dates.length}, minmax(34px, 1fr))`, gap: 4 }}>
                  <div />
                  {grid.dates.map(d => (
                    <div key={d} className="text-[10px] text-center font-semibold pb-1" style={{ color: '#adadad' }}>{shortDate(d)}</div>
                  ))}
                  {grid.rows.map(r => {
                    const info = depts.find(d => d.department === r.department)
                    const active = r.department === selected
                    return [
                      <button key={`${r.department}-label`} onClick={() => setSelected(r.department)}
                        className="flex items-center gap-2 rounded-md px-2 text-left transition-colors hover:bg-bg-800"
                        style={{ background: active ? '#1f1f1f' : undefined, borderLeft: `3px solid ${active ? '#479ef5' : 'transparent'}` }}>
                        <span className="text-xs font-semibold truncate flex-1" style={{ color: r.department === 'Unassigned' ? '#adadad' : '#ffffff' }}>{r.department}</span>
                        {info && <span className="text-[10px] font-mono font-bold" style={{ color: BAND[bandOf(info.avg_risk_score)].color }}>{info.avg_risk_score}</span>}
                      </button>,
                      ...r.cells.map(c => <HeatCell key={`${r.department}-${c.date}`} cell={c} onClick={() => setSelected(r.department)} />),
                    ]
                  })}
                </div>
              </div>
              <div className="flex items-center gap-4 flex-wrap mt-4 pt-3" style={{ borderTop: '1px solid #1f1f1f' }}>
                {Object.entries({ LOW: '0–39', MEDIUM: '40–59', HIGH: '60–79', CRITICAL: '80+' }).map(([k, range]) => (
                  <div key={k} className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-sm" style={{ background: BAND[k].color }} />
                    <span className="text-[10px] font-semibold" style={{ color: '#adadad' }}>{k} {range}</span>
                  </div>
                ))}
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm" style={{ background: '#1b1b1b', border: '1px dashed #525252' }} />
                  <span className="text-[10px] font-semibold" style={{ color: '#adadad' }}>No scores that day</span>
                </div>
                <span className="text-[10px] ml-auto" style={{ color: '#adadad' }}>Unassigned = accounts not linked to an employee record</span>
              </div>
            </>
          )}
        </Card>

        {/* Selected department */}
        {dept && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
            <div className="lg:col-span-3">
              <Card icon={TrendingUp} iconColor={deptBand.color} title={`${dept.department} · Daily Trend`}
                right={<span className="text-[10px]" style={{ color: '#adadad' }}>{trend.length} day{trend.length !== 1 ? 's' : ''} with scores</span>}>
                {trend.length === 0 ? (
                  <p className="text-xs text-center py-10" style={{ color: '#adadad' }}>No daily scores in this window.</p>
                ) : (
                  <ResponsiveContainer width="100%" height={240} minWidth={0}>
                    <AreaChart data={trend} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="deptTrend" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={deptBand.color} stopOpacity={0.2} />
                          <stop offset="100%" stopColor={deptBand.color} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" stroke="#1f1f1f" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: '#adadad', fontSize: 10 }} axisLine={{ stroke: '#3d3d3d' }} tickLine={false} />
                      <YAxis domain={[0, 100]} ticks={[0, 40, 60, 80, 100]} tick={{ fill: '#adadad', fontSize: 10 }} axisLine={false} tickLine={false} width={36} />
                      <Tooltip content={<TrendTooltip />} cursor={{ stroke: '#3d3d3d', strokeDasharray: '4 2' }} />
                      {[['CRITICAL', 80], ['HIGH', 60], ['MEDIUM', 40]].map(([k, y]) => (
                        <ReferenceLine key={k} y={y} stroke={BAND[k].color} strokeOpacity={0.5} strokeDasharray="5 4"
                          label={{ value: k, position: 'insideTopRight', fontSize: 11, fill: BAND[k].color, fontWeight: 600 }} />
                      ))}
                      <Area type="monotone" dataKey="score" stroke={deptBand.color} strokeWidth={2.5} fill="url(#deptTrend)"
                        dot={{ r: 3.5, fill: '#fff', stroke: deptBand.color, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </Card>
            </div>
            <div className="lg:col-span-2">
              <Card icon={Users} iconColor={deptBand.color} title="Members" bodyClass="px-3 py-3"
                right={<span className="text-[10px]" style={{ color: '#adadad' }}>avg {dept.avg_risk_score} · max {dept.max_risk_score} · {dept.total_events} events</span>}>
                <div className="space-y-1">
                  {dept.members.map(m => {
                    const mb = BAND[bandOf(m.score)]
                    return (
                      <button key={m.user_id} onClick={() => navigate(`/users/${encodeURIComponent(m.user_id)}`)}
                        className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors hover:bg-bg-800 group">
                        <span className="w-7 h-7 rounded flex items-center justify-center text-[11px] font-bold text-white shrink-0"
                          style={{ background: mb.color }}>{m.user_id[0]?.toUpperCase()}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold truncate" style={{ color: '#ffffff' }}>{m.user_id}</p>
                          <p className="text-[10px]" style={{ color: '#adadad' }}>{m.events} events</p>
                        </div>
                        <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: '#1f1f1f' }}>
                          <div className="h-full rounded-full" style={{ width: `${m.score}%`, background: mb.color }} />
                        </div>
                        <span className="font-mono text-xs font-bold w-6 text-right" style={{ color: mb.color }}>{m.score}</span>
                        <RiskBadge band={m.risk_band} />
                        <ChevronRight size={12} style={{ color: '#adadad' }} />
                      </button>
                    )
                  })}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

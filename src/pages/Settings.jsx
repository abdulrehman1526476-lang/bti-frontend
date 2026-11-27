import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Save, RefreshCw, Brain, RotateCcw, TrendingUp, Download, Trash2, ShieldCheck, SlidersHorizontal, Plug, ChevronRight, Info } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine } from 'recharts'
import AppLayout from '../components/layout/AppLayout'
import { Card, Empty, Banner } from '../components/ui/Surface'
import { apiError } from '../utils/ui'
import api from '../api/client'
import { formatDate } from '../utils/format'
import { getUser } from '../utils/auth'

const WEIGHTS = [
  ['alpha', 'α · ML anomaly (Signal A)'],
  ['beta',  'β · Baseline deviation (Signal B)'],
  ['gamma', 'γ · Context indicators (Signal C)'],
  ['delta', 'δ · Asset tier (Signal D)'],
]
const CONNECTOR_NAMES = { vpn: 'VPN', gdrive: 'Google Drive', gitlab: 'GitLab', jira: 'Jira', slack: 'Slack' }
const fmt = (v, d = 3) => (v == null ? 'n/a' : Number(v).toFixed(d))

export default function Settings() {
  const navigate = useNavigate()
  const isAdmin = getUser()?.role === 'admin'

  const [weights, setWeights]       = useState(null)
  const [savedWeights, setSaved]    = useState(null)
  const [connectors, setConnectors] = useState([])
  const [retrain, setRetrain]       = useState(null)
  const [history, setHistory]       = useState([])
  const [tokens, setTokens]         = useState([])
  const [busy, setBusy]             = useState('')
  const [msg, setMsg]               = useState(null)
  const pollRef = useRef(null)

  const say = (kind, text) => setMsg({ kind, text })

  const loadRetrain = useCallback(() => {
    if (!isAdmin) return
    api.get('/admin/retrain/status').then(r => setRetrain(r.data)).catch(e => say('error', apiError(e, 'Could not load retraining status.')))
    api.get('/admin/retrain/history?limit=10').then(r => setHistory(r.data || [])).catch(() => {})
  }, [isAdmin])

  const loadTokens = useCallback(() => {
    api.get('/agent/tokens').then(r => setTokens(r.data || [])).catch(e => say('error', apiError(e, 'Could not load agent tokens.')))
  }, [])

  useEffect(() => {
    api.get('/risk/weights').then(r => { setWeights(r.data); setSaved(r.data) }).catch(e => say('error', apiError(e, 'Could not load risk weights.')))
    api.get('/connectors/config').then(r => setConnectors(r.data || [])).catch(() => {})
    loadRetrain()
    loadTokens()
  }, [loadRetrain, loadTokens])

  useEffect(() => {
    if (retrain?.is_running) pollRef.current = setInterval(loadRetrain, 5000)
    return () => clearInterval(pollRef.current)
  }, [retrain?.is_running, loadRetrain])

  const total   = weights ? Object.values(weights).reduce((a, b) => a + b, 0) : 0
  const totalOk = Math.abs(total - 1) < 0.01
  const dirty   = weights && savedWeights && WEIGHTS.some(([k]) => weights[k] !== savedWeights[k])

  const saveWeights = () => {
    setBusy('weights')
    api.put('/risk/weights', weights)
      .then(r => { setSaved(r.data.weights); setWeights(r.data.weights); say('success', 'Weights saved. They apply to events scored from now on; existing scores are unchanged.') })
      .catch(e => say('error', apiError(e, 'Could not save the weights.')))
      .finally(() => setBusy(''))
  }

  const startRetrain = () => {
    setBusy('retrain')
    api.post('/admin/retrain')
      .then(() => { say('success', 'Retraining started. This can take several minutes.'); loadRetrain() })
      .catch(e => say('error', apiError(e, 'Could not start retraining.')))
      .finally(() => setBusy(''))
  }

  const rollback = () => {
    if (!window.confirm('Restore the previous model versions? The current models will be replaced.')) return
    setBusy('rollback')
    api.post('/admin/retrain/rollback')
      .then(r => { say('success', r.data.message || 'Previous models restored.'); loadRetrain() })
      .catch(e => say('error', apiError(e, 'Rollback failed.')))
      .finally(() => setBusy(''))
  }

  const downloadAgent = () => {
    setBusy('agent')
    api.get('/agent/download', { responseType: 'blob' })
      .then(r => {
        const url = URL.createObjectURL(new Blob([r.data], { type: 'application/zip' }))
        const a = document.createElement('a')
        a.href = url
        a.download = r.headers['content-disposition']?.match(/filename="(.+?)"/)?.[1] || 'bti-agent.zip'
        a.click()
        URL.revokeObjectURL(url)
        say('success', 'Agent downloaded with a new token. Extract it, then run npm install and npm start.')
        loadTokens()
      })
      .catch(e => say('error', apiError(e, 'Could not download the agent.')))
      .finally(() => setBusy(''))
  }

  const revoke = (t) => {
    if (!window.confirm(`Revoke this token? Any agent using it will stop being able to send data.`)) return
    setBusy(`revoke-${t.id}`)
    api.delete(`/agent/tokens/${t.id}`)
      .then(loadTokens)
      .catch(e => say('error', apiError(e, 'Could not revoke the token.')))
      .finally(() => setBusy(''))
  }

  const chartData = [...history].reverse().filter(r => r.xgb_auroc_after || r.lstm_auroc_after).map(r => ({
    run: `#${r.id}`, date: formatDate(r.created_at),
    XGBoost: r.xgb_auroc_after ? +r.xgb_auroc_after.toFixed(4) : null,
    LSTM: r.lstm_auroc_after ? +r.lstm_auroc_after.toFixed(4) : null,
  }))
  const latest = retrain?.latest
  const activeTokens = tokens.filter(t => t.status === 'active').length

  return (
    <AppLayout title="Settings" subtitle="Risk model, retraining and endpoint agents">
      <div className="space-y-4">
        {msg && <Banner kind={msg.kind} onClose={() => setMsg(null)}>{msg.text}</Banner>}

        {/* Page header */}
        <div>
          <h1 className="text-xl font-bold text-text-primary">Settings</h1>
          <p className="text-sm text-text-secondary mt-0.5">Risk model weights, retraining, and endpoint agents</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Weights */}
          <div className="lg:col-span-2">
            <Card icon={SlidersHorizontal} iconColor="#adadad" title="Risk Signal Weights"
              right={!isAdmin && <span className="text-[10px]" style={{ color: '#adadad' }}>read-only · admin can edit</span>}>
              <p className="text-xs mb-4" style={{ color: '#adadad' }}>
                Combined score R = α·A + β·B + γ·C + δ·D, then mapped to 0–100. Weights must add up to 1.
              </p>
              {!weights ? <div className="h-32 shimmer rounded-md" /> : (
                <>
                  <div className="space-y-4">
                    {WEIGHTS.map(([k, label]) => (
                      <div key={k}>
                        <div className="flex justify-between mb-1">
                          <span className="text-xs" style={{ color: '#adadad' }}>{label}</span>
                          <span className="text-xs font-mono font-bold" style={{ color: '#ffffff' }}>{weights[k].toFixed(2)}</span>
                        </div>
                        <input type="range" min={0} max={1} step={0.05} value={weights[k]} disabled={!isAdmin}
                          onChange={e => setWeights(w => ({ ...w, [k]: parseFloat(e.target.value) }))}
                          className="w-full h-1.5 rounded-full accent-slate-900 disabled:opacity-60" />
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center gap-3 mt-4 flex-wrap">
                    <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                      style={totalOk ? { background: 'rgba(84,176,84,0.12)', color: '#54b054' } : { background: 'rgba(241,112,123,0.12)', color: '#f1707b' }}>
                      Sum {total.toFixed(2)} {totalOk ? '· valid' : '· must equal 1.00'}
                    </span>
                    {isAdmin && (
                      <>
                        <button onClick={saveWeights} disabled={!totalOk || !dirty || busy === 'weights'} className="btn-primary gap-1.5 text-xs">
                          <Save size={13} />{busy === 'weights' ? 'Saving…' : 'Save weights'}
                        </button>
                        {dirty && <button onClick={() => setWeights(savedWeights)} className="btn-secondary text-xs">Discard</button>}
                      </>
                    )}
                  </div>
                  <p className="flex items-start gap-1.5 text-[11px] mt-3" style={{ color: '#adadad' }}>
                    <Info size={12} className="mt-0.5 shrink-0" />New weights apply to events scored after saving. Stored scores keep the weights they were computed with.
                  </p>
                </>
              )}
            </Card>
          </div>

          {/* Connectors summary */}
          <Card icon={Plug} iconColor="#54b054" title="Connectors" bodyClass="px-3 py-3">
            {connectors.length === 0 ? <Empty>No connector data.</Empty> : connectors.map(c => {
              const on = c.status !== 'disconnected'
              return (
                <div key={c.connector_id} className="flex items-center justify-between px-2 py-2">
                  <span className="text-xs font-semibold" style={{ color: '#ffffff' }}>{CONNECTOR_NAMES[c.connector_id] || c.connector_id}</span>
                  <span className="text-[11px] font-semibold" style={{ color: c.status === 'connected' ? '#54b054' : on ? '#e8a200' : '#adadad' }}>
                    {c.status === 'connected' ? 'Receiving' : on ? 'Waiting for events' : 'Off'}
                  </span>
                </div>
              )
            })}
            <button onClick={() => navigate('/connectors')} className="w-full mt-1 flex items-center justify-center gap-1 text-xs font-semibold py-2 rounded-md hover:bg-bg-800" style={{ color: '#ffffff' }}>
              Manage connectors <ChevronRight size={12} />
            </button>
          </Card>
        </div>

        {isAdmin && (
          <Card icon={Brain} iconColor="#adadad" title="Model Retraining"
            right={<>
              {retrain?.is_running && <span className="flex items-center gap-1 text-xs font-semibold" style={{ color: '#479ef5' }}><RefreshCw size={12} className="animate-spin" /> Running</span>}
              <button onClick={startRetrain} disabled={busy === 'retrain' || retrain?.is_running} className="btn-primary gap-1.5 text-xs py-1.5">
                <Brain size={12} />{retrain?.is_running ? 'In progress' : 'Retrain now'}
              </button>
              <button onClick={rollback} disabled={busy === 'rollback' || retrain?.is_running} className="btn-secondary gap-1.5 text-xs py-1.5">
                <RotateCcw size={12} />{busy === 'rollback' ? 'Restoring…' : 'Roll back'}
              </button>
            </>}>
            <p className="text-xs mb-4" style={{ color: '#adadad' }}>Runs automatically every Sunday 02:00 UTC on CERT data plus recorded events. A new model is promoted only if it beats the current one.</p>
            {latest ? (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-2">
                {[
                  ['XGBoost before', fmt(latest.xgb_auroc_before, 4)], ['XGBoost after', fmt(latest.xgb_auroc_after, 4)],
                  ['LSTM before', fmt(latest.lstm_auroc_before, 4)], ['LSTM after', fmt(latest.lstm_auroc_after, 4)],
                  ['Result', latest.promoted ? 'Promoted' : latest.status], ['Training rows', (latest.total_rows || 0).toLocaleString()],
                  ['Duration', latest.duration_seconds ? `${latest.duration_seconds}s` : 'n/a'], ['Triggered by', latest.triggered_by || 'n/a'],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-md px-3 py-2" style={{ background: '#1b1b1b', border: '1px solid #1f1f1f' }}>
                    <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#adadad' }}>{k}</p>
                    <p className="text-xs font-mono font-bold truncate" style={{ color: k === 'Result' ? (latest.promoted ? '#54b054' : latest.status === 'rejected' ? '#f1707b' : '#ffffff') : '#ffffff' }}>{v}</p>
                  </div>
                ))}
              </div>
            ) : <Empty>No retraining runs yet.</Empty>}

            {chartData.length > 0 && (
              <div className="mt-5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#adadad' }}><TrendingUp size={12} /> AUROC after each run</p>
                <ResponsiveContainer width="100%" height={200} minWidth={0}>
                  <LineChart data={chartData} margin={{ top: 5, right: 16, left: -8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f1f1f" />
                    <XAxis dataKey="run" tick={{ fontSize: 10, fill: '#adadad' }} />
                    <YAxis domain={[0.5, 1]} tick={{ fontSize: 10, fill: '#adadad' }} tickFormatter={v => v.toFixed(2)} />
                    <Tooltip contentStyle={{ background: '#1f1f1f', border: '1px solid #3d3d3d', borderRadius: 6, fontSize: 11 }}
                      labelFormatter={(l, p) => p?.[0]?.payload?.date || l} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <ReferenceLine y={0.8} stroke="#54b054" strokeDasharray="4 4" label={{ value: 'target 0.80', fill: '#54b054', fontSize: 10, position: 'insideTopRight' }} />
                    <Line type="monotone" dataKey="XGBoost" stroke="#479ef5" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                    <Line type="monotone" dataKey="LSTM" stroke="#479ef5" strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}

            {history.length > 0 && (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[560px] text-xs">
                  <thead>
                    <tr style={{ borderBottom: '1px solid #1f1f1f', color: '#adadad' }}>
                      {['#', 'Triggered by', 'Result', 'XGB AUROC', 'LSTM AUROC', 'Rows', 'Date'].map(h => <th key={h} className="text-left py-2 pr-3 text-[10px] font-bold uppercase tracking-wider">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {history.map(r => (
                      <tr key={r.id} style={{ borderBottom: '1px solid #1b1b1b' }}>
                        <td className="py-2 pr-3 font-mono" style={{ color: '#adadad' }}>{r.id}</td>
                        <td className="py-2 pr-3 truncate max-w-[140px]" style={{ color: '#adadad' }}>{r.triggered_by}</td>
                        <td className="py-2 pr-3 font-semibold" style={{ color: r.promoted ? '#54b054' : r.status === 'rejected' ? '#f1707b' : '#adadad' }}>{r.promoted ? 'Promoted' : r.status}</td>
                        <td className="py-2 pr-3 font-mono">{fmt(r.xgb_auroc_before)} → {fmt(r.xgb_auroc_after)}</td>
                        <td className="py-2 pr-3 font-mono">{fmt(r.lstm_auroc_before)} → {fmt(r.lstm_auroc_after)}</td>
                        <td className="py-2 pr-3 font-mono" style={{ color: '#adadad' }}>{(r.total_rows || 0).toLocaleString()}</td>
                        <td className="py-2" style={{ color: '#adadad' }}>{formatDate(r.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}

        <Card icon={ShieldCheck} iconColor="#adadad" title="Endpoint Agent"
          right={<span className="text-[11px]" style={{ color: '#adadad' }}>{activeTokens} active token{activeTokens !== 1 ? 's' : ''}</span>}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-md p-4 space-y-3" style={{ background: '#1b1b1b', border: '1px solid #1f1f1f' }}>
              <p className="text-xs" style={{ color: '#adadad' }}>
                Download the Windows endpoint agent. Each download creates a new token tied to your account and bundles it
                in <code className="font-mono">agent-config.json</code>, so the agent's data is attributed to you and can be revoked here.
              </p>
              <button onClick={downloadAgent} disabled={busy === 'agent'} className="btn-primary w-full justify-center gap-1.5 text-xs">
                <Download size={13} />{busy === 'agent' ? 'Preparing…' : 'Download agent'}
              </button>
            </div>
            <div className="space-y-1.5">
              {tokens.length === 0 ? <Empty>No tokens yet. Downloading the agent creates one.</Empty> : tokens.map(t => {
                const c = t.status === 'active' ? { color: '#54b054', bg: 'rgba(84,176,84,0.12)' } : t.status === 'revoked' ? { color: '#adadad', bg: '#1f1f1f' } : { color: '#faa06b', bg: 'rgba(250,160,107,0.12)' }
                return (
                  <div key={t.id} className="flex items-center gap-2 rounded-md px-3 py-2" style={{ background: '#1b1b1b' }}>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase" style={{ color: c.color, background: c.bg }}>{t.status}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs truncate" style={{ color: '#adadad' }}>{t.label || t.user_id}</p>
                      <p className="text-[10px]" style={{ color: '#adadad' }}>Issued {formatDate(t.issued_at)} · expires {formatDate(t.expires_at)}</p>
                    </div>
                    {t.status === 'active' && (
                      <button onClick={() => revoke(t)} disabled={busy === `revoke-${t.id}`} title="Revoke" className="p-1.5 rounded hover:bg-[rgba(241,112,123,0.12)]">
                        <Trash2 size={13} style={{ color: '#f1707b' }} />
                      </button>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </Card>
      </div>
    </AppLayout>
  )
}

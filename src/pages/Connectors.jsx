import { useState, useEffect, useCallback, useRef } from 'react'
import {
  Wifi, WifiOff, Upload, CheckCircle, ChevronDown, ChevronUp, Plug, Link2, Copy,
  ExternalLink, Shield, Unplug, Activity, Key, Server,
} from 'lucide-react'
import AppLayout from '../components/layout/AppLayout'
import { Card, StatTile, Banner } from '../components/ui/Surface'
import { CARD_SHADOW, apiError } from '../utils/ui'
import api from '../api/client'
import { formatDate } from '../utils/format'

// How each service proves a webhook came from it. The secret saved here is what BTI checks.
const CONNECTORS = [
  {
    id: 'gitlab', label: 'GitLab', description: 'Pushes, merge requests and tag pushes',
    color: '#e24329', bg: 'rgba(226,67,41,0.12)',
    docsUrl: 'https://docs.gitlab.com/ee/user/project/integrations/webhooks.html',
    secretHint: 'Sent by GitLab in the X-Gitlab-Token header.',
    steps: (url, secret) => [
      ['Open your GitLab project', 'Settings → Webhooks'],
      ['URL', url, true],
      ['Secret token', secret, true],
      ['Trigger events', 'Push events, Merge request events, Tag push events'],
      ['Click "Add webhook"'],
    ],
  },
  {
    id: 'slack', label: 'Slack', description: 'Messages, file shares and channel joins',
    color: '#b19af6', bg: 'rgba(128,96,213,0.14)',
    docsUrl: 'https://api.slack.com/apis/events-api',
    secretHint: 'Paste your Slack app\'s Signing Secret here. BTI checks every request\'s signature with it.',
    requireSecret: true,
    steps: (url) => [
      ['Create an app at api.slack.com/apps', 'From scratch, e.g. "BTI Monitor"'],
      ['Basic Information → App Credentials', 'Copy the Signing Secret into the secret field above before saving'],
      ['Event Subscriptions → Request URL', url, true],
      ['Subscribe to bot events', 'message.channels, file_shared, member_joined_channel'],
      ['Install the app to your workspace'],
    ],
  },
  {
    id: 'jira', label: 'Jira', description: 'Issue and comment activity',
    color: '#479ef5', bg: 'rgba(71,158,245,0.12)',
    docsUrl: 'https://developer.atlassian.com/server/jira/platform/webhooks/',
    secretHint: 'Jira cannot send custom headers, so the secret is part of the URL.',
    urlWithSecret: true,
    steps: (url) => [
      ['Jira → Settings → System → WebHooks', 'Create a WebHook'],
      ['URL (includes the secret)', url, true],
      ['Events', 'Issue: created, updated, deleted · Comment: created'],
      ['Click "Create"'],
    ],
  },
  {
    id: 'gdrive', label: 'Google Drive', description: 'Downloads, uploads and shares',
    color: '#54b054', bg: 'rgba(84,176,84,0.12)',
    docsUrl: 'https://developers.google.com/drive/api/guides/push',
    secretHint: 'Used as the channel token for push notifications and the X-Webhook-Secret header for the poller.',
    steps: (url, secret) => [
      ['Google Cloud Console', 'Enable the Drive API for your project'],
      ['Create a push channel with files.watch()', 'address:'],
      ['Address', url, true],
      ['token', secret, true],
      ['Activity poller', 'Send X-Webhook-Secret with the same secret to /connectors/gdrive/activity'],
    ],
  },
  {
    id: 'vpn', label: 'VPN / remote access', description: 'Connect and disconnect sessions',
    color: '#ffffff', bg: '#1f1f1f',
    docsUrl: null,
    secretHint: 'Sent by your VPN provider in the X-Webhook-Secret header.',
    steps: (url, secret) => [
      ['In your VPN dashboard, add a webhook', 'Tailscale, Cloudflare Zero Trust, Perimeter81, NordLayer or a custom script'],
      ['URL (add ?provider=tailscale etc., or leave it for auto-detect)', url, true],
      ['Header', `X-Webhook-Secret: ${secret}`, true],
      ['Events', 'Session start and session end'],
    ],
  },
]

const STATUS = {
  connected:    { label: 'Receiving events', color: '#54b054', bg: 'rgba(84,176,84,0.12)', border: 'rgba(84,176,84,0.28)' },
  configured:   { label: 'Waiting for first event', color: '#ffc83d', bg: 'rgba(255,200,61,0.12)', border: 'rgba(255,200,61,0.30)' },
  disconnected: { label: 'Not connected', color: '#adadad', bg: '#1b1b1b', border: '#3d3d3d' },
}

function CopyField({ value, mono = true }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="flex items-center gap-2 rounded px-2.5 py-1.5" style={{ background: '#1f1f1f', border: '1px solid #3d3d3d' }}>
      <code className={`flex-1 text-[11px] break-all ${mono ? 'font-mono' : ''}`} style={{ color: '#adadad' }}>{value}</code>
      <button onClick={() => navigator.clipboard.writeText(value).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })}
        title="Copy" style={{ color: copied ? '#54b054' : '#adadad' }}>
        {copied ? <CheckCircle size={13} /> : <Copy size={13} />}
      </button>
    </div>
  )
}

function Steps({ connector, url, secret }) {
  return (
    <div className="space-y-2">
      {connector.steps(url, secret).map(([text, detail, copy], i) => (
        <div key={i} className="flex gap-3 items-start rounded-md px-3 py-2.5" style={{ background: '#1f1f1f', border: '1px solid #1f1f1f' }}>
          <span className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-extrabold text-white shrink-0" style={{ background: connector.color }}>{i + 1}</span>
          <div className="flex-1 min-w-0 space-y-1">
            <p className="text-xs font-semibold" style={{ color: '#ffffff' }}>{text}</p>
            {detail && (copy ? <CopyField value={detail} /> : <p className="text-[11px]" style={{ color: '#adadad' }}>{detail}</p>)}
          </div>
        </div>
      ))}
    </div>
  )
}

function ConnectorRow({ connector, config, onChanged, onError }) {
  const [open, setOpen]       = useState(false)
  const [secret, setSecret]   = useState('')
  const [busy, setBusy]       = useState(false)
  const status = config?.status || 'disconnected'
  const active = status !== 'disconnected'
  const s = STATUS[status] || STATUS.disconnected
  const savedSecret = config?.webhook_secret || ''
  const baseUrl = config?.webhook_url || ''
  const url = connector.urlWithSecret && savedSecret ? `${baseUrl}?secret=${encodeURIComponent(savedSecret)}` : baseUrl

  const connect = () => {
    if (connector.requireSecret && !secret.trim()) { onError(`Paste the ${connector.label} signing secret first.`); return }
    setBusy(true)
    api.post(`/connectors/${connector.id}/connect`, { webhook_secret: secret.trim() })
      .then(() => { setSecret(''); onChanged() })
      .catch(e => onError(apiError(e, `Could not enable ${connector.label}.`)))
      .finally(() => setBusy(false))
  }

  const disconnect = () => {
    if (!window.confirm(`Disconnect ${connector.label}? Its secret is deleted and incoming webhooks will be rejected.`)) return
    setBusy(true)
    api.delete(`/connectors/${connector.id}`)
      .then(onChanged)
      .catch(e => onError(apiError(e, `Could not disconnect ${connector.label}.`)))
      .finally(() => setBusy(false))
  }

  return (
    <div className="bg-bg-900 rounded-md overflow-hidden" style={{ boxShadow: CARD_SHADOW }}>
      <button onClick={() => setOpen(o => !o)} className="w-full flex items-center gap-3 px-5 py-4 text-left">
        <span className="w-10 h-10 rounded-md flex items-center justify-center shrink-0" style={{ background: connector.bg }}>
          {active ? <Wifi size={16} style={{ color: connector.color }} /> : <WifiOff size={16} style={{ color: '#adadad' }} />}
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold" style={{ color: '#ffffff' }}>{connector.label}</p>
          <p className="text-[11px]" style={{ color: '#adadad' }}>{connector.description}</p>
        </div>
        {active && config?.events_today > 0 && (
          <span className="hidden sm:flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: connector.bg, color: connector.color }}>
            <Activity size={10} />{config.events_today} today
          </span>
        )}
        <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ color: s.color, background: s.bg, border: `1px solid ${s.border}` }}>{s.label}</span>
        {open ? <ChevronUp size={14} style={{ color: '#adadad' }} /> : <ChevronDown size={14} style={{ color: '#adadad' }} />}
      </button>

      {open && (
        <div className="px-5 py-4 space-y-4" style={{ background: '#1b1b1b', borderTop: '1px solid #1f1f1f' }}>
          {active ? (
            <>
              <div className="grid grid-cols-3 gap-2">
                {[['Last event', config.last_event_at ? formatDate(config.last_event_at) : 'None yet'],
                  ['Events today', config.events_today ?? 0],
                  ['Enabled', config.connected_at ? formatDate(config.connected_at) : '—']].map(([k, v]) => (
                  <div key={k} className="rounded-md px-3 py-2" style={{ background: '#1f1f1f', border: '1px solid #1f1f1f' }}>
                    <p className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#adadad' }}>{k}</p>
                    <p className="text-xs font-semibold" style={{ color: '#ffffff' }}>{v}</p>
                  </div>
                ))}
              </div>
              <div>
                <p className="label flex items-center gap-1"><Key size={11} /> Webhook secret</p>
                <CopyField value={savedSecret} />
                <p className="text-[10px] mt-1" style={{ color: '#adadad' }}>{connector.secretHint}</p>
              </div>
              <Steps connector={connector} url={url} secret={savedSecret} />
              <div className="flex items-center gap-3">
                <button onClick={disconnect} disabled={busy} className="flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold border"
                  style={{ background: 'rgba(241,112,123,0.12)', color: '#f1707b', borderColor: 'rgba(241,112,123,0.28)' }}>
                  <Unplug size={12} />{busy ? 'Disconnecting…' : 'Disconnect'}
                </button>
                {connector.docsUrl && <a href={connector.docsUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: connector.color }}><ExternalLink size={11} /> Docs</a>}
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="label flex items-center gap-1"><Key size={11} /> {connector.requireSecret ? 'Signing secret (required)' : 'Webhook secret'}</p>
                <input className="input text-xs" value={secret} onChange={e => setSecret(e.target.value)}
                  placeholder={connector.requireSecret ? 'Paste the signing secret' : 'Leave blank to generate a strong secret'} />
                <p className="text-[10px] mt-1" style={{ color: '#adadad' }}>{connector.secretHint} Webhooks are rejected until this connector is enabled.</p>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={connect} disabled={busy} className="btn-primary gap-1.5 text-xs"><Shield size={12} />{busy ? 'Enabling…' : 'Enable connector'}</button>
                {connector.docsUrl && <a href={connector.docsUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: connector.color }}><ExternalLink size={11} /> Docs</a>}
              </div>
              <p className="text-[11px]" style={{ color: '#adadad' }}>Setup steps with your URL and secret appear here once the connector is enabled.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function UploadCard({ onUploaded, onError }) {
  const fileRef = useRef(null)
  const [dragging, setDragging]   = useState(false)
  const [uploading, setUploading] = useState(false)
  const [result, setResult]       = useState('')
  const [source, setSource]       = useState('')

  const upload = async (file) => {
    if (!file) return
    if (!/\.(csv|json)$/i.test(file.name)) { onError('Only .csv or .json files are accepted.'); return }
    setUploading(true)
    setResult('')
    try {
      const form = new FormData()
      form.append('file', file)
      if (source) form.append('source', source)
      const res = await api.post('/ingestion/upload', form)
      setResult(`Imported ${res.data.accepted} events from ${file.name} (${res.data.skipped} rows skipped).`)
      onUploaded()
    } catch (e) {
      onError(apiError(e, 'Upload failed.'))
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <Card icon={Upload} iconColor="#54b054" title="Bulk Log Upload">
      <div className="flex items-center gap-2 mb-3">
        <label className="text-[11px] font-semibold" style={{ color: '#adadad' }}>Source</label>
        <select className="input text-xs py-1.5 w-44" value={source} onChange={e => setSource(e.target.value)}>
          <option value="">Auto-detect</option>
          {['vpn', 'gitlab', 'gdrive', 'jira', 'slack', 'cert'].map(s => <option key={s} value={s}>{s.toUpperCase()}</option>)}
        </select>
      </div>
      <div
        onDragOver={e => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); upload(e.dataTransfer.files[0]) }}
        onClick={() => fileRef.current?.click()}
        className="rounded-md py-8 text-center cursor-pointer transition-colors"
        style={{ border: `2px dashed ${dragging ? '#479ef5' : '#525252'}`, background: dragging ? '#292929' : '#1b1b1b' }}>
        <Upload size={22} className="mx-auto mb-2" style={{ color: dragging ? '#479ef5' : '#adadad' }} />
        <p className="text-xs font-semibold" style={{ color: '#adadad' }}>{uploading ? 'Uploading…' : 'Drop a CSV or JSON file here, or click to choose one'}</p>
        <p className="text-[11px] mt-1" style={{ color: '#adadad' }}>CERT v4.2 format or generic exports with user, activity and date columns</p>
        <input ref={fileRef} type="file" accept=".csv,.json" className="hidden" onChange={e => upload(e.target.files[0])} />
      </div>
      {result && <div className="mt-3"><Banner kind="success" onClose={() => setResult('')}>{result}</Banner></div>}
    </Card>
  )
}

export default function Connectors() {
  const [configs, setConfigs] = useState([])
  const [status, setStatus]   = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState('')

  const load = useCallback(() => {
    Promise.all([api.get('/connectors/config'), api.get('/ingestion/status')])
      .then(([c, s]) => { setConfigs(c.data || []); setStatus(s.data); setError('') })
      .catch(e => setError(apiError(e, 'Could not load connector status.')))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  const refresh = () => { setLoading(true); load() }
  const configFor = (id) => configs.find(c => c.connector_id === id)
  const enabled = configs.filter(c => c.status !== 'disconnected').length
  const pipe = status?.pipeline
  const pipeTile = pipe === 'running'
    ? { value: 'On', sub: `${status.consumers} worker${status.consumers !== 1 ? 's' : ''} · ${status.queue_depth} queued`, color: '#54b054' }
    : pipe === 'stopped'
      ? { value: 'Off', sub: `No worker attached · ${status.queue_depth} queued`, color: '#f1707b' }
      : { value: '?', sub: 'Message queue unreachable', color: '#ffc83d' }

  return (
    <AppLayout title="Data Connectors" subtitle="Webhooks and imports that feed the ML pipeline" onRefresh={refresh} loading={loading}>
      <div className="space-y-4">
        {error && <Banner onClose={() => setError('')}>{error}</Banner>}
        {status && pipe !== 'running' && (
          <Banner kind="warning">
            The ML pipeline is not consuming events. Events are stored but will not be risk-scored until the worker
            (bti_worker) is running again.
          </Banner>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <StatTile label="Connectors enabled" value={`${enabled}/${CONNECTORS.length}`} loading={loading} />
          <StatTile label="Events today" value={status?.events_processed_today ?? '—'} loading={loading} color="#479ef5" />
          <StatTile label="Events stored" value={status?.total_events ?? '—'} loading={loading} />
          <StatTile label="ML pipeline" value={pipeTile.value} sub={pipeTile.sub} color={pipeTile.color} loading={loading} />
        </div>

        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: '#adadad' }}>
          <Plug size={12} /> Live connectors
          <span className="normal-case font-medium tracking-normal">· every webhook must present the secret saved here</span>
        </div>
        <div className="space-y-2">
          {CONNECTORS.map(c => <ConnectorRow key={c.id} connector={c} config={configFor(c.id)} onChanged={load} onError={setError} />)}
        </div>

        <UploadCard onUploaded={load} onError={setError} />

        <p className="flex items-center gap-1.5 text-[11px]" style={{ color: '#adadad' }}>
          <Server size={12} /><Link2 size={12} />
          Webhook URLs come from BTI_PUBLIC_URL (or a running ngrok tunnel). External services cannot reach a localhost URL.
        </p>
      </div>
    </AppLayout>
  )
}

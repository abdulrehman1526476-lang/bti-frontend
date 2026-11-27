import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Shield, Activity, Target,
  Layers, Lock, ArrowRight,
  AlertTriangle, Database, GitBranch,
} from 'lucide-react'

const DISPLAY = "'Segoe UI Variable Display','Segoe UI',system-ui,sans-serif"
const BODY = "'Segoe UI Variable Text','Segoe UI',system-ui,sans-serif"
const MONO = "'JetBrains Mono',monospace"

const INK = '#0e1726'
const INK_SOFT = '#414f63'
const INK_FAINT = '#606b7a'
const LINK = '#0067b8'

/* ── Console preview data (stays dark — it's a product shot) ─── */
const PREVIEW_ROWS = [
  { user: 's.mitchell', dept: 'Finance',     score: 92, band: 'CRITICAL', color: '#f1707b' },
  { user: 'j.okafor',   dept: 'Engineering', score: 78, band: 'HIGH',     color: '#faa06b' },
  { user: 'l.tran',     dept: 'Sales',       score: 61, band: 'MEDIUM',   color: '#ffc83d' },
  { user: 'd.kim',      dept: 'Operations',  score: 34, band: 'LOW',      color: '#54b054' },
]

/* ── Feature card data ───────────────────────────────────────── */
const FEATURES = [
  {
    icon: Activity,
    title: 'Three-Layer ML Detection',
    body:  'XGBoost, LSTM Autoencoder and Isolation Forest fused into a single anomaly score.',
  },
  {
    icon: Target,
    title: 'MITRE ATT&CK Mapping',
    body:  'Every alert maps to enterprise techniques — credential access, lateral movement, exfiltration.',
  },
  {
    icon: Layers,
    title: 'Composite Risk Engine',
    body:  'Four weighted signals scaled into LOW, MEDIUM, HIGH and CRITICAL bands.',
  },
  {
    icon: AlertTriangle,
    title: 'SOC Incident Management',
    body:  'CRITICAL events auto-open incident cases with a full audit trail.',
  },
  {
    icon: Database,
    title: 'Behavioral Baselines',
    body:  '14-day rolling baselines per user; deviation feeds the risk equation.',
  },
  {
    icon: Lock,
    title: 'Crown Jewel Asset Registry',
    body:  'Four-tier asset classification amplifies risk around crown-jewel systems.',
  },
]

/* ── Risk band data ──────────────────────────────────────────── */
const RISK_BANDS = [
  {
    band: 'Critical', title: 'Immediate Action',
    body: 'Auto-suspension after 30 minutes. Incident case opened with full SHAP trail.',
    range: 'above 0.85', lo: 0.85, hi: 1,
    color: '#a4262c',
  },
  {
    band: 'High', title: 'Analyst Review',
    body: 'Email and Slack dispatch. Acknowledgement required within SLA.',
    range: '0.65 – 0.85', lo: 0.65, hi: 0.85,
    color: '#b04308',
  },
  {
    band: 'Medium', title: 'Watch and Monitor',
    body: 'Flagged in the dashboard heatmap. No external alert dispatched.',
    range: '0.40 – 0.65', lo: 0.4, hi: 0.65,
    color: '#8a5f08',
  },
  {
    band: 'Low', title: 'Normal Behavior',
    body: 'Within expected parameters. Recorded in the audit trail.',
    range: 'below 0.40', lo: 0, hi: 0.4,
    color: '#107c10',
  },
]

/* ── Pipeline step data ──────────────────────────────────────── */
const PIPELINE_MODELS = [
  { name: 'XGBoost',          sub: 'Supervised classifier',  score: 'AUROC 0.80' },
  { name: 'LSTM Autoencoder', sub: '10-day temporal window', score: 'AUROC 0.63' },
  { name: 'Isolation Forest', sub: 'Unsupervised baseline',  score: 'AUROC 0.61' },
]
const PIPELINE_SIGNALS = [
  { key: 'A', label: 'ML anomaly',    weight: '0.40' },
  { key: 'B', label: 'Baseline',      weight: '0.35' },
  { key: 'C', label: 'Context',       weight: '0.15' },
  { key: 'D', label: 'Asset tier',    weight: '0.10' },
]

const CARD_SHADOW = '0 0 2px rgba(0,0,0,0.12), 0 8px 16px -4px rgba(0,0,0,0.08)'

/* ── Scroll reveal (Microsoft slide-in-bottom + fade) ────────── */
function useReveal() {
  const ref = useRef(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const items = root.querySelectorAll('[data-reveal]')
    if (!('IntersectionObserver' in window)) {
      items.forEach(el => el.classList.add('bti-in'))
      return
    }
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('bti-in'); io.unobserve(e.target) }
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' })
    items.forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])
  return ref
}

export default function Landing() {
  const navigate  = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const revealRef = useReveal()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div ref={revealRef} style={{ fontFamily: BODY, background: '#ffffff', color: INK }}>

      {/* ── NAV — floating pill bar ─────────────────────────────── */}
      <nav style={{
        position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100,
        display: 'flex', justifyContent: 'center',
        padding: '14px clamp(16px,4vw,48px) 0',
        pointerEvents: 'none',
      }}>
        <div style={{
          pointerEvents: 'auto',
          display: 'flex', alignItems: 'center', gap: 28,
          background: 'rgba(255,255,255,0.92)', backdropFilter: 'blur(12px)',
          border: '1px solid #e6e8ee', borderRadius: 999,
          padding: '8px 8px 8px 20px',
          boxShadow: scrolled ? '0 8px 24px -8px rgba(14,23,38,0.16)' : '0 2px 12px -4px rgba(14,23,38,0.08)',
          transition: 'box-shadow .2s',
          maxWidth: '100%',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexShrink: 0 }}>
            <div style={{ width: 28, height: 28, borderRadius: 6, background: '#0f6cbd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={14} color="#fff" />
            </div>
            <span style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: INK }}>BTI Platform</span>
          </div>

          <div className="bti-nav-links" style={{ display: 'flex', gap: 22 }}>
            {[['#features','Features'],['#pipeline','ML Pipeline'],['#risk','Threat Levels']].map(([href,label]) => (
              <a key={href} href={href} style={{ fontSize: 13, fontWeight: 400, color: '#262626', textDecoration: 'none' }}
                onMouseEnter={e => { e.target.style.color = LINK; e.target.style.textDecoration = 'underline' }}
                onMouseLeave={e => { e.target.style.color = '#262626'; e.target.style.textDecoration = 'none' }}
              >{label}</a>
            ))}
          </div>

          <button
            onClick={() => navigate('/login')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 18px', borderRadius: 999, background: LINK, border: '1px solid transparent', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', flexShrink: 0, transition: 'background .15s' }}
            onMouseEnter={e => e.target.style.background = '#005a9e'}
            onMouseLeave={e => e.target.style.background = LINK}
          >
            Sign In
            <ArrowRight size={12} />
          </button>
        </div>
      </nav>

      {/* ── HERO ────────────────────────────────────────────────── */}
      <section style={{ background: '#ffffff', paddingTop: 'calc(120px + env(safe-area-inset-top,0px))', paddingBottom: 88 }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)', textAlign: 'center' }}>

          <div data-reveal style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, fontWeight: 600, letterSpacing: '.14em', textTransform: 'uppercase', color: INK_FAINT, marginBottom: 24 }}>
              <span style={{ width: 24, height: 1, background: '#c9d2df' }} />
              Insider Threat Detection
              <span style={{ width: 24, height: 1, background: '#c9d2df' }} />
            </div>

            <h1 style={{ fontFamily: DISPLAY, fontSize: 'clamp(40px,5.2vw,76px)', fontWeight: 700, lineHeight: 1.18, letterSpacing: '-.02em', color: INK, maxWidth: 1150, margin: '0 auto 28px' }}>
              Catch threats<br />
              <span style={{ color: INK_SOFT, fontWeight: 600 }}>before they become </span>
              <span style={{ background: '#ffc83d', color: INK, fontWeight: 700, padding: '2px 16px', borderRadius: 10, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}>incidents.</span>
            </h1>

            <p style={{ fontSize: 18, lineHeight: 1.6, color: INK_SOFT, maxWidth: '58ch', margin: '0 auto 44px' }}>
              Three ML models fused into one composite risk score. MITRE ATT&amp;CK mapping, SHAP explanations, SOC-grade case management — fully self-hosted.
            </p>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={() => navigate('/login')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '15px 34px', borderRadius: 999, background: LINK, border: '1px solid transparent', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer', transition: 'background .15s' }}
                onMouseEnter={e => e.target.style.background = '#005a9e'}
                onMouseLeave={e => e.target.style.background = LINK}
              >
                <Shield size={16} />
                Sign In to Platform
              </button>
            </div>

            {/* Stat band */}
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', marginTop: 56 }}>
              {[['0.80','XGB AUROC'],['40+','MITRE TTPs'],['13','CERT Features'],['3','ML Models']].map(([v,l], i) => (
                <div key={l} style={{ padding: '4px clamp(22px,4vw,54px)', borderLeft: i > 0 ? '1px solid #e1e5eb' : 'none', textAlign: 'center' }}>
                  <div style={{ fontFamily: MONO, fontSize: 27, fontWeight: 500, color: INK, lineHeight: 1 }}>{v}</div>
                  <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: INK_FAINT, marginTop: 8 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Console preview — hero visual */}
          <div className="bti-console" data-reveal data-reveal-delay="120" style={{ width: '100%', maxWidth: 720, margin: '60px auto 0', background: '#1b1b1b', border: '1px solid #333', borderRadius: 16, boxShadow: '0 32px 64px -16px rgba(14,23,38,0.32), 0 0 2px rgba(0,0,0,0.12)', overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 16px', background: '#242424', borderBottom: '1px solid #333' }}>
              <Shield size={14} color="#4cc3f7" />
              <span style={{ fontSize: 13, fontWeight: 600, color: '#ffffff' }}>Top At-Risk Users</span>
              <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 10, color: '#adadad' }}>composite risk</span>
            </div>
            {PREVIEW_ROWS.map(r => (
              <div key={r.user} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', borderBottom: '1px solid #262626' }}>
                <div style={{ width: 30, height: 30, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: r.color, background: `${r.color}1c`, border: `1px solid ${r.color}40` }}>
                  {r.user[0].toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.user} <span style={{ fontWeight: 400, color: '#a0a0a0' }}>· {r.dept}</span>
                    </span>
                    <span style={{ fontFamily: MONO, fontSize: 12, fontWeight: 600, color: r.color }}>{r.score}</span>
                  </div>
                  <div style={{ height: 3, borderRadius: 2, background: '#2e2e2e', overflow: 'hidden' }}>
                    <div style={{ width: `${r.score}%`, height: '100%', background: r.color }} />
                  </div>
                </div>
                <span style={{ flexShrink: 0, fontFamily: MONO, fontSize: 10, fontWeight: 600, letterSpacing: '.04em', padding: '2px 7px', borderRadius: 5, color: r.color, background: `${r.color}14`, border: `1px solid ${r.color}38` }}>{r.band}</span>
              </div>
            ))}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 16px' }}>
              <span style={{ fontSize: 11, color: '#a0a0a0' }}>40% ML · 35% baseline · 15% context · 10% asset tier</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 10, fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase', color: '#6ccf6c', whiteSpace: 'nowrap' }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#6ccf6c' }} />
                Live feed
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── STATS STRIP ─────────────────────────────────────────── */}
      <section style={{ background: '#f3f4f8', padding: '52px 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }}>
          <div className="bti-stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
            {[
              ['0.80','AUROC','XGBoost Accuracy','Trained on CERT Insider Threat v4.2'],
              ['40+','TTPs','MITRE ATT&CK Coverage','Enterprise technique classification'],
              ['13','signals','Behavioral Features','Login, file, USB, email, browser'],
              ['4','bands','Risk Classification','LOW, MEDIUM, HIGH, CRITICAL'],
            ].map(([v,unit,label,sub], i) => (
              <div key={label} data-reveal data-reveal-delay={i * 70} style={{ background: '#ffffff', borderRadius: 16, padding: '28px 24px', boxShadow: CARD_SHADOW, border: '1px solid #e6e8ee' }}>
                <div style={{ fontFamily: MONO, fontSize: 34, fontWeight: 500, color: INK, lineHeight: 1 }}>
                  {v}<span style={{ fontSize: 22, color: INK_FAINT }}>&nbsp;{unit}</span>
                </div>
                <div style={{ fontSize: 12, fontWeight: 600, color: LINK, letterSpacing: '.04em', textTransform: 'uppercase', marginTop: 6 }}>{label}</div>
                <div style={{ fontSize: 12, color: INK_FAINT, marginTop: 2 }} dangerouslySetInnerHTML={{ __html: sub }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FEATURES ────────────────────────────────────────────── */}
      <section id="features" style={{ background: '#ffffff', padding: '80px 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }}>
          <SectionLabel>Platform Capabilities</SectionLabel>
          <h2 data-reveal style={{ fontFamily: DISPLAY, fontSize: 'clamp(26px,3.5vw,38px)', fontWeight: 600, letterSpacing: '-.01em', color: INK, textWrap: 'balance', marginBottom: 48 }}>
            Everything a SOC team needs.<br />
            <span style={{ color: INK_SOFT }}>Nothing it does not.</span>
          </h2>
          <div className="bti-features-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 20 }}>
            {FEATURES.map((f, i) => (
              <div key={f.title} data-reveal data-reveal-delay={(i % 3) * 70} className="bti-card" style={{ background: '#ffffff', border: '1px solid #e6e8ee', borderRadius: 16, padding: '28px 26px', boxShadow: CARD_SHADOW }}>
                <f.icon size={22} strokeWidth={1.75} color={LINK} style={{ marginBottom: 16 }} />
                <h3 style={{ fontFamily: DISPLAY, fontSize: 17, fontWeight: 600, color: INK, marginBottom: 8 }}>{f.title}</h3>
                <p style={{ fontSize: 14, lineHeight: 1.65, color: INK_SOFT }}>{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── ML PIPELINE ─────────────────────────────────────────── */}
      <section id="pipeline" style={{ background: '#f3f4f8', padding: '80px 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }}>
          <SectionLabel>Detection Architecture</SectionLabel>
          <h2 data-reveal style={{ fontFamily: DISPLAY, fontSize: 'clamp(26px,3.5vw,38px)', fontWeight: 600, letterSpacing: '-.01em', color: INK, textWrap: 'balance', marginBottom: 52 }}>
            Three models. <span style={{ color: INK_SOFT }}>One fused signal.</span>
          </h2>

          {/* Pipeline flow — horizontal scroll on small screens */}
          <div data-reveal style={{ background: '#ffffff', border: '1px solid #e6e8ee', borderRadius: 16, boxShadow: CARD_SHADOW, padding: '28px clamp(20px,3vw,36px)', overflowX: 'auto' }}>
            <div style={{ display: 'flex', minWidth: 940 }}>

              <PipeStage num="01" label="Ingestion">
                <PipeCard title="Endpoint Events" lines={['13 CERT features', 'hourly heartbeat']} />
              </PipeStage>
              <PipeConnector />

              <PipeStage num="02" label="Detection">
                <div style={pipeCardStyle}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: INK, marginBottom: 6 }}>Model Ensemble</div>
                  {PIPELINE_MODELS.map(m => (
                    <div key={m.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderTop: '1px solid #e9edf2' }}>
                      <div style={{ minWidth: 0, lineHeight: 1.25 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: INK }}>{m.name}</div>
                        <div style={{ fontSize: 10, fontFamily: MONO, color: INK_FAINT }}>{m.sub}</div>
                      </div>
                      <div style={{ fontSize: 11, fontFamily: MONO, fontWeight: 600, color: '#0c5da5', whiteSpace: 'nowrap' }}>{m.score}</div>
                    </div>
                  ))}
                </div>
              </PipeStage>
              <PipeConnector />

              <PipeStage num="03" label="Fusion">
                <PipeCard title="Signal A" lines={['0.9 × LSTM', '+ 0.1 × XGB']} />
              </PipeStage>
              <PipeConnector />

              <PipeStage num="04" label="Scoring">
                <div style={pipeCardStyle}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: INK, marginBottom: 6 }}>Risk Engine</div>
                  {PIPELINE_SIGNALS.map(s => (
                    <div key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '5px 0', borderTop: '1px solid #e9edf2' }}>
                      <span style={{ width: 18, height: 18, borderRadius: 4, border: '1px solid #dfe3ea', background: '#ffffff', fontFamily: MONO, fontSize: 10, fontWeight: 700, color: INK_SOFT, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{s.key}</span>
                      <span style={{ fontSize: 12, color: INK_SOFT, flex: 1 }}>{s.label}</span>
                      <span style={{ fontFamily: MONO, fontSize: 11, fontWeight: 600, color: '#0c5da5' }}>{s.weight}</span>
                    </div>
                  ))}
                </div>
              </PipeStage>
              <PipeConnector />

              <PipeStage num="05" label="Response">
                <PipeCard title="CRITICAL Alert" lines={['Email + Slack dispatch', 'Auto incident case']} alert />
              </PipeStage>
            </div>
          </div>

          {/* SHAP callout */}
          <div data-reveal style={{ marginTop: 28, padding: '16px 20px', background: '#ffffff', border: '1px solid #e6e8ee', borderRadius: 16, display: 'inline-flex', alignItems: 'center', gap: 12, boxShadow: CARD_SHADOW, maxWidth: 720 }}>
            <GitBranch size={17} color={LINK} style={{ flexShrink: 0 }} />
            <span style={{ fontSize: 13, color: INK_SOFT, lineHeight: 1.55 }}>
              Every prediction carries a <strong style={{ color: INK, fontWeight: 600 }}>SHAP explanation</strong> — analysts see exactly why a score fired.
            </span>
          </div>
        </div>
      </section>

      {/* ── RISK LEVELS ─────────────────────────────────────────── */}
      <section id="risk" style={{ background: '#ffffff', padding: '80px 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }}>
          <SectionLabel>Risk Classification</SectionLabel>
          <h2 data-reveal style={{ fontFamily: DISPLAY, fontSize: 'clamp(26px,3.5vw,38px)', fontWeight: 600, letterSpacing: '-.01em', color: INK, textWrap: 'balance', marginBottom: 44 }}>
            Four bands. <span style={{ color: INK_SOFT }}>Clear thresholds.</span>
          </h2>
          <div className="bti-risk-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16 }}>
            {RISK_BANDS.map((r, i) => (
              <div key={r.band} data-reveal data-reveal-delay={i * 70} className="bti-card" style={{ borderRadius: 16, padding: '24px 22px', background: '#ffffff', border: '1px solid #e6e8ee', boxShadow: CARD_SHADOW, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: r.color, flexShrink: 0 }} />
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: r.color }}>{r.band}</span>
                  <span style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 11, color: INK_FAINT }}>{r.range}</span>
                </div>
                <div style={{ position: 'relative', height: 4, borderRadius: 2, background: '#eef1f5', marginBottom: 18 }}>
                  <div style={{ position: 'absolute', left: `${r.lo * 100}%`, width: `${(r.hi - r.lo) * 100}%`, top: 0, bottom: 0, borderRadius: 2, background: r.color }} />
                </div>
                <h3 style={{ fontFamily: DISPLAY, fontSize: 17, fontWeight: 600, marginBottom: 6, color: INK }}>{r.title}</h3>
                <p style={{ fontSize: 13, lineHeight: 1.6, color: INK_SOFT }}>{r.body}</p>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 14, fontFamily: MONO, fontSize: 10, color: '#98a2b3' }}>
                  <span>0.00</span><span>1.00</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA — Microsoft navy band ───────────────────────────── */}
      <section style={{ background: '#17253d', padding: '80px 0', textAlign: 'center' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)' }}>
          <h2 data-reveal style={{ fontFamily: DISPLAY, fontSize: 'clamp(28px,4vw,44px)', fontWeight: 600, letterSpacing: '-.01em', color: '#fff', textWrap: 'balance', marginBottom: 16 }}>
            Stop threats <span style={{ color: 'rgba(255,255,255,0.66)' }}>before they become breaches.</span>
          </h2>
          <p data-reveal style={{ fontSize: 16, color: 'rgba(255,255,255,0.78)', maxWidth: '40ch', margin: '0 auto 36px', lineHeight: 1.6 }}>
            Runs entirely on your infrastructure. No cloud dependency, no data exposure.
          </p>
          <div data-reveal data-reveal-delay="100" style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/login')}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 26px', borderRadius: 8, background: '#fff', border: '1px solid transparent', color: '#0e1726', fontSize: 15, fontWeight: 600, cursor: 'pointer', transition: 'background .15s' }}
              onMouseEnter={e => e.target.style.background = '#e9ecf2'}
              onMouseLeave={e => e.target.style.background = '#fff'}
            >
              <Shield size={15} />
              Sign In to Platform
            </button>
            <a href="#features" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '12px 20px', borderRadius: 8, border: '1.6px solid rgba(255,255,255,0.4)', color: '#fff', fontSize: 15, fontWeight: 600, textDecoration: 'none', transition: 'border-color .15s' }}
              onMouseEnter={e => e.target.style.borderColor = '#fff'}
              onMouseLeave={e => e.target.style.borderColor = 'rgba(255,255,255,0.4)'}
            >
              View Features
            </a>
          </div>
        </div>
      </section>

      {/* ── FOOTER ──────────────────────────────────────────────── */}
      <footer style={{ background: '#f3f4f8', borderTop: '1px solid #e1e5eb', padding: '36px 0' }}>
        <div style={{ maxWidth: 1280, margin: '0 auto', padding: '0 clamp(16px,4vw,48px)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 28, height: 28, borderRadius: 4, background: '#0f6cbd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Shield size={13} color="#fff" />
            </div>
            <span style={{ fontFamily: DISPLAY, fontSize: 14, fontWeight: 600, color: INK }}>BTI Platform</span>
          </div>
          <div style={{ display: 'flex', gap: 20 }}>
            {[['#features','Features'],['#pipeline','ML Pipeline'],['#risk','Threat Levels']].map(([href,label]) => (
              <a key={href} href={href} style={{ fontSize: 13, color: '#262626', textDecoration: 'none' }}
                onMouseEnter={e => e.target.style.color = LINK}
                onMouseLeave={e => e.target.style.color = '#262626'}
              >{label}</a>
            ))}
          </div>
          <div style={{ fontSize: 12, color: INK_FAINT }}>Internal Use Only · CERT Insider Threat Dataset v4.2</div>
        </div>
      </footer>

      {/* ── Responsive + reveal overrides ───────────────────────── */}
      <style>{`
        [data-reveal] { opacity: 0; transform: translateY(24px); transition: opacity .6s cubic-bezier(.2,.6,.35,1), transform .6s cubic-bezier(.2,.6,.35,1); }
        [data-reveal].bti-in { opacity: 1; transform: none; }
        .bti-card { transition: box-shadow .2s ease; }
        .bti-card:hover { box-shadow: 0 0 2px rgba(0,0,0,0.12), 0 6px 16px -4px rgba(0,0,0,0.12); }
        @media (max-width: 900px) {
          .bti-stats-grid    { grid-template-columns: repeat(2,1fr) !important; }
          .bti-features-grid { grid-template-columns: repeat(2,1fr) !important; }
          .bti-risk-grid     { grid-template-columns: repeat(2,1fr) !important; }
        }
        @media (max-width: 640px) {
          .bti-stats-grid    { grid-template-columns: 1fr !important; }
          .bti-features-grid { grid-template-columns: 1fr !important; }
          .bti-risk-grid     { grid-template-columns: 1fr !important; }
          .bti-nav-links     { display: none !important; }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-reveal] { opacity: 1; transform: none; transition: none; }
        }
      `}</style>
    </div>
  )
}

/* ── Small helper components ─────────────────────────────────── */
function SectionLabel({ children }) {
  return (
    <div data-reveal style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: 12, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: LINK, marginBottom: 14 }}>
      <span style={{ display: 'block', width: 20, height: 2, background: LINK }} />
      {children}
    </div>
  )
}

const pipeCardStyle = {
  background: '#f7f8fa', border: '1px solid #e6e8ee', borderRadius: 8,
  padding: '14px 18px', width: '100%', height: '100%',
}

function PipeStage({ num, label, children }) {
  return (
    <div style={{ flex: '1 1 0', minWidth: 0, display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, height: 34 }}>
        <span style={{ fontFamily: MONO, fontSize: 10, color: '#b7c2d2' }}>{num}</span>
        <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: INK_FAINT }}>{label}</span>
      </div>
      <div style={{ flex: 1, display: 'flex' }}>
        <div style={{ width: '100%', display: 'flex' }}>{children}</div>
      </div>
    </div>
  )
}

function PipeConnector() {
  return (
    <div style={{ flex: '0 0 44px', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 34 }} />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <PipeArrow />
      </div>
    </div>
  )
}

function PipeCard({ title, lines, alert }) {
  return (
    <div style={{
      ...pipeCardStyle,
      ...(alert ? { background: 'rgba(209,52,56,.04)', border: '1px solid rgba(209,52,56,.25)' } : {}),
    }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: alert ? '#a4262c' : INK, marginBottom: 8 }}>{title}</div>
      <div style={{ fontSize: 11, fontFamily: MONO, color: alert ? '#a4262c' : INK_FAINT, lineHeight: 1.7 }}>
        {lines.map(l => <div key={l}>{l}</div>)}
      </div>
    </div>
  )
}

function PipeArrow() {
  return (
    <div style={{ flexShrink: 0, width: 32, height: 2, background: '#c9d2df', position: 'relative' }}>
      <span style={{ position: 'absolute', right: -1, top: '50%', transform: 'translateY(-50%)', borderWidth: 5, borderStyle: 'solid', borderColor: 'transparent transparent transparent #b7c2d2', display: 'block' }} />
    </div>
  )
}

import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Shield, Eye, EyeOff, AlertCircle, ChevronRight, ArrowLeft,
} from 'lucide-react'
import api from '../api/client'
import { setAuth } from '../utils/auth'
import { getApiError } from '../utils/format'

const DEMO_USERS = [
  ['admin@bti.local',    'Admin',    '#479ef5'],
  ['ithead@bti.local',   'IT Head',  '#adadad'],
  ['analyst@bti.local',  'Analyst',  '#54b054'],
  ['employee@bti.local', 'Employee', '#ffc83d'],
]

export default function Login() {
  const [form, setForm]       = useState({ username: '', password: '' })
  const [showPw, setShowPw]   = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')
  const navigate = useNavigate()

  const handleSubmit = async e => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('username', form.username)
      params.append('password', form.password)
      const { data } = await api.post('/auth/login', params)
      let fullName = ''
      try {
        const me = await api.get('/auth/me', { headers: { Authorization: `Bearer ${data.access_token}` } })
        fullName = me.data?.full_name || ''
      } catch (e) { void e }
      setAuth(data.access_token, {
        email:                  form.username,
        role:                   data.role,
        user_id:                data.user_id,
        full_name:              fullName,
        totp_enabled:           data.totp_enabled,
        security_questions_set: data.security_questions_set,
      })
      if (!data.security_questions_set) {
        navigate('/setup-security-questions')
      } else if (data.role === 'employee' && !data.totp_enabled) {
        navigate('/setup-totp')
      } else {
        navigate(data.role === 'employee' ? '/storage' : '/dashboard')
      }
    } catch (err) {
      const detail = getApiError(err, '')
      if (detail.startsWith('SECURITY_CHALLENGE:')) {
        navigate(`/security-challenge?email=${encodeURIComponent(form.username)}`)
        return
      }
      setError(detail || 'Invalid credentials. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="relative h-screen flex flex-col overflow-hidden"
      style={{ height: '100dvh', background: 'linear-gradient(145deg,#1b1b1b 0%,#292929 55%,#1b1b1b 100%)' }}
    >

      {/* ══════════════════════════════════════
          BRAND BAR — in flex flow, not absolute.
          Eliminates nested overflow-y-auto layout
          shift that caused the vertical movement.
      ══════════════════════════════════════ */}
      <div className="relative z-10 shrink-0 flex items-center gap-4 px-6 py-3">
        <Link
          to="/"
          aria-label="BTI Platform — back to home"
          className="flex items-center gap-3 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/40 rounded"
        >
          <div
            className="shrink-0 transition-opacity group-hover:opacity-80"
            style={{
              width: 36, height: 36, borderRadius: 6,
              background: 'linear-gradient(135deg,#292929,#1b1b1b)',
              border: '1px solid rgba(255,255,255,0.12)',
              boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Shield size={16} className="text-white" />
          </div>
          <div>
            <p style={{ fontFamily: "'Sora',system-ui,sans-serif", fontSize: 14, fontWeight: 700, color: '#fff', lineHeight: 1 }}>
              BTI Platform
            </p>
            <p style={{ fontSize: 10, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>
              Behavioral Threat Intelligence
            </p>
          </div>
        </Link>

        <Link
          to="/"
          className="hidden sm:inline-flex items-center gap-1.5 text-[13px] font-medium text-white/65 hover:text-white transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/30 rounded px-1 py-0.5"
        >
          <ArrowLeft size={12} className="transition-transform group-hover:-translate-x-0.5" />
          Back to Home
        </Link>
      </div>

      {/* ══════════════════════════════════════
          AUTH CARD AREA — flex-1 min-h-0 keeps
          this div bounded to the remaining
          viewport height. overflow-y-auto lets
          it scroll internally on short viewports
          without ever creating a document-level
          scrollbar (which would cause layout shift).
      ══════════════════════════════════════ */}
      {/*
        Content area: flex-col + items-center so the card wrapper is the only flex child.
        my-auto on the card wrapper centers it when space allows, anchors to top when overflowing.
        This prevents the CSS align-items:center split-overflow bug where the top of the card
        slides above the scroll origin and becomes unreachable.
      */}
      <div className="flex-1 min-h-0 overflow-y-auto relative z-10 flex flex-col items-center px-4 py-3">
        <div className="w-full max-w-[420px] my-auto">

          {/* Mobile back to home */}
          <Link
            to="/"
            className="sm:hidden inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-white transition-colors mb-4 group"
          >
            <ArrowLeft size={12} className="transition-transform group-hover:-translate-x-0.5" />
            Back to Home
          </Link>

          {/* Mobile brand — matches Landing nav branding */}
          <div className="sm:hidden text-center mb-6">
            <Link
              to="/"
              aria-label="BTI Platform — back to home"
              className="inline-flex items-center justify-center mb-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/40 rounded-md"
            >
              <div
                className="w-14 h-14 rounded-md flex items-center justify-center transition-opacity hover:opacity-85"
                style={{
                  background: 'linear-gradient(135deg,#292929,#1b1b1b)',
                  boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                }}
              >
                <Shield size={26} className="text-white" />
              </div>
            </Link>
            <h1
              className="text-2xl font-bold text-white"
              style={{ fontFamily: "'Sora',system-ui,sans-serif" }}
            >
              BTI Platform
            </h1>
            <p className="text-text-secondary text-sm mt-1">Behavioral Threat Intelligence</p>
          </div>

          {/* ── Form card — refined to match Landing design language ── */}
          <div
            className="rounded-md overflow-hidden bg-bg-900 animate-slide-in"
            style={{
              boxShadow: '0 24px 48px rgba(0,0,0,0.3), 0 8px 16px rgba(0,0,0,0.15)',
              border: '1px solid rgba(255,255,255,0.06)',
            }}
          >
            {/* Dark header — same gradient as Landing nav/btn-primary */}
            <div
              className="px-5 py-2.5 flex items-center gap-3"
              style={{
                background: 'linear-gradient(135deg,#1b1b1b,#262626)',
                borderBottom: '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <div
                style={{
                  width: 28, height: 28, borderRadius: 4,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  flexShrink: 0,
                }}
              >
                <Shield size={13} className="text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p style={{ fontFamily: "'Sora',system-ui,sans-serif", fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1 }}>Secure Authentication</p>
                <p style={{ fontSize: 10, color: 'rgba(148,163,184,0.9)', marginTop: 3 }}>BTI Platform · Internal Access</p>
              </div>
            </div>

            {/* Form body */}
            <div className="p-4" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
              <div className="mb-3">
                <h2
                  className="text-text-primary"
                  style={{ fontFamily: "'Sora',system-ui,sans-serif", fontSize: 20, fontWeight: 800, letterSpacing: '-.02em', lineHeight: 1.2 }}
                >
                  Welcome back
                </h2>
                <p className="login-hide-short" style={{ fontSize: 14, color: '#adadad', marginTop: 4, lineHeight: 1.5 }}>
                  Sign in to your account to continue
                </p>
              </div>

              {error && (
                <div
                  className="flex items-center gap-2 p-3 rounded text-[12px] mb-4"
                  style={{ background: 'rgba(241,112,123,0.12)', border: '1px solid rgba(241,112,123,0.28)', color: '#f1707b' }}
                >
                  <AlertCircle size={13} className="shrink-0" />
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-2.5">
                <div>
                  <label className="label">Email Address</label>
                  <input
                    className="input"
                    type="email"
                    placeholder="analyst@bti.local"
                    value={form.username}
                    onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                    required
                  />
                </div>

                <div>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="label" style={{ marginBottom: 0 }}>Password</span>
                    <button
                      type="button"
                      className="text-xs font-medium text-text-secondary hover:text-text-primary hover:underline transition-colors"
                      onClick={() => alert('Contact your administrator to reset your password.')}
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      className="input pr-10"
                      type={showPw ? 'text' : 'password'}
                      placeholder="••••••••"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-secondary transition-colors"
                    >
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                {/* Sign In button — matches Landing hero CTA style */}
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 rounded text-sm font-bold text-white transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border/50 focus-visible:ring-offset-1 focus-visible:ring-offset-[#1b1b1b] py-[9px] px-6"
                  style={{ background: '#0f6cbd' }}
                  onMouseEnter={e => { if (!loading) e.currentTarget.style.background = '#115ea3' }}
                  onMouseLeave={e => { if (!loading) e.currentTarget.style.background = '#0f6cbd' }}
                >
                  {loading ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-border/30 border-t-white rounded-full animate-spin" />
                      Authenticating...
                    </>
                  ) : (
                    <>
                      Sign In
                      <ChevronRight size={14} className="opacity-70" />
                    </>
                  )}
                </button>
              </form>

              {/* Demo access */}
              <div className="mt-3 pt-2.5 border-t border-border">
                <p
                  className="mb-1.5 login-hide-short"
                  style={{ fontSize: 10, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: '#adadad' }}
                >
                  Quick Demo Access
                </p>
                <div className="grid grid-cols-2 gap-1 login-grid-short">
                  {DEMO_USERS.map(([email, role, color]) => (
                    <button
                      key={email}
                      onClick={() => setForm({ username: email, password: 'password' })}
                      className="flex items-center gap-2 px-2.5 py-1.5 rounded transition-all text-left border border-border hover:border-border-strong hover:bg-bg-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-[#479ef5]/60"
                    >
                      <div
                        className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{ background: `${color}22`, color, border: `1px solid ${color}44` }}
                      >
                        {role[0]}
                      </div>
                      <span className="text-[11px] font-semibold text-text-primary truncate">{role}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </div>{/* end card wrapper */}
      </div>{/* end content area */}

    </div>
  )
}

"use client"

import { useState, Suspense, useEffect, useRef } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Zap, Lock, Mail, Eye, EyeOff, ArrowRight, Shield, Activity, BarChart3, Gauge } from "lucide-react"

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg, #0a0e1a 0%, #111827 40%, #0f172a 100%)" }}>
        <div className="login-spinner" />
      </div>
    }>
      <LoginForm />
    </Suspense>
  )
}

/* ── Floating particle ──────────────────────────────────────────── */
function Particle({ delay, x, size }: { delay: number; x: number; size: number }) {
  return (
    <div style={{
      position: "absolute",
      left: `${x}%`,
      bottom: "-10px",
      width: `${size}px`, height: `${size}px`,
      borderRadius: "50%",
      background: "rgba(59,130,246,0.25)",
      animation: `float-up ${8 + delay * 2}s ${delay}s infinite ease-in-out`,
      pointerEvents: "none",
    }} />
  )
}

/* ── Feature badge ──────────────────────────────────────────────── */
function FeatureBadge({ icon: Icon, label, delay }: { icon: any; label: string; delay: number }) {
  return (
    <div className="login-feature-badge" style={{ animationDelay: `${delay}s` }}>
      <div style={{
        width: "28px", height: "28px", borderRadius: "8px",
        background: "rgba(59,130,246,0.12)", border: "1px solid rgba(59,130,246,0.2)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={13} color="#60A5FA" />
      </div>
      <span style={{ fontSize: "0.72rem", color: "#94a3b8", fontWeight: 500 }}>{label}</span>
    </div>
  )
}

/* ── Main login form ────────────────────────────────────────────── */
function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get("redirect") ?? "/dashboard"
  const { login: authLogin } = useAuth()

  const [email, setEmail]       = useState("")
  const [password, setPassword] = useState("")
  const [showPwd, setShowPwd]   = useState(false)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState("")
  const [mounted, setMounted]   = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMounted(true)
    setTimeout(() => emailRef.current?.focus(), 600)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true)

    const res = await authLogin(email, password)
    if (res.success) {
      router.push(redirect)
      router.refresh()
    } else {
      setError(res.error ?? "Login failed")
      setLoading(false)
    }
  }

  const fillDemo = (em: string) => {
    setEmail(em)
    setPassword("Admin@123")
    setError("")
  }

  const particles = Array.from({ length: 12 }, (_, i) => ({
    delay: i * 0.7, x: Math.random() * 100, size: 3 + Math.random() * 5,
  }))

  return (
    <div className="login-root">
      {/* ── Animated background ── */}
      <div className="login-bg-grid" />
      <div className="login-bg-glow login-bg-glow-1" />
      <div className="login-bg-glow login-bg-glow-2" />
      <div className="login-bg-glow login-bg-glow-3" />

      {/* Floating particles */}
      {particles.map((p, i) => <Particle key={i} {...p} />)}

      {/* ── Content ── */}
      <div className={`login-content ${mounted ? "login-visible" : ""}`}>

        {/* Left: Branding */}
        <div className="login-branding">
          <div className="login-brand-inner">
            {/* Logo */}
            <div className="login-logo-wrap" style={{ animationDelay: "0.1s" }}>
              <div className="login-logo">
                <Zap size={32} color="#fff" strokeWidth={2.2} />
              </div>
              <div>
                <h1 className="login-title">Sycon Energy</h1>
                <p className="login-subtitle">Intelligence Platform</p>
              </div>
            </div>

            {/* Tagline */}
            <div className="login-tagline" style={{ animationDelay: "0.3s" }}>
              <h2 style={{
                fontSize: "clamp(1.5rem, 3vw, 2.25rem)",
                fontWeight: 700,
                lineHeight: 1.2,
                color: "#f1f5f9",
                letterSpacing: "-0.02em",
                fontFamily: "Sora, Inter, sans-serif",
              }}>
                Industrial Energy<br />
                <span style={{
                  background: "linear-gradient(135deg, #60A5FA 0%, #818CF8 50%, #A78BFA 100%)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}>Monitoring</span>
              </h2>
              <p style={{ fontSize: "0.85rem", color: "#64748b", marginTop: "0.75rem", lineHeight: 1.7 }}>
                Real-time meter analytics, AI-powered forecasting, and power quality insights for industrial facilities.
              </p>
            </div>

            {/* Feature badges */}
            <div className="login-features" style={{ animationDelay: "0.5s" }}>
              <FeatureBadge icon={Activity} label="Real-Time Monitoring" delay={0.6} />
              <FeatureBadge icon={BarChart3} label="AI Forecasting" delay={0.7} />
              <FeatureBadge icon={Gauge} label="Power Quality" delay={0.8} />
              <FeatureBadge icon={Shield} label="RBAC Security" delay={0.9} />
            </div>

            {/* Stats */}
            <div className="login-stats" style={{ animationDelay: "0.7s" }}>
              {[["14", "Meters"], ["1M+", "Readings"], ["99.9%", "Uptime"], ["<1s", "Latency"]].map(([v, l]) => (
                <div key={l} style={{ textAlign: "center" }}>
                  <div style={{ fontWeight: 700, fontSize: "1.1rem", color: "#60A5FA", fontFamily: "Sora, sans-serif" }}>{v}</div>
                  <div style={{ fontSize: "0.58rem", color: "#475569", textTransform: "uppercase", letterSpacing: "0.08em", marginTop: "2px" }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Form */}
        <div className="login-form-panel">
          <div className="login-card">
            <div className="login-card-header">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.25rem" }}>
                <Shield size={16} color="#3B82F6" />
                <span style={{ fontSize: "0.95rem", fontWeight: 600, color: "#e2e8f0" }}>Sign in</span>
              </div>
              <p style={{ fontSize: "0.75rem", color: "#64748b" }}>Access your energy dashboard</p>
            </div>

            {error && (
              <div className="login-error login-shake">
                <div className="login-error-dot" />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              {/* Email */}
              <div className="login-field">
                <label className="login-label">Email Address</label>
                <div className="login-input-wrap">
                  <Mail size={16} color="#475569" className="login-input-icon" />
                  <input
                    ref={emailRef}
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                    autoComplete="email"
                    className="login-input"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="login-field">
                <label className="login-label">Password</label>
                <div className="login-input-wrap">
                  <Lock size={16} color="#475569" className="login-input-icon" />
                  <input
                    type={showPwd ? "text" : "password"}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoComplete="current-password"
                    className="login-input login-input-pwd"
                  />
                  <button type="button" onClick={() => setShowPwd(!showPwd)} className="login-eye-btn">
                    {showPwd ? <EyeOff size={16} color="#475569" /> : <Eye size={16} color="#475569" />}
                  </button>
                </div>
              </div>

              {/* Submit */}
              <button type="submit" disabled={loading} className={`login-submit ${loading ? "login-submit-loading" : ""}`}>
                {loading ? (
                  <div className="login-spinner" />
                ) : (
                  <>
                    Sign In
                    <ArrowRight size={16} />
                  </>
                )}
              </button>
            </form>

            {/* Quick access */}
            <div className="login-quick">
              <p className="login-quick-title">Quick Access</p>
              <div className="login-quick-grid">
                {[
                  { label: "Super Admin", email: "admin@sycon.io", badge: "Admin" },
                  { label: "Org Admin",   email: "arjun.sharma@apex.in", badge: "Admin" },
                  { label: "Manager",     email: "priya.mehta@apex.in", badge: "Manager" },
                  { label: "Viewer",      email: "rohan.k@apex.in", badge: "Viewer" },
                ].map(u => (
                  <button key={u.email} type="button" onClick={() => fillDemo(u.email)} className="login-quick-btn">
                    <span className="login-quick-name">{u.label}</span>
                    <span className={`login-quick-badge login-badge-${u.badge.toLowerCase()}`}>{u.badge}</span>
                  </button>
                ))}
              </div>
              <p style={{ fontSize: "0.62rem", color: "#475569", marginTop: "0.5rem" }}>Password: Admin@123</p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="login-footer">
        © 2025 Sycon Energy Intelligence Platform · Powered by PostgreSQL
      </div>

      <style>{`
        /* ── Root ── */
        .login-root {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #060a14;
          font-family: Inter, system-ui, sans-serif;
          position: relative;
          overflow: hidden;
        }

        /* ── Background effects ── */
        .login-bg-grid {
          position: absolute; inset: 0; z-index: 0;
          background-image:
            linear-gradient(rgba(59,130,246,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(59,130,246,0.04) 1px, transparent 1px);
          background-size: 64px 64px;
          animation: grid-drift 20s linear infinite;
        }
        @keyframes grid-drift {
          0% { transform: translate(0, 0); }
          100% { transform: translate(64px, 64px); }
        }

        .login-bg-glow {
          position: absolute; border-radius: 50%; pointer-events: none;
          filter: blur(60px);
        }
        .login-bg-glow-1 {
          width: 500px; height: 500px; top: -120px; right: -60px;
          background: radial-gradient(circle, rgba(59,130,246,0.12) 0%, transparent 70%);
          animation: glow-pulse 6s ease-in-out infinite;
        }
        .login-bg-glow-2 {
          width: 350px; height: 350px; bottom: -80px; left: -40px;
          background: radial-gradient(circle, rgba(16,185,129,0.08) 0%, transparent 70%);
          animation: glow-pulse 8s ease-in-out infinite 2s;
        }
        .login-bg-glow-3 {
          width: 300px; height: 300px; top: 40%; left: 30%;
          background: radial-gradient(circle, rgba(139,92,246,0.06) 0%, transparent 70%);
          animation: glow-pulse 10s ease-in-out infinite 4s;
        }
        @keyframes glow-pulse {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.15); }
        }
        @keyframes float-up {
          0% { transform: translateY(0) scale(1); opacity: 0; }
          10% { opacity: 0.6; }
          90% { opacity: 0.1; }
          100% { transform: translateY(-100vh) scale(0.5); opacity: 0; }
        }

        /* ── Content ── */
        .login-content {
          position: relative; z-index: 10;
          display: grid;
          grid-template-columns: 1fr 440px;
          gap: 3rem;
          max-width: 960px; width: 100%;
          padding: 2rem;
          opacity: 0; transform: translateY(20px);
          transition: opacity 0.6s ease, transform 0.6s ease;
        }
        .login-visible {
          opacity: 1; transform: translateY(0);
        }
        @media (max-width: 800px) {
          .login-content {
            grid-template-columns: 1fr;
            max-width: 440px;
          }
          .login-branding { display: none; }
        }

        /* ── Branding ── */
        .login-branding {
          display: flex; align-items: center;
        }
        .login-brand-inner {
          display: flex; flex-direction: column; gap: 2rem;
        }
        .login-logo-wrap {
          display: flex; align-items: center; gap: 0.75rem;
          animation: slide-in 0.6s ease both;
        }
        .login-logo {
          width: 56px; height: 56px; border-radius: 16px;
          background: linear-gradient(135deg, #3B82F6 0%, #2563EB 50%, #7C3AED 100%);
          box-shadow: 0 8px 32px rgba(59,130,246,0.35), 0 0 0 1px rgba(59,130,246,0.2);
          display: flex; align-items: center; justify-content: center;
          animation: logo-glow 3s ease-in-out infinite;
        }
        @keyframes logo-glow {
          0%, 100% { box-shadow: 0 8px 32px rgba(59,130,246,0.3), 0 0 0 1px rgba(59,130,246,0.2); }
          50% { box-shadow: 0 8px 48px rgba(59,130,246,0.5), 0 0 0 1px rgba(59,130,246,0.35); }
        }
        .login-title {
          font-size: 1.35rem; font-weight: 700; color: #f1f5f9;
          letter-spacing: -0.02em; margin: 0;
          font-family: Sora, Inter, sans-serif;
        }
        .login-subtitle {
          font-size: 0.65rem; color: #475569;
          text-transform: uppercase; letter-spacing: 0.12em; margin: 0;
        }
        .login-tagline {
          animation: slide-in 0.6s ease both;
        }
        .login-features {
          display: flex; flex-wrap: wrap; gap: 0.5rem;
          animation: slide-in 0.6s ease both;
        }
        .login-feature-badge {
          display: inline-flex; align-items: center; gap: 0.5rem;
          padding: 0.4rem 0.75rem; border-radius: 10px;
          background: rgba(59,130,246,0.06); border: 1px solid rgba(59,130,246,0.12);
          animation: slide-in 0.6s ease both;
          transition: background 0.2s, border-color 0.2s;
        }
        .login-feature-badge:hover {
          background: rgba(59,130,246,0.1); border-color: rgba(59,130,246,0.25);
        }
        .login-stats {
          display: flex; gap: 2rem;
          padding-top: 1.5rem; border-top: 1px solid rgba(255,255,255,0.06);
          animation: slide-in 0.6s ease both;
        }
        @keyframes slide-in {
          from { opacity: 0; transform: translateY(16px); }
          to { opacity: 1; transform: translateY(0); }
        }

        /* ── Form panel ── */
        .login-form-panel {
          display: flex; align-items: center;
        }
        .login-card {
          width: 100%;
          background: rgba(15,23,42,0.65);
          backdrop-filter: blur(32px);
          border: 1px solid rgba(148,163,184,0.08);
          border-radius: 24px;
          padding: 2.25rem;
          box-shadow:
            0 32px 64px rgba(0,0,0,0.4),
            inset 0 1px 0 rgba(255,255,255,0.04),
            0 0 0 1px rgba(59,130,246,0.05);
          animation: card-appear 0.7s ease both 0.2s;
        }
        @keyframes card-appear {
          from { opacity: 0; transform: translateY(24px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        .login-card-header { margin-bottom: 1.75rem; }

        .login-error {
          padding: 0.7rem 1rem; border-radius: 12px;
          background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2);
          color: #fca5a5; font-size: 0.78rem;
          margin-bottom: 1.25rem;
          display: flex; align-items: center; gap: 0.5rem;
        }
        .login-error-dot {
          width: 6px; height: 6px; border-radius: 50%;
          background: #ef4444; flex-shrink: 0;
          animation: error-pulse 1s ease infinite;
        }
        @keyframes error-pulse {
          0%, 100% { opacity: 1; } 50% { opacity: 0.4; }
        }
        .login-shake { animation: shake 0.4s ease; }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }

        /* ── Fields ── */
        .login-field { margin-bottom: 1.125rem; }
        .login-label {
          display: block; font-size: 0.68rem; font-weight: 600;
          color: #94a3b8; text-transform: uppercase;
          letter-spacing: 0.08em; margin-bottom: 0.5rem;
        }
        .login-input-wrap { position: relative; }
        .login-input-icon {
          position: absolute; left: 0.875rem; top: 50%;
          transform: translateY(-50%); pointer-events: none;
          transition: color 0.2s;
        }
        .login-input {
          width: 100%; box-sizing: border-box;
          padding: 0.75rem 0.875rem 0.75rem 2.75rem;
          border-radius: 14px;
          border: 1.5px solid rgba(148,163,184,0.08);
          background: rgba(15,23,42,0.4);
          color: #e2e8f0; font-size: 0.85rem;
          outline: none;
          transition: border-color 0.25s, box-shadow 0.25s, background 0.25s;
        }
        .login-input-pwd { padding-right: 2.75rem; }
        .login-input:focus {
          border-color: rgba(59,130,246,0.5);
          box-shadow: 0 0 0 4px rgba(59,130,246,0.08);
          background: rgba(15,23,42,0.6);
        }
        .login-input::placeholder { color: #475569; }
        .login-eye-btn {
          position: absolute; right: 0.75rem; top: 50%;
          transform: translateY(-50%);
          background: none; border: none; cursor: pointer;
          padding: 4px; display: flex; border-radius: 6px;
          transition: background 0.15s;
        }
        .login-eye-btn:hover { background: rgba(255,255,255,0.06); }

        /* ── Submit ── */
        .login-submit {
          width: 100%; padding: 0.8rem; margin-top: 0.375rem;
          border-radius: 14px; border: none;
          background: linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #7C3AED 100%);
          background-size: 200% 100%;
          color: #fff; font-size: 0.85rem; font-weight: 600;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center; gap: 0.5rem;
          transition: all 0.3s;
          box-shadow: 0 4px 20px rgba(59,130,246,0.35);
          animation: gradient-shift 4s ease infinite;
        }
        @keyframes gradient-shift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
        .login-submit:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow: 0 8px 32px rgba(59,130,246,0.45);
        }
        .login-submit:active:not(:disabled) {
          transform: translateY(0);
        }
        .login-submit-loading {
          background: rgba(59,130,246,0.3) !important;
          cursor: wait; box-shadow: none !important;
          animation: none;
        }

        /* ── Spinner ── */
        .login-spinner {
          width: 18px; height: 18px;
          border: 2.5px solid rgba(255,255,255,0.2);
          border-top-color: #fff;
          border-radius: 50%;
          animation: spin 0.6s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }

        /* ── Quick access ── */
        .login-quick {
          margin-top: 1.5rem;
          padding: 1rem 1.125rem;
          background: rgba(59,130,246,0.04);
          border: 1px solid rgba(59,130,246,0.1);
          border-radius: 14px;
        }
        .login-quick-title {
          font-size: 0.6rem; font-weight: 700;
          color: #64748b; text-transform: uppercase;
          letter-spacing: 0.1em; margin: 0 0 0.625rem;
        }
        .login-quick-grid {
          display: grid; grid-template-columns: 1fr 1fr; gap: 0.4rem;
        }
        .login-quick-btn {
          display: flex; align-items: center; justify-content: space-between;
          padding: 0.45rem 0.7rem; border-radius: 10px;
          border: 1px solid rgba(148,163,184,0.08);
          background: rgba(15,23,42,0.4); cursor: pointer;
          transition: all 0.2s;
        }
        .login-quick-btn:hover {
          background: rgba(59,130,246,0.1);
          border-color: rgba(59,130,246,0.25);
          transform: translateY(-1px);
        }
        .login-quick-name {
          font-size: 0.72rem; color: #cbd5e1; font-weight: 500;
        }
        .login-quick-badge {
          font-size: 0.55rem; font-weight: 700; padding: 0.12rem 0.4rem;
          border-radius: 999px; letter-spacing: 0.04em;
        }
        .login-badge-admin {
          color: #60A5FA; background: rgba(59,130,246,0.12); border: 1px solid rgba(59,130,246,0.2);
        }
        .login-badge-manager {
          color: #34D399; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.2);
        }
        .login-badge-viewer {
          color: #94a3b8; background: rgba(148,163,184,0.08); border: 1px solid rgba(148,163,184,0.12);
        }

        /* ── Footer ── */
        .login-footer {
          position: fixed; bottom: 0; left: 0; right: 0; z-index: 10;
          text-align: center; padding: 1rem;
          font-size: 0.65rem; color: #334155;
          border-top: 1px solid rgba(255,255,255,0.03);
        }
      `}</style>
    </div>
  )
}

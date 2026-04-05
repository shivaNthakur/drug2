import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../context/AuthContext'
import type { UserRole } from '../types/models'
import { DEMO_DRIVER, DEMO_SUPERVISOR } from '../constants/demoAccounts'
import { ensureDemoAccountsSeeded } from '../utils/ensureDemoAccounts'
import { isFirebaseConfigured } from '../lib/firebase'
import { LoginHeroArt } from './LoginHeroArt'
import './LoginPage.css'

export function LoginPage() {
  const { login, register, isLoading } = useAuth()
  const [isRegister, setIsRegister] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<UserRole>('driver')
  const [error, setError] = useState<string | null>(null)
  const [seedNote, setSeedNote] = useState<string | null>(null)
  const seededRef = useRef(false)

  useEffect(() => {
    if (!isFirebaseConfigured() || seededRef.current) return
    if (import.meta.env.VITE_SEED_DEMO_USERS === 'false') return
    seededRef.current = true
    void ensureDemoAccountsSeeded()
      .then(() => setSeedNote('Demo driver & supervisor accounts are ready (see below).'))
      .catch(() => setSeedNote(null))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    try {
      if (isRegister) {
        await register(email, password, name, role, phone)
      } else {
        await login(email, password, role)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    }
  }

  const fillDriver = () => {
    setRole('driver')
    setEmail(DEMO_DRIVER.email)
    setPassword(DEMO_DRIVER.password)
    setError(null)
  }

  const fillSupervisor = () => {
    setRole('supervisor')
    setEmail(DEMO_SUPERVISOR.email)
    setPassword(DEMO_SUPERVISOR.password)
    setError(null)
  }

  return (
    <div className="login-landing">
      <div className="login-landing-inner">
        <section className="login-hero">
          <p className="login-eyebrow">Medical cold chain · IoT</p>
          <h1 className="login-headline">
            Shipments protected.
            <br />
            <span className="login-headline-accent">Problems surfaced early.</span>
          </h1>
          <p className="login-lede">
            Real-time temperature, humidity, shock, and seal status from your ESP32 kit through
            Firebase — with supervisor oversight, tasking, and audit-ready reporting.
          </p>
          <LoginHeroArt />
          <ul className="login-trust-list">
            <li>RTDB live telemetry</li>
            <li>Role-based driver / supervisor</li>
            <li>GPS &amp; corridor monitoring</li>
          </ul>
        </section>

        <section className="login-panel-wrap">
          <div className="login-card">
            <div className="login-card-brand">
              <span className="login-logo-mark" aria-hidden>
                +
              </span>
              <div>
                <h2 className="login-card-title">ColdChain Monitor</h2>
                <p className="login-card-sub">Drug transport kit · Sign in</p>
              </div>
            </div>

            {!isFirebaseConfigured() && (
              <div className="error-banner">
                Firebase is not configured. Add <code>.env.local</code> with{' '}
                <code>VITE_FIREBASE_*</code> keys and restart <code>npm run dev</code>.
              </div>
            )}

            {error && <div className="error-banner">{error}</div>}
            {seedNote && !error && <div className="info-banner">{seedNote}</div>}

            <div className="demo-credentials">
              <p className="demo-credentials-title">Demo logins (same password)</p>
              <div className="demo-credential-row">
                <button type="button" className="demo-fill-btn" onClick={fillDriver}>
                  Use driver
                </button>
                <div className="demo-credential-text">
                  <code>{DEMO_DRIVER.email}</code>
                </div>
              </div>
              <div className="demo-credential-row">
                <button type="button" className="demo-fill-btn" onClick={fillSupervisor}>
                  Use supervisor
                </button>
                <div className="demo-credential-text">
                  <code>{DEMO_SUPERVISOR.email}</code>
                </div>
              </div>
              <p className="demo-password-hint">
                Password for both: <code>{DEMO_DRIVER.password}</code>
              </p>
            </div>

            <form onSubmit={handleSubmit} className="login-form">
              <div className="role-selector">
                <label className={`role-pill ${role === 'driver' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    value="driver"
                    checked={role === 'driver'}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  />
                  <span>Driver</span>
                </label>
                <label className={`role-pill ${role === 'supervisor' ? 'active' : ''}`}>
                  <input
                    type="radio"
                    value="supervisor"
                    checked={role === 'supervisor'}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                  />
                  <span>Supervisor</span>
                </label>
              </div>

              {isRegister && (
                <>
                  <div className="form-group">
                    <label htmlFor="name">Full name</label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="name"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="phone">Phone (optional)</label>
                    <input
                      id="phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      disabled={isLoading}
                    />
                  </div>
                </>
              )}

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  disabled={isLoading}
                  autoComplete="email"
                />
              </div>

              <div className="form-group">
                <label htmlFor="password">Password</label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={isLoading}
                  autoComplete={isRegister ? 'new-password' : 'current-password'}
                />
              </div>

              <button type="submit" disabled={isLoading} className="login-button primary-cta">
                {isLoading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}
              </button>
            </form>

            <div className="login-footer">
              <button
                type="button"
                onClick={() => {
                  setIsRegister(!isRegister)
                  setError(null)
                }}
                className="toggle-link"
              >
                {isRegister ? 'Already have an account? Sign in' : 'Need an account? Register'}
              </button>
            </div>

            <p className="login-footnote">
              Project <strong>drug-transport-kit</strong> · Enable Email/Password in Firebase Auth.
              Demo users are auto-created when this page loads (disable with{' '}
              <code>VITE_SEED_DEMO_USERS=false</code>).
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

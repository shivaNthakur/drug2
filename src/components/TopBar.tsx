import { useEffect, useRef, useState } from 'react'
import type { AlertItem, KitTelemetry, ReadingPoint } from '../types/models'
import { CompliancePdfButton } from './CompliancePdfButton'

type Props = {
  title: string
  subtitle: string
  demoBadge?: string
  search: string
  onSearchChange: (q: string) => void
  alerts: AlertItem[]
  kit: KitTelemetry
  readings: ReadingPoint[]
  kitId: string
}

export function TopBar({
  title,
  subtitle,
  demoBadge,
  search,
  onSearchChange,
  alerts,
  kit,
  readings,
  kitId,
}: Props) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const criticalCount = alerts.filter((a) => a.severity === 'critical').length
  const warnCount = alerts.filter((a) => a.severity === 'warning').length
  const badge = criticalCount + warnCount

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('click', onDoc)
    return () => document.removeEventListener('click', onDoc)
  }, [])

  return (
    <header className="topbar">
      <div className="topbar-brand">
        <div className="topbar-logo" aria-hidden>
          <svg width="36" height="36" viewBox="0 0 40 40" fill="none">
            <rect width="40" height="40" rx="10" fill="#e0f2fe" />
            <path
              d="M12 22c0-4 3-7 8-7s8 3 8 7-3 7-8 7-8-3-8-7z"
              stroke="#0a7ea4"
              strokeWidth="2"
            />
            <path d="M16 14l2-4h4l2 4" stroke="#5b21b6" strokeWidth="2" />
          </svg>
        </div>
        <div>
          <p className="eyebrow">{subtitle}</p>
          <h1 className="topbar-title">{title}</h1>
          {demoBadge && <span className="badge">{demoBadge}</span>}
        </div>
      </div>

      <div className="topbar-center">
        <label className="search-wrap">
          <span className="sr-only">Search milestones and alerts</span>
          <svg className="search-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" />
            <path d="M20 20l-4-4" stroke="currentColor" strokeWidth="2" />
          </svg>
          <input
            className="search-input"
            placeholder="Search alerts, routes, IDs…"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </label>
      </div>

      <div className="topbar-actions">
        <CompliancePdfButton kit={kit} readings={readings} kitId={kitId} />
        <div className="notif-wrap" ref={ref}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Notifications"
            onClick={(e) => {
              e.stopPropagation()
              setOpen((o) => !o)
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 22c1.1 0 2-.9 2-2H10c0 1.1.9 2 2 2zm6-6V11c0-3.1-1.6-5.6-4.5-6.3V4c0-.8-.7-1.5-1.5-1.5S11 3.2 11 4v.7C8.1 5.4 6 7.9 6 11v5l-2 2v1h16v-1l-2-2z"
                fill="currentColor"
              />
            </svg>
            {badge > 0 && <span className="notif-badge">{badge > 9 ? '9+' : badge}</span>}
          </button>
          {open && (
            <div className="notif-dropdown">
              <p className="notif-dropdown-title">Recent alerts</p>
              {alerts.length === 0 && (
                <p className="muted small pad">All clear — no threshold breaches.</p>
              )}
              <ul className="notif-list">
                {alerts.slice(0, 8).map((a) => (
                  <li key={a.id} className={`notif-item sev-${a.severity}`}>
                    <span className="notif-item-msg">{a.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="avatar" title="Operator">
          <span>OP</span>
        </div>
      </div>
    </header>
  )
}

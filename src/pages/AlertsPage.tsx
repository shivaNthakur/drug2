import { useTelemetry } from '../context/TelemetryContext'
import { AlertsPanel } from '../components/AlertsPanel'

export function AlertsPage() {
  const { alerts, loading } = useTelemetry()

  if (loading) {
    return (
      <div className="cc-page">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  const critical = alerts.filter((a) => a.severity === 'critical').length
  const warn = alerts.filter((a) => a.severity === 'warning').length

  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Alerts</h1>
      <p className="cc-page-lead muted">
        {alerts.length} active · {critical} critical · {warn} warning
      </p>
      <section className="panel">
        <AlertsPanel alerts={alerts} />
      </section>
    </div>
  )
}

import { format } from 'date-fns'
import type { AlertItem } from '../types/models'

type Props = {
  alerts: AlertItem[]
}

export function AlertsPanel({ alerts }: Props) {
  return (
    <div className="alerts">
      <h3>Alerts & notifications</h3>
      <ul className="alert-list">
        {alerts.length === 0 && (
          <li className="alert-row muted">No active alerts. Thresholds: temp &gt; 25°C, humidity outside 30–70% RH, low battery, shock, route/tamper.</li>
        )}
        {alerts.map((a) => (
          <li key={a.id} className={`alert-row sev-${a.severity}`}>
            <span className="alert-time">{format(a.ts.toDate(), 'HH:mm:ss')}</span>
            <span className="alert-msg">{a.message}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

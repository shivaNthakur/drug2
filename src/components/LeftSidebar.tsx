import { format } from 'date-fns'
import type { KitTelemetry } from '../types/models'
import { BATTERY_LOW_V } from '../constants/thresholds'

type Props = {
  kitId: string
  kit: KitTelemetry
  alertCount: number
}

/** Map 3.0–4.2 V to 0–100% for display (tune to your cell chemistry). */
function voltageToPct(v: number) {
  const lo = 3.0
  const hi = 4.2
  return Math.max(0, Math.min(100, Math.round(((v - lo) / (hi - lo)) * 100)))
}

export function LeftSidebar({ kitId, kit, alertCount }: Props) {
  const batPct = voltageToPct(kit.voltageV)
  const low = kit.voltageV < BATTERY_LOW_V
  const created = kit.createdAt?.toDate()

  return (
    <aside className="sidebar left">
      <div className="sidebar-card shipment-id">
        <p className="muted small">Shipment / kit ID</p>
        <p className="shipment-code">{kitId}</p>
        <p className="muted small">
          {kit.shipmentType ?? 'Pharmaceutical cold chain'}
        </p>
        {created && (
          <p className="muted small">Created {format(created, 'yyyy-MM-dd HH:mm')}</p>
        )}
        <div className="tag-row">
          <span className="tag tag-purple">Alerts · {alertCount}</span>
          <span className="tag tag-blue">Live</span>
        </div>
      </div>

      <div className="sidebar-card">
        <h3 className="sidebar-heading">Device status</h3>
        <div className="device-row">
          <span className="device-icon" aria-hidden>
            {kit.doorLocked ? '🔒' : '🔓'}
          </span>
          <div>
            <p className="device-label">Lock / door</p>
            <p className="device-value">{kit.doorLocked ? 'Locked' : 'Open'}</p>
          </div>
        </div>

        <div className="battery-block">
          <div className="battery-head">
            <span>Battery</span>
            <span className={low ? 'text-warn' : ''}>{kit.voltageV.toFixed(2)} V</span>
          </div>
          <div className="battery-bar" role="progressbar" aria-valuenow={batPct} aria-valuemin={0} aria-valuemax={100}>
            <div
              className={`battery-fill ${low ? 'low' : ''}`}
              style={{ width: `${batPct}%` }}
            />
          </div>
          <p className="muted tiny">{batPct}% estimated charge</p>
        </div>

        <div className="esp-grid">
          <div className={`esp-pill ${kit.espLockOnline !== false ? 'on' : 'off'}`}>
            <span className="dot" />
            ESP32 lock / comms
          </div>
          <div className={`esp-pill ${kit.espSensorOnline !== false ? 'on' : 'off'}`}>
            <span className="dot" />
            ESP32 sensors
          </div>
        </div>
      </div>

      <div className="sidebar-card compact">
        <h3 className="sidebar-heading">Quick stats</h3>
        <ul className="stat-list">
          <li>
            <span>Temp</span>
            <strong>{kit.temperatureC.toFixed(1)} °C</strong>
          </li>
          <li>
            <span>Humidity</span>
            <strong>{kit.humidityPct.toFixed(0)} %RH</strong>
          </li>
          <li>
            <span>Fan</span>
            <strong>{kit.fanOn ? 'On' : 'Off'}</strong>
          </li>
          <li>
            <span>Shock</span>
            <strong>{kit.shockMagnitude.toFixed(2)} g</strong>
          </li>
        </ul>
      </div>
    </aside>
  )
}

import { lazy, Suspense, useMemo } from 'react'
import { format } from 'date-fns'
import { useTelemetry } from '../context/TelemetryContext'
import { useKitScope } from '../context/KitScopeContext'
import { RouteTimeline } from '../components/RouteTimeline'
import { ColdChainHealth } from '../components/ColdChainHealth'
import { ShockHistoryBars } from '../components/ShockHistoryBars'
import {
  BATTERY_LOW_V,
  HUMIDITY_MAX_PCT,
  HUMIDITY_MIN_PCT,
  SHOCK_CRITICAL_G,
  TEMP_ALERT_HIGH_C,
  TEMP_FAN_ON_C,
} from '../constants/thresholds'

const SensorChartTabs = lazy(() =>
  import('../components/SensorChartTabs').then((m) => ({ default: m.SensorChartTabs })),
)

function pill(ok: boolean, label: string) {
  return <span className={`pill ${ok ? 'ok' : 'bad'}`}>{label}</span>
}

export function DashboardPage() {
  const { kitId } = useKitScope()
  const { kit, readings, alerts, loading, error, demoMode, arrivedAuto, confirmReceiver } =
    useTelemetry()

  const fanLogic = useMemo(() => {
    const overFan = kit.temperatureC > TEMP_FAN_ON_C
    return { overFan, matches: overFan === kit.fanOn }
  }, [kit.fanOn, kit.temperatureC])

  if (loading) {
    return (
      <div className="cc-page">
        <p className="muted">Connecting to telemetry…</p>
      </div>
    )
  }

  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Dashboard</h1>
      {demoMode && <p className="badge warn">Demo data mode</p>}
      {error && <div className="banner warn">{error}</div>}

      <section className="panel hero-panel">
        <RouteTimeline kit={kit} />
      </section>

      <section className="cc-dash-cards">
        <div className="cc-stat-card">
          <span className="muted small">Temperature</span>
          <strong>{kit.temperatureC.toFixed(1)} °C</strong>
          {pill(kit.temperatureC <= TEMP_ALERT_HIGH_C, 'OK')}
        </div>
        <div className="cc-stat-card">
          <span className="muted small">Humidity</span>
          <strong>{kit.humidityPct.toFixed(1)} %RH</strong>
          {pill(
            kit.humidityPct >= HUMIDITY_MIN_PCT && kit.humidityPct <= HUMIDITY_MAX_PCT,
            'Band',
          )}
        </div>
        <div className="cc-stat-card">
          <span className="muted small">Shock (MPU)</span>
          <strong>{kit.shockMagnitude.toFixed(2)} g</strong>
          {pill(kit.shockMagnitude < SHOCK_CRITICAL_G, 'Stable')}
        </div>
        <div className="cc-stat-card">
          <span className="muted small">Container</span>
          <strong>{kit.doorLocked ? 'Sealed' : 'Open'}</strong>
          {pill(kit.doorLocked, 'Reed')}
        </div>
        <div className="cc-stat-card">
          <span className="muted small">Battery</span>
          <strong>{kit.voltageV.toFixed(2)} V</strong>
          {pill(kit.voltageV >= BATTERY_LOW_V, 'Power')}
        </div>
        <div className="cc-stat-card">
          <span className="muted small">Alerts</span>
          <strong>{alerts.length}</strong>
          <span className="muted small">active</span>
        </div>
      </section>

      <div className="viz-row">
        <div className="panel chart-panel">
          <div className="panel-head">
            <h2>Sensor analytics</h2>
            <p className="muted small">
              Kit {kitId} · {kit.updatedAt ? format(kit.updatedAt.toDate(), 'HH:mm:ss') : '—'}
            </p>
          </div>
          <Suspense fallback={<p className="muted small">Loading charts…</p>}>
            <SensorChartTabs readings={readings} />
          </Suspense>
        </div>
        <div className="panel side-viz">
          <h3>Cold-chain health</h3>
          <ColdChainHealth kit={kit} />
          <ShockHistoryBars readings={readings} />
        </div>
      </div>

      <section className="grid-two">
        <div className="panel">
          <h3>Fan vs temperature</h3>
          <p className="muted small">
            Fan expected &gt; {TEMP_FAN_ON_C} °C · Alert &gt; {TEMP_ALERT_HIGH_C} °C
          </p>
          <p>
            Fan <strong>{kit.fanOn ? 'on' : 'off'}</strong> ·{' '}
            {pill(fanLogic.matches, fanLogic.overFan ? 'Cooling' : 'Standby')}
          </p>
        </div>
        <div className="panel">
          <h3>Delivery</h3>
          <p>
            {pill(arrivedAuto, arrivedAuto ? 'Inside geofence' : 'En route')}
            {kit.receiverConfirmedAt ? (
              <span className="pill ok">
                Confirmed {format(kit.receiverConfirmedAt.toDate(), 'yyyy-MM-dd HH:mm')}
              </span>
            ) : (
              <button type="button" className="btn primary" onClick={() => void confirmReceiver()}>
                Receiver confirm
              </button>
            )}
          </p>
        </div>
      </section>
    </div>
  )
}

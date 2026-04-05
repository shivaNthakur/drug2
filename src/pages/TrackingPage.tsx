import { lazy, Suspense } from 'react'
import { useAuth } from '../context/AuthContext'
import { useKitScope } from '../context/KitScopeContext'
import { useTelemetry } from '../context/TelemetryContext'
import { GpsSimulationPanel } from '../components/GpsSimulationPanel'

const LiveMap = lazy(() =>
  import('../components/LiveMap').then((m) => ({ default: m.LiveMap })),
)

export function TrackingPage() {
  const { currentUser } = useAuth()
  const { kitId, isSupervisorView } = useKitScope()
  const { kit, loading } = useTelemetry()
  const isDriver = currentUser?.role === 'driver'

  if (loading) {
    return (
      <div className="cc-page">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  return (
    <div className="cc-page cc-tracking">
      <h1 className="cc-page-title">GPS Tracking</h1>
      <p className="cc-page-lead muted">Live vehicle location and route</p>

      <div className="cc-tracking-cards">
        <div className="cc-track-card">
          <span className="muted small">Latitude</span>
          <strong className="cc-track-value">{kit.gps.lat.toFixed(5)} °N</strong>
        </div>
        <div className="cc-track-card">
          <span className="muted small">Longitude</span>
          <strong className="cc-track-value">{kit.gps.lng.toFixed(5)} °E</strong>
        </div>
        <div className="cc-track-card">
          <span className="muted small">Speed</span>
          <strong className="cc-track-value">
            {kit.gps.speedKmh != null ? `${Math.round(kit.gps.speedKmh)} km/h` : '0 km/h'}
          </strong>
        </div>
        <div className="cc-track-card">
          <span className="muted small">Container</span>
          <strong className="cc-track-value">{kit.doorLocked ? 'Sealed' : 'Open'}</strong>
        </div>
      </div>

      {isDriver && (
        <section className="panel">
          <h2>Kit GPS — live handset link</h2>
          <p className="muted small">
            Your phone supplies the same <code>gps</code> fields the kit would publish from an
            on-board GNSS module. Supervisors see this as <strong>kit position</strong> on their map.
          </p>
          <GpsSimulationPanel kitId={kitId} role="driver" />
        </section>
      )}

      <section className="panel cc-map-panel">
        <div className="cc-map-head">
          <h2>Live route map</h2>
          <span className="cc-tracking-pill">· Tracking active</span>
        </div>
        {isSupervisorView && (
          <GpsSimulationPanel kitId={kitId} role="supervisor" liveGps={kit.gps} />
        )}
        <Suspense fallback={<p className="muted small">Loading map…</p>}>
          <LiveMap kit={kit} variant={isSupervisorView ? 'supervisor' : 'driver'} />
        </Suspense>
        <div className="cc-map-overlay-hint">
          <strong>GPS live</strong>
          <span>
            {kit.gps.lat.toFixed(5)}, {kit.gps.lng.toFixed(5)}
          </span>
          <span>
            {kit.gps.speedKmh != null ? `${Math.round(kit.gps.speedKmh)} km/h` : '0 km/h'}
          </span>
        </div>
      </section>
    </div>
  )
}

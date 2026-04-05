import { lazy, Suspense } from 'react'
import { useKitScope } from '../context/KitScopeContext'
import { useTelemetry } from '../context/TelemetryContext'

const SensorChartTabs = lazy(() =>
  import('../components/SensorChartTabs').then((m) => ({ default: m.SensorChartTabs })),
)

export function HistoryPage() {
  const { kitId } = useKitScope()
  const { readings, loading, error } = useTelemetry()

  if (loading) {
    return (
      <div className="cc-page">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Data history</h1>
      <p className="cc-page-lead muted">
        Kit <code>{kitId}</code> — RTDB history + Firestore readings
      </p>
      {error && <div className="banner warn">{error}</div>}
      <section className="panel">
        <Suspense fallback={<p className="muted small">Loading…</p>}>
          <SensorChartTabs readings={readings} />
        </Suspense>
      </section>
    </div>
  )
}

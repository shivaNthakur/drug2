import { useMemo } from 'react'
import type { KitTelemetry } from '../types/models'
import { distanceMeters } from '../utils/geo'

type Props = {
  kit: KitTelemetry
}

export function RouteTimeline({ kit }: Props) {
  const route = useMemo(() => kit.plannedRoute ?? [], [kit.plannedRoute])
  const { segmentIndex, progressPct } = useMemo(() => {
    if (route.length < 2) return { segmentIndex: 0, progressPct: 0 }
    let bestI = 0
    let bestD = Infinity
    route.forEach((p, i) => {
      const d = distanceMeters(kit.gps, p)
      if (d < bestD) {
        bestD = d
        bestI = i
      }
    })
    const prog = route.length > 1 ? (bestI / (route.length - 1)) * 100 : 0
    return { segmentIndex: bestI, progressPct: prog }
  }, [kit.gps, route])

  const labels = useMemo(() => {
    if (route.length === 0) return []
    if (route.length === 1) return ['Waypoint']
    return [
      'Origin',
      ...route.slice(1, -1).map((_, i) => `Leg ${i + 1}`),
      'Delivery',
    ].slice(0, route.length)
  }, [route])

  if (route.length === 0) {
    return (
      <div className="timeline panel-inner">
        <p className="muted small">Add <code>plannedRoute</code> in Firestore to show corridor progress.</p>
      </div>
    )
  }

  return (
    <div className="timeline">
      <div className="timeline-head">
        <h3>Route progress</h3>
        <p className="muted small">
          Scheduled path vs live GPS · segment {segmentIndex + 1}/{route.length}
        </p>
      </div>
      <div className="timeline-track">
        <div className="timeline-fill" style={{ width: `${progressPct}%` }} />
        <div className="timeline-nodes">
          {route.map((_, i) => (
            <div
              key={i}
              className={`timeline-node ${i <= segmentIndex ? 'done' : ''} ${i === segmentIndex ? 'current' : ''}`}
              title={labels[i] ?? `Node ${i + 1}`}
            >
              <span className="timeline-dot" />
              <span className="timeline-label">{labels[i] ?? `${i + 1}`}</span>
            </div>
          ))}
        </div>
      </div>
      <p className="muted small timeline-foot">
        {kit.onRoute ? 'On planned corridor' : 'Off corridor — review map'} ·{' '}
        {kit.unplannedStop ? 'Unplanned stop flagged' : 'In motion / nominal'}
      </p>
    </div>
  )
}

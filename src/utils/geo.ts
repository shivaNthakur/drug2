/** Haversine distance in meters */
export function distanceMeters(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const R = 6371000
  const φ1 = (a.lat * Math.PI) / 180
  const φ2 = (b.lat * Math.PI) / 180
  const Δφ = ((b.lat - a.lat) * Math.PI) / 180
  const Δλ = ((b.lng - a.lng) * Math.PI) / 180
  const s =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2)
  return 2 * R * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s))
}

/** Minimum distance from point to polyline segments (meters). */
export function distanceToRouteM(
  p: { lat: number; lng: number },
  route: { lat: number; lng: number }[],
): number {
  if (route.length === 0) return 0
  if (route.length === 1) return distanceMeters(p, route[0])
  let min = Infinity
  for (let i = 0; i < route.length - 1; i++) {
    const d = pointToSegmentDistanceM(p, route[i], route[i + 1])
    if (d < min) min = d
  }
  return min
}

function pointToSegmentDistanceM(
  p: { lat: number; lng: number },
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  // Approximate small regions with planar euclidean in lat/lng — good enough for UI / route deviation
  const ax = a.lng
  const ay = a.lat
  const bx = b.lng
  const by = b.lat
  const px = p.lng
  const py = p.lat
  const abx = bx - ax
  const aby = by - ay
  const apx = px - ax
  const apy = py - ay
  const ab2 = abx * abx + aby * aby
  const t = ab2 === 0 ? 0 : Math.max(0, Math.min(1, (apx * abx + apy * aby) / ab2))
  const cx = ax + t * abx
  const cy = ay + t * aby
  const degPerM = 1 / 111320
  const dx = (px - cx) / degPerM
  const dy = (py - cy) / degPerM
  return Math.sqrt(dx * dx + dy * dy)
}

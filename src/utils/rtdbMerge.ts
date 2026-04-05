import { Timestamp } from 'firebase/firestore'
import type { KitTelemetry } from '../types/models'
import type { RtdbLiveSnapshot } from '../hooks/useRtdbLive'
import {
  MPU_RAW_PER_G,
  SHOCK_CRITICAL_G,
  TEMP_FAN_ON_C,
} from '../constants/thresholds'
import { distanceMeters, distanceToRouteM } from './geo'

/** Corridor width for “on route” when GPS + polyline exist (meters). */
const ROUTE_CORRIDOR_M = 900

export function applyRtdbToKit(
  base: KitTelemetry,
  rtdb: RtdbLiveSnapshot | null,
): KitTelemetry {
  if (!rtdb) return base

  const temperatureC =
    rtdb.temperature >= 0 ? rtdb.temperature : base.temperatureC
  const humidityPct = rtdb.humidity >= 0 ? rtdb.humidity : base.humidityPct

  const shockMagnitude =
    MPU_RAW_PER_G > 0 ? rtdb.acceleration / MPU_RAW_PER_G : base.shockMagnitude
  const shockDetected =
    rtdb.jerk === 1 || shockMagnitude >= SHOCK_CRITICAL_G

  const doorLocked = rtdb.box_open === 0

  const fanOn = temperatureC > TEMP_FAN_ON_C
  const coolingActive = fanOn

  const delivery = base.deliveryPoint
  let tamperAlert = base.tamperAlert
  if (!doorLocked && delivery) {
    const d = distanceMeters(base.gps, delivery)
    if (d > delivery.radiusM) tamperAlert = true
  }

  const route = base.plannedRoute ?? []
  let onRoute = base.onRoute
  if (route.length > 1) {
    onRoute = distanceToRouteM(base.gps, route) <= ROUTE_CORRIDOR_M
  }

  return {
    ...base,
    temperatureC,
    humidityPct,
    shockMagnitude,
    shockDetected,
    doorLocked,
    fanOn,
    coolingActive,
    tamperAlert,
    onRoute,
    espSensorOnline: true,
    updatedAt: Timestamp.now(),
  }
}

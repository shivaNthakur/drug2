import { Timestamp } from 'firebase/firestore'
import type { KitTelemetry, ReadingPoint } from '../types/models'
import { distanceMeters, distanceToRouteM } from './geo'

let t = 0

export function nextDemoState(
  prev: KitTelemetry,
  readings: ReadingPoint[],
): {
  kit: KitTelemetry
  readings: ReadingPoint[]
  newShock?: { magnitude: number }
} {
  t += 1
  const baseTemp = 4 + Math.sin(t / 15) * 3 + (t % 80 < 8 ? 18 : 0)
  const temp = Math.round((baseTemp + (Math.random() - 0.5) * 0.4) * 10) / 10
  const humidity = Math.min(
    85,
    Math.max(25, 50 + Math.sin(t / 22) * 12 + (Math.random() - 0.5) * 2),
  )
  const voltage = Math.max(
    3.1,
    Math.round((3.95 - t * 0.0008 + (Math.random() - 0.5) * 0.02) * 100) / 100,
  )
  const fanOn = temp > 20
  const coolingActive = fanOn

  const lat = 28.6139 + Math.sin(t / 40) * 0.02
  const lng = 77.209 + Math.cos(t / 35) * 0.015

  const shockRoll = Math.random()
  const shockDetected = shockRoll > 0.97
  const shockMagnitude = shockDetected
    ? Math.round((1.2 + Math.random() * 2.5) * 100) / 100
    : Math.round(Math.random() * 0.15 * 100) / 100

  const plannedRoute = prev.plannedRoute ?? defaultRoute()
  const delivery = prev.deliveryPoint ?? {
    lat: 28.62,
    lng: 77.22,
    radiusM: 400,
  }

  const distanceToRoute = distanceToRouteM({ lat, lng }, plannedRoute)
  const dDel = distanceMeters({ lat, lng }, delivery)
  const nearDelivery = dDel <= delivery.radiusM

  const onRoute = distanceToRoute < 120
  const unplannedStop = Math.random() > 0.98 && !nearDelivery
  const stoppedAtUnplanned = unplannedStop
  let doorLocked = prev.doorLocked
  if (Math.random() > 0.992) doorLocked = false
  if (Math.random() > 0.985) doorLocked = true
  const tamperAlert = !doorLocked && !nearDelivery

  const kit: KitTelemetry = {
    ...prev,
    doorLocked,
    temperatureC: temp,
    humidityPct: Math.round(humidity * 10) / 10,
    voltageV: voltage,
    fanOn,
    coolingActive,
    gps: { lat, lng, speedKmh: 35 + Math.sin(t / 10) * 5, heading: (t * 3) % 360 },
    shockMagnitude,
    shockDetected,
    plannedRoute,
    deliveryPoint: delivery,
    onRoute,
    unplannedStop,
    tamperAlert,
    stoppedAtUnplanned,
    updatedAt: Timestamp.now(),
  }

  const id = `r-${Date.now()}`
  const reading: ReadingPoint = {
    id,
    ts: Timestamp.now(),
    temperatureC: temp,
    humidityPct: Math.round(humidity * 10) / 10,
    voltageV: voltage,
    shockMagnitude,
  }

  const nextReadings = [...readings, reading].slice(-300)

  return {
    kit,
    readings: nextReadings,
    newShock: shockDetected ? { magnitude: shockMagnitude } : undefined,
  }
}

function defaultRoute(): { lat: number; lng: number }[] {
  return [
    { lat: 28.6, lng: 77.18 },
    { lat: 28.605, lng: 77.195 },
    { lat: 28.61, lng: 77.205 },
    { lat: 28.615, lng: 77.215 },
    { lat: 28.62, lng: 77.22 },
  ]
}

import {
  Timestamp,
  doc,
  onSnapshot,
  collection,
  query,
  orderBy,
  limit,
  type Unsubscribe,
} from 'firebase/firestore'
import type { KitTelemetry, ReadingPoint, AlertItem, ChatMessage } from '../types/models'
import { getDb } from '../lib/firebase'
import { defaultKitTelemetry } from './kitDefaults'

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && !Number.isNaN(v) ? v : fallback
}

function bool(v: unknown, fallback: boolean): boolean {
  return typeof v === 'boolean' ? v : fallback
}

function ts(v: unknown): Timestamp | null {
  return v instanceof Timestamp ? v : null
}

export function mapKitDoc(data: Record<string, unknown> | undefined): KitTelemetry {
  const base = defaultKitTelemetry(
    typeof data?.kitLabel === 'string' ? data.kitLabel : 'Cold chain kit',
  )
  if (!data) return base

  const gps = (data.gps as Record<string, unknown> | undefined) ?? {}
  const delivery = (data.deliveryPoint as Record<string, unknown> | undefined) ?? {}

  return {
    ...base,
    kitLabel: typeof data.kitLabel === 'string' ? data.kitLabel : base.kitLabel,
    shipmentType:
      typeof data.shipmentType === 'string' ? data.shipmentType : base.shipmentType,
    createdAt: ts(data.createdAt) ?? base.createdAt,
    espLockOnline:
      data.espLockOnline !== undefined
        ? bool(data.espLockOnline, true)
        : base.espLockOnline,
    espSensorOnline:
      data.espSensorOnline !== undefined
        ? bool(data.espSensorOnline, true)
        : base.espSensorOnline,
    temperatureC: num(data.temperatureC, base.temperatureC),
    humidityPct: num(data.humidityPct, base.humidityPct),
    voltageV: num(data.voltageV, base.voltageV),
    fanOn: bool(data.fanOn, base.fanOn),
    doorLocked: bool(data.doorLocked, base.doorLocked),
    coolingActive: bool(data.coolingActive, base.coolingActive),
    gps: {
      lat: num(gps.lat, base.gps.lat),
      lng: num(gps.lng, base.gps.lng),
      speedKmh: gps.speedKmh !== undefined ? num(gps.speedKmh, 0) : base.gps.speedKmh,
      heading: gps.heading !== undefined ? num(gps.heading, 0) : base.gps.heading,
    },
    shockMagnitude: num(data.shockMagnitude, base.shockMagnitude),
    shockDetected: bool(data.shockDetected, base.shockDetected),
    plannedRoute: Array.isArray(data.plannedRoute)
      ? (data.plannedRoute as { lat: number; lng: number }[])
      : base.plannedRoute,
    deliveryPoint:
      delivery.lat !== undefined && delivery.lng !== undefined
        ? {
            lat: num(delivery.lat, base.deliveryPoint!.lat),
            lng: num(delivery.lng, base.deliveryPoint!.lng),
            radiusM: num(delivery.radiusM, base.deliveryPoint!.radiusM),
          }
        : base.deliveryPoint,
    onRoute: bool(data.onRoute, base.onRoute),
    unplannedStop: bool(data.unplannedStop, base.unplannedStop),
    tamperAlert: bool(data.tamperAlert, base.tamperAlert),
    stoppedAtUnplanned: bool(data.stoppedAtUnplanned, base.stoppedAtUnplanned),
    driverSupervisorChannelOpen: bool(
      data.driverSupervisorChannelOpen,
      base.driverSupervisorChannelOpen,
    ),
    arrivedAutoAt: ts(data.arrivedAutoAt),
    receiverConfirmedAt: ts(data.receiverConfirmedAt),
    updatedAt: ts(data.updatedAt),
  }
}

export function mapReadingDoc(id: string, data: Record<string, unknown>): ReadingPoint {
  return {
    id,
    ts: data.ts instanceof Timestamp ? data.ts : Timestamp.now(),
    temperatureC: num(data.temperatureC, 0),
    humidityPct: num(data.humidityPct, 0),
    voltageV: num(data.voltageV, 0),
    shockMagnitude:
      data.shockMagnitude !== undefined ? num(data.shockMagnitude, 0) : undefined,
  }
}

export function mapAlertDoc(id: string, data: Record<string, unknown>): AlertItem {
  const sev = data.severity
  const severity =
    sev === 'critical' || sev === 'warning' || sev === 'info' ? sev : 'info'
  return {
    id,
    kitId: typeof data.kitId === 'string' ? data.kitId : '',
    type: typeof data.type === 'string' ? data.type : 'unknown',
    message: typeof data.message === 'string' ? data.message : '',
    severity,
    ts: data.ts instanceof Timestamp ? data.ts : Timestamp.now(),
    acknowledged: bool(data.acknowledged, false),
  }
}

export function mapMessageDoc(id: string, data: Record<string, unknown>): ChatMessage {
  const role = data.role === 'driver' || data.role === 'supervisor' ? data.role : 'supervisor'
  const fromRoleRaw = data.fromRole
  const fromRole =
    fromRoleRaw === 'driver' || fromRoleRaw === 'supervisor' || fromRoleRaw === 'admin'
      ? fromRoleRaw
      : role
  return {
    id,
    from: typeof data.from === 'string' ? data.from : 'Unknown',
    fromRole,
    role,
    text: typeof data.text === 'string' ? data.text : '',
    ts: data.ts instanceof Timestamp ? data.ts : Timestamp.now(),
  }
}

export type KitSubscriptions = {
  unsubscribeKit: Unsubscribe
  unsubscribeReadings: Unsubscribe
  unsubscribeAlerts: Unsubscribe
  unsubscribeMessages: Unsubscribe
}

export function subscribeKitData(
  kitId: string,
  onKit: (k: KitTelemetry) => void,
  onReadings: (r: ReadingPoint[]) => void,
  onAlerts: (a: AlertItem[]) => void,
  onMessages: (m: ChatMessage[]) => void,
): (() => void) | null {
  const db = getDb()
  if (!db) return null

  const kitRef = doc(db, 'kits', kitId)
  const readingsQ = query(
    collection(db, 'kits', kitId, 'readings'),
    orderBy('ts', 'desc'),
    limit(300),
  )
  const alertsQ = query(
    collection(db, 'kits', kitId, 'alerts'),
    orderBy('ts', 'desc'),
    limit(80),
  )
  const messagesQ = query(
    collection(db, 'kits', kitId, 'messages'),
    orderBy('ts', 'desc'),
    limit(60),
  )

  const u1 = onSnapshot(kitRef, (snap) => {
    onKit(mapKitDoc(snap.data() as Record<string, unknown> | undefined))
  })

  const u2 = onSnapshot(readingsQ, (snap) => {
    const rows: ReadingPoint[] = []
    snap.forEach((d) =>
      rows.push(mapReadingDoc(d.id, d.data() as Record<string, unknown>)),
    )
    onReadings(rows.reverse())
  })

  const u3 = onSnapshot(alertsQ, (snap) => {
    const rows: AlertItem[] = []
    snap.forEach((d) =>
      rows.push(mapAlertDoc(d.id, d.data() as Record<string, unknown>)),
    )
    onAlerts(rows)
  })

  const u4 = onSnapshot(messagesQ, (snap) => {
    const rows: ChatMessage[] = []
    snap.forEach((d) =>
      rows.push(mapMessageDoc(d.id, d.data() as Record<string, unknown>)),
    )
    onMessages(rows.reverse())
  })

  return () => {
    u1()
    u2()
    u3()
    u4()
  }
}

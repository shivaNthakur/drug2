import { Timestamp } from 'firebase/firestore'
import type { AlertItem, KitTelemetry } from '../types/models'

export type MilestoneItem = {
  id: string
  ts: Timestamp
  title: string
  body: string
  severity: AlertItem['severity']
}

function titleForAlertType(type: string): string {
  const t = type.toLowerCase()
  if (t.includes('temp') && t.includes('high')) return 'TEMPERATURE ALERT'
  if (t.includes('temp') || t.includes('elevated')) return 'THERMAL STATUS'
  if (t.includes('humidity')) return 'HUMIDITY'
  if (t.includes('battery')) return 'POWER'
  if (t.includes('shock')) return 'SHOCK'
  if (t.includes('tamper')) return 'TAMPER'
  if (t.includes('route')) return 'ROUTE'
  return 'EVENT'
}

export function alertsToMilestones(alerts: AlertItem[]): MilestoneItem[] {
  return alerts.map((a) => ({
    id: a.id,
    ts: a.ts,
    title: titleForAlertType(a.type),
    body: a.message,
    severity: a.severity,
  }))
}

export function liveTelemetryMilestone(kit: KitTelemetry): MilestoneItem {
  const ts = kit.updatedAt ?? Timestamp.now()
  const spd = kit.gps.speedKmh ?? 0
  return {
    id: 'm-live-telemetry',
    ts,
    title: spd > 8 ? 'MOVING' : 'STATIONARY',
    body: `Temp ${kit.temperatureC.toFixed(1)}°C · RH ${kit.humidityPct.toFixed(0)}% · ${
      kit.doorLocked ? 'Locked' : 'Door open'
    } · ${kit.onRoute ? 'On route' : 'Route check'}`,
    severity: 'info',
  }
}

export function buildMilestoneList(
  kit: KitTelemetry,
  alerts: AlertItem[],
): MilestoneItem[] {
  const live = liveTelemetryMilestone(kit)
  const fromAlerts = alertsToMilestones(alerts)
  const merged = [live, ...fromAlerts]
  return merged.sort((a, b) => b.ts.seconds - a.ts.seconds)
}

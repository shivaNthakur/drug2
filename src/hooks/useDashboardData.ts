import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Timestamp,
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore'
import type { KitTelemetry, ReadingPoint, AlertItem, ChatMessage } from '../types/models'
import { getDb, isFirebaseConfigured, isRtdbConfigured } from '../lib/firebase'
import { subscribeKitData } from '../utils/firestoreKit'
import { defaultKitTelemetry } from '../utils/kitDefaults'
import { nextDemoState } from '../utils/demoSimulation'
import {
  BATTERY_CRITICAL_V,
  BATTERY_LOW_V,
  HUMIDITY_MAX_PCT,
  HUMIDITY_MIN_PCT,
  SHOCK_CRITICAL_G,
  TEMP_ALERT_HIGH_C,
  TEMP_FAN_ON_C,
} from '../constants/thresholds'
import { distanceMeters } from '../utils/geo'
import { useRtdbLive } from './useRtdbLive'
import { useRtdbHistory } from './useRtdbHistory'
import { applyRtdbToKit } from '../utils/rtdbMerge'

function buildDerivedAlerts(kit: KitTelemetry, kitId: string): AlertItem[] {
  const out: AlertItem[] = []
  const now = Timestamp.now()
  const push = (
    type: string,
    message: string,
    severity: AlertItem['severity'],
  ) => {
    out.push({
      id: `live-${type}`,
      kitId,
      type,
      message,
      severity,
      ts: now,
    })
  }

  if (kit.temperatureC > TEMP_ALERT_HIGH_C) {
    push(
      'temp_high',
      `Temperature ${kit.temperatureC}°C exceeds alert threshold (${TEMP_ALERT_HIGH_C}°C).`,
      'critical',
    )
  } else if (kit.temperatureC > TEMP_FAN_ON_C) {
    push(
      'temp_elevated',
      `Temperature ${kit.temperatureC}°C is above cooling setpoint (${TEMP_FAN_ON_C}°C); fan should run.`,
      'warning',
    )
  }

  if (kit.humidityPct < HUMIDITY_MIN_PCT || kit.humidityPct > HUMIDITY_MAX_PCT) {
    push(
      'humidity',
      `Humidity ${kit.humidityPct}% is outside the ${HUMIDITY_MIN_PCT}–${HUMIDITY_MAX_PCT}% band.`,
      'warning',
    )
  }

  if (kit.voltageV < BATTERY_CRITICAL_V) {
    push(
      'battery',
      `Battery critically low (${kit.voltageV} V). Risk of telemetry loss.`,
      'critical',
    )
  } else if (kit.voltageV < BATTERY_LOW_V) {
    push(
      'battery',
      `Low power warning (${kit.voltageV} V). Recharge or swap battery soon.`,
      'warning',
    )
  }

  if (kit.shockDetected) {
    const sev: AlertItem['severity'] =
      kit.shockMagnitude >= SHOCK_CRITICAL_G ? 'critical' : 'warning'
    push(
      'shock',
      `Shock / impact detected (equivalent ~${kit.shockMagnitude.toFixed(2)} g, threshold ${SHOCK_CRITICAL_G} g).`,
      sev,
    )
  }

  if (kit.unplannedStop || kit.stoppedAtUnplanned) {
    push('route', 'Unplanned stop or deviation from corridor detected.', 'warning')
  }

  if (kit.tamperAlert) {
    push(
      'tamper',
      'Tamper risk: container state vs. GPS authorization mismatch.',
      'critical',
    )
  }

  return out
}

export function useDashboardData(kitId: string) {
  const demoMode =
    import.meta.env.VITE_USE_DEMO === 'true' || !isFirebaseConfigured()
  const rtdbEnabled = !demoMode && isRtdbConfigured()

  const [fsKit, setFsKit] = useState<KitTelemetry>(() => defaultKitTelemetry())
  const [fsReadings, setFsReadings] = useState<ReadingPoint[]>([])
  const [remoteAlerts, setRemoteAlerts] = useState<AlertItem[]>([])
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState(!demoMode)
  const [error, setError] = useState<string | null>(null)
  const readingsRef = useRef<ReadingPoint[]>([])

  const { live: rtdbLive, connected: rtdbConnected } = useRtdbLive(rtdbEnabled)
  const { readings: rtdbReadings } = useRtdbHistory(rtdbEnabled)

  const kit = useMemo(
    () => applyRtdbToKit(fsKit, rtdbLive),
    [fsKit, rtdbLive],
  )

  const readings = useMemo(() => {
    const byId = new Map<string, ReadingPoint>()
    for (const r of fsReadings) byId.set(r.id, r)
    for (const r of rtdbReadings) byId.set(r.id, r)
    return Array.from(byId.values()).sort((a, b) => a.ts.seconds - b.ts.seconds)
  }, [fsReadings, rtdbReadings])

  useEffect(() => {
    readingsRef.current = readings
  }, [readings])

  useEffect(() => {
    if (!demoMode) {
      const unsub = subscribeKitData(
        kitId,
        (k) => {
          setFsKit(k)
          setLoading(false)
        },
        setFsReadings,
        setRemoteAlerts,
        setMessages,
      )
      if (!unsub) {
        queueMicrotask(() => {
          setError('Firebase not configured')
          setLoading(false)
        })
        return
      }
      return unsub
    }

    queueMicrotask(() => {
      setFsKit(defaultKitTelemetry('Demo kit (ESP32 → Firebase)'))
      readingsRef.current = []
      setFsReadings([])
      setRemoteAlerts([])
      setLoading(false)
    })

    const id = window.setInterval(() => {
      setFsKit((prev) => {
        const { kit: next, readings: nr, newShock } = nextDemoState(
          prev,
          readingsRef.current,
        )
        readingsRef.current = nr
        setFsReadings(nr)

        if (newShock) {
          const a: AlertItem = {
            id: `demo-shock-${Date.now()}`,
            kitId,
            type: 'shock_event',
            message: `Logged shock event (${newShock.magnitude} g).`,
            severity: 'warning',
            ts: Timestamp.now(),
          }
          setRemoteAlerts((r) => [a, ...r].slice(0, 40))
        }

        return next
      })
    }, 2000)

    return () => clearInterval(id)
  }, [demoMode, kitId])

  const derived = useMemo(() => buildDerivedAlerts(kit, kitId), [kit, kitId])
  const alerts = useMemo(() => {
    const seen = new Set<string>()
    const list: AlertItem[] = []
    for (const a of [...derived, ...remoteAlerts]) {
      const key = `${a.type}:${a.message.slice(0, 48)}`
      if (seen.has(key)) continue
      seen.add(key)
      list.push(a)
    }
    return list.sort((a, b) => b.ts.seconds - a.ts.seconds)
  }, [derived, remoteAlerts])

  const delivery = kit.deliveryPoint
  const arrivedAuto = useMemo(() => {
    if (!delivery) return false
    const d = distanceMeters(kit.gps, delivery)
    return d <= delivery.radiusM
  }, [kit.gps, delivery])

  const sendMessage = useCallback(
    async (text: string, role: ChatMessage['role'], from: string) => {
      if (!text.trim()) return
      if (demoMode) {
        const m: ChatMessage = {
          id: `local-${Date.now()}`,
          from,
          fromRole: role,
          role,
          text: text.trim(),
          ts: Timestamp.now(),
        }
        setMessages((prev) => [...prev, m])
        return
      }
      const db = getDb()
      if (!db) return
      await addDoc(collection(db, 'kits', kitId, 'messages'), {
        from,
        fromRole: role,
        role,
        text: text.trim(),
        ts: serverTimestamp(),
      })
    },
    [demoMode, kitId],
  )

  const confirmReceiver = useCallback(async () => {
    const ts = Timestamp.now()
    if (demoMode) {
      setFsKit((k) => ({ ...k, receiverConfirmedAt: ts }))
      return
    }
    const db = getDb()
    if (!db) return
    await updateDoc(doc(db, 'kits', kitId), {
      receiverConfirmedAt: serverTimestamp(),
    })
  }, [demoMode, kitId])

  const arrivedLock = useRef(false)

  const markArrivedIfNeeded = useCallback(async () => {
    if (!arrivedAuto || arrivedLock.current) return
    arrivedLock.current = true
    if (demoMode) {
      setFsKit((k) => ({
        ...k,
        arrivedAutoAt: k.arrivedAutoAt ?? Timestamp.now(),
      }))
      return
    }
    const db = getDb()
    if (!db) return
    await updateDoc(doc(db, 'kits', kitId), {
      arrivedAutoAt: serverTimestamp(),
    })
  }, [arrivedAuto, demoMode, kitId])

  useEffect(() => {
    if (!arrivedAuto) {
      arrivedLock.current = false
      return
    }
    queueMicrotask(() => void markArrivedIfNeeded())
  }, [arrivedAuto, markArrivedIfNeeded])

  return {
    kit,
    readings,
    alerts,
    messages,
    loading,
    error,
    demoMode,
    arrivedAuto,
    sendMessage,
    confirmReceiver,
    rtdbConnected,
  }
}

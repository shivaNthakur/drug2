import { useEffect, useRef, useState } from 'react'
import { ref, onValue } from 'firebase/database'
import { getRtdb, isRtdbConfigured } from '../lib/firebase'
import { RTDB_DEFAULT_LIVE_PATH } from '../config/rtdb'

export type RtdbLiveSnapshot = {
  temperature: number
  humidity: number
  acceleration: number
  jerk: number
  box_open: number
  timestamp: number
}

function parseLive(val: unknown): RtdbLiveSnapshot | null {
  if (!val || typeof val !== 'object') return null
  const o = val as Record<string, unknown>
  return {
    temperature: typeof o.temperature === 'number' ? o.temperature : -1,
    humidity: typeof o.humidity === 'number' ? o.humidity : -1,
    acceleration: typeof o.acceleration === 'number' ? o.acceleration : 0,
    jerk: typeof o.jerk === 'number' ? o.jerk : 0,
    box_open: typeof o.box_open === 'number' ? o.box_open : 0,
    timestamp: typeof o.timestamp === 'number' ? o.timestamp : 0,
  }
}

/**
 * Subscribes to ESP32 Firebase Realtime Database live node (see arduino/sensor.ino).
 */
export function useRtdbLive(
  enabled: boolean,
  livePath: string = RTDB_DEFAULT_LIVE_PATH,
) {
  const [live, setLive] = useState<RtdbLiveSnapshot | null>(null)
  const [connected, setConnected] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const lastMs = useRef(0)

  useEffect(() => {
    if (!enabled || !isRtdbConfigured()) {
      setLive(null)
      setConnected(false)
      return
    }
    const db = getRtdb()
    if (!db) return

    const r = ref(db, livePath.replace(/^\//, ''))
    const off = onValue(
      r,
      (snap) => {
        const v = parseLive(snap.val())
        lastMs.current = Date.now()
        setConnected(true)
        setError(null)
        setLive(v)
      },
      (err) => {
        setError(err.message)
        setConnected(false)
      },
    )

    return () => {
      off()
    }
  }, [enabled, livePath])

  const fresh = Date.now() - lastMs.current < 12000

  return { live, connected: connected && fresh, error, lastUpdateMs: lastMs.current }
}

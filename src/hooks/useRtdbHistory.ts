import { useEffect, useState } from 'react'
import { ref, query, limitToLast, onValue } from 'firebase/database'
import { Timestamp } from 'firebase/firestore'
import { getRtdb, isRtdbConfigured } from '../lib/firebase'
import { RTDB_DEFAULT_HISTORY_PATH } from '../config/rtdb'
import type { ReadingPoint } from '../types/models'
import { MPU_RAW_PER_G } from '../constants/thresholds'
import { pushIdToUnixMillis } from '../utils/firebasePushId'

function refPathFromConfig(path: string): string {
  return path.replace(/^\//, '')
}

function parseHistoryChild(
  id: string,
  val: unknown,
  voltageFallback: number,
): ReadingPoint | null {
  if (!val || typeof val !== 'object') return null
  const o = val as Record<string, unknown>
  const temp = typeof o.temperature === 'number' ? o.temperature : NaN
  const hum = typeof o.humidity === 'number' ? o.humidity : NaN
  const accel = typeof o.acceleration === 'number' ? o.acceleration : 0
  if (Number.isNaN(temp) || Number.isNaN(hum)) return null
  const shockG = MPU_RAW_PER_G > 0 ? accel / MPU_RAW_PER_G : 0
  return {
    id: `rtdb-${id}`,
    ts: Timestamp.fromMillis(pushIdToUnixMillis(id)),
    temperatureC: temp >= 0 ? temp : 0,
    humidityPct: hum >= 0 ? hum : 0,
    voltageV: voltageFallback,
    shockMagnitude: shockG,
  }
}

/**
 * Last N samples from ESP32 RTDB history (arduino pushJSON loop).
 */
export function useRtdbHistory(
  enabled: boolean,
  historyPath: string = RTDB_DEFAULT_HISTORY_PATH,
  limit = 200,
  voltageFallback = 3.95,
) {
  const [readings, setReadings] = useState<ReadingPoint[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!enabled || !isRtdbConfigured()) {
      setReadings([])
      return
    }
    const db = getRtdb()
    if (!db) return

    const base = ref(db, refPathFromConfig(historyPath))
    const q = query(base, limitToLast(limit))

    const off = onValue(
      q,
      (snap) => {
        const rows: ReadingPoint[] = []
        snap.forEach((child) => {
          const row = parseHistoryChild(child.key ?? '', child.val(), voltageFallback)
          if (row) rows.push(row)
        })
        rows.sort((a, b) => a.ts.seconds - b.ts.seconds)
        setError(null)
        setReadings(rows)
      },
      (err) => setError(err.message),
    )

    return () => off()
  }, [enabled, historyPath, limit, voltageFallback])

  return { readings, error }
}

import { useCallback } from 'react'
import { addDoc, collection, query, where, getDocs, Timestamp } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { TaskReport, AlertItem, ReadingPoint as ReadingData } from '../types/models'
import {
  HUMIDITY_MAX_PCT,
  HUMIDITY_MIN_PCT,
  SHOCK_CRITICAL_G,
  TEMP_ALERT_HIGH_C,
  TEMP_FAN_ON_C,
} from '../constants/thresholds'

export function useReportGeneration() {
  const generateTaskReport = useCallback(
    async (
      taskId: string,
      kitId: string,
      driverId: string,
      supervisorId: string,
      readings: ReadingData[],
      alerts: AlertItem[],
    ): Promise<TaskReport | null> => {
      const db = getDb()
      if (!db) return null

      try {
        // Analyze readings for irregularities
        const summary = {
          startTime: readings[0]?.ts || Timestamp.now(),
          endTime: readings[readings.length - 1]?.ts || Timestamp.now(),
          duration: 0,
          distance: 0,
          tempBreach: 0,
          humidityBreach: 0,
          shockEvents: 0,
          tamperAlerts: 0,
        }

        if (readings.length > 1) {
          summary.duration =
            (readings[readings.length - 1].ts.seconds - readings[0].ts.seconds) / 60 // minutes
        }

        // Count breaches (thresholds match ESP / SOP table in `constants/thresholds`)
        const tempBreaches = readings.filter((r) => r.temperatureC >= TEMP_FAN_ON_C)
        const tempCritical = readings.filter((r) => r.temperatureC > TEMP_ALERT_HIGH_C)
        const humidityBreaches = readings.filter(
          (r) => r.humidityPct < HUMIDITY_MIN_PCT || r.humidityPct > HUMIDITY_MAX_PCT,
        )
        const shockEvents = readings.filter(
          (r) => (r.shockMagnitude ?? 0) >= SHOCK_CRITICAL_G,
        )

        summary.tempBreach = tempBreaches.length
        summary.humidityBreach = humidityBreaches.length
        summary.shockEvents = shockEvents.length
        summary.tamperAlerts = alerts.filter((a) => a.type === 'tamper').length

        // Build irregularities array
        const irregularities = []

        if (summary.tempBreach > 0) {
          irregularities.push({
            type: 'temperature_breach',
            count: summary.tempBreach,
            firstOccurrence: tempBreaches[0].ts,
            lastOccurrence: tempBreaches[tempBreaches.length - 1].ts,
            description: `Temperature at/above ${TEMP_FAN_ON_C}°C in ${summary.tempBreach} samples (${tempCritical.length} above ${TEMP_ALERT_HIGH_C}°C critical).`,
          })
        }

        if (summary.humidityBreach > 0) {
          irregularities.push({
            type: 'humidity_breach',
            count: summary.humidityBreach,
            firstOccurrence: humidityBreaches[0].ts,
            lastOccurrence: humidityBreaches[humidityBreaches.length - 1].ts,
            description: `Humidity outside ${HUMIDITY_MIN_PCT}–${HUMIDITY_MAX_PCT}% band: ${summary.humidityBreach} occurrences`,
          })
        }

        if (summary.shockEvents > 0) {
          irregularities.push({
            type: 'shock_events',
            count: summary.shockEvents,
            firstOccurrence: shockEvents[0].ts,
            lastOccurrence: shockEvents[shockEvents.length - 1].ts,
            description: `Shock/impact at or above ${SHOCK_CRITICAL_G} g: ${summary.shockEvents} occurrences`,
          })
        }

        const recommendations = []
        if (summary.tempBreach > 0) {
          recommendations.push('Improve cooling system efficiency or increase cooling capacity')
        }
        if (summary.humidityBreach > 0) {
          recommendations.push('Enhance desiccant system or improve container sealing')
        }
        if (summary.shockEvents > 0) {
          recommendations.push('Use better shock absorption packaging or drive more carefully')
        }
        if (alerts.filter((a) => a.severity === 'critical').length > 0) {
          recommendations.push('Review route for hazards or vehicle maintenance issues')
        }

        const report: TaskReport = {
          id: `report-${taskId}-${Date.now()}`,
          taskId,
          kitId,
          driverId,
          supervisorId,
          generatedAt: Timestamp.now(),
          summary,
          irregularities: irregularities as any,
          recommendations,
          alerts: alerts.filter((a) => a.taskId === taskId || a.kitId === kitId),
          readings,
        }

        // Store report in Firebase
        if (db) {
          await addDoc(collection(db, 'reports'), report)
        }

        return report
      } catch (err) {
        console.error('Error generating report:', err)
        return null
      }
    },
    [],
  )

  const getTaskReports = useCallback(
    async (taskId: string): Promise<TaskReport[]> => {
      const db = getDb()
      if (!db) return []

      try {
        const q = query(collection(db, 'reports'), where('taskId', '==', taskId))
        const snapshot = await getDocs(q)
        return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as TaskReport)
      } catch (err) {
        console.error('Error fetching reports:', err)
        return []
      }
    },
    [],
  )

  const getReportsSummary = useCallback(
    async (driverId?: string, supervisorId?: string): Promise<TaskReport[]> => {
      const db = getDb()
      if (!db) return []

      try {
        const field = driverId ? 'driverId' : supervisorId ? 'supervisorId' : null
        const value = driverId || supervisorId
        if (!field || !value) return []

        const q = query(collection(db, 'reports'), where(field, '==', value))
        const snapshot = await getDocs(q)
        return snapshot.docs.map((d) => ({ ...d.data(), id: d.id }) as TaskReport)
      } catch (err) {
        console.error('Error fetching reports:', err)
        return []
      }
    },
    [],
  )

  return {
    generateTaskReport,
    getTaskReports,
    getReportsSummary,
  }
}

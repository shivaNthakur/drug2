import { useEffect, useState } from 'react'
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { GpsPoint } from '../types/models'
import './GpsSimulationPanel.css'

type Role = 'driver' | 'supervisor'

type Props = {
  kitId: string
  role: Role
  /** Supervisor read-only: show last known position from kit / Firestore. */
  liveGps?: GpsPoint
}

export function GpsSimulationPanel({ kitId, role, liveGps }: Props) {
  const [currentGps, setCurrentGps] = useState<GpsPoint>({
    lat: 28.7041,
    lng: 77.1025,
    speedKmh: 0,
    heading: 0,
  })
  const [mode, setMode] = useState<'manual' | 'device'>('manual')
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    if (role !== 'driver' || mode !== 'device') return
    if (!navigator.geolocation) return

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, heading, speed } = position.coords
        setCurrentGps({
          lat: latitude,
          lng: longitude,
          speedKmh: speed != null ? Math.round(speed * 3.6) : 0,
          heading: heading ?? 0,
        })
      },
      (err) => console.error('Geolocation:', err),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 },
    )

    return () => navigator.geolocation.clearWatch(watchId)
  }, [role, mode])

  const updateGpsData = async () => {
    const db = getDb()
    if (!db) {
      alert('Firebase not configured')
      return
    }

    try {
      setIsUpdating(true)
      const kitRef = doc(db, 'kits', kitId)
      await updateDoc(kitRef, {
        gps: currentGps,
        updatedAt: serverTimestamp(),
      })
    } catch (err) {
      alert('Error updating GPS: ' + (err instanceof Error ? err.message : 'Unknown'))
    } finally {
      setIsUpdating(false)
    }
  }

  const handleManualUpdate = (field: keyof GpsPoint, value: number) => {
    setCurrentGps((prev) => ({
      ...prev,
      [field]: value,
    }))
  }

  if (role === 'supervisor') {
    const g = liveGps ?? { lat: 0, lng: 0, speedKmh: 0, heading: 0 }
    return (
      <div className="gps-panel read-only supervisor-gps-readout">
        <div className="panel-header">
          <h3>Live vehicle position</h3>
          <p className="muted small">
            Shown only on supervisor console. The driver publishes coordinates from their phone
            (driver portal). Supervisor reads <code>kits/{kitId}/gps</code> on the kit document.
          </p>
        </div>
        <div className="location-display">
          <p>
            <strong>Latitude:</strong> {g.lat.toFixed(5)}°
          </p>
          <p>
            <strong>Longitude:</strong> {g.lng.toFixed(5)}°
          </p>
          <p>
            <strong>Speed:</strong>{' '}
            {g.speedKmh != null ? `${g.speedKmh} km/h` : '—'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="gps-panel">
      <div className="panel-header">
        <h3>Kit GPS — handset relay</h3>
        <p className="muted small">
          Your phone fills the same <code>gps</code> fields as an on-kit GNSS module. Push to
          Firebase — supervisors see <strong>live kit position</strong> on their map.
        </p>
      </div>

      <div className="gps-controls">
        <div className="control-group">
          <h4>Location source</h4>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                checked={mode === 'manual'}
                onChange={() => setMode('manual')}
              />
              <span>Manual</span>
            </label>
            <label>
              <input
                type="radio"
                checked={mode === 'device'}
                onChange={() => setMode('device')}
              />
              <span>Device GPS</span>
            </label>
          </div>
        </div>

        {mode === 'manual' && (
          <div className="control-group">
            <h4>Coordinates</h4>
            <div className="coordinate-inputs">
              <div>
                <label htmlFor="lat">Latitude</label>
                <input
                  id="lat"
                  type="number"
                  step="0.0001"
                  value={currentGps.lat}
                  onChange={(e) => handleManualUpdate('lat', parseFloat(e.target.value))}
                />
              </div>
              <div>
                <label htmlFor="lng">Longitude</label>
                <input
                  id="lng"
                  type="number"
                  step="0.0001"
                  value={currentGps.lng}
                  onChange={(e) => handleManualUpdate('lng', parseFloat(e.target.value))}
                />
              </div>
            </div>
          </div>
        )}

        <div className="control-group">
          <h4>Optional</h4>
          <div className="coordinate-inputs">
            <div>
              <label htmlFor="speed">Speed (km/h)</label>
              <input
                id="speed"
                type="number"
                step="0.1"
                value={currentGps.speedKmh ?? 0}
                onChange={(e) => handleManualUpdate('speedKmh', parseFloat(e.target.value))}
              />
            </div>
            <div>
              <label htmlFor="heading">Heading (°)</label>
              <input
                id="heading"
                type="number"
                step="1"
                value={currentGps.heading ?? 0}
                onChange={(e) => handleManualUpdate('heading', parseFloat(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="current-location">
          <h4>Will send</h4>
          <div className="location-display">
            <p>
              <strong>Lat</strong> {currentGps.lat.toFixed(5)} · <strong>Lng</strong>{' '}
              {currentGps.lng.toFixed(5)}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void updateGpsData()}
          disabled={isUpdating}
          className="update-button"
        >
          {isUpdating ? 'Updating…' : 'Push location to Firebase'}
        </button>
      </div>
    </div>
  )
}

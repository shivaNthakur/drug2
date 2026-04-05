import { useState } from 'react'
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { GpsPoint } from '../types/models'

type Props = {
  kitId: string
  initialRoute: GpsPoint[]
  initialRadiusM: number
  destLat: number
  destLng: number
}

export function RouteEditorPanel({
  kitId,
  initialRoute,
  initialRadiusM,
  destLat,
  destLng,
}: Props) {
  const [lat, setLat] = useState('')
  const [lng, setLng] = useState('')
  const [radiusM, setRadiusM] = useState(initialRadiusM)
  const [route, setRoute] = useState<GpsPoint[]>(initialRoute)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)

  const addPoint = () => {
    const la = parseFloat(lat)
    const lo = parseFloat(lng)
    if (Number.isNaN(la) || Number.isNaN(lo)) {
      setMsg('Enter valid latitude and longitude')
      return
    }
    setRoute((r) => [...r, { lat: la, lng: lo }])
    setLat('')
    setLng('')
    setMsg(null)
  }

  const removeLast = () => setRoute((r) => r.slice(0, -1))

  const save = async () => {
    const db = getDb()
    if (!db) {
      setMsg('Firestore not configured')
      return
    }
    setBusy(true)
    setMsg(null)
    try {
      await updateDoc(doc(db, 'kits', kitId), {
        plannedRoute: route,
        deliveryPoint: {
          lat: destLat,
          lng: destLng,
          radiusM: radiusM,
        },
        updatedAt: serverTimestamp(),
      })
      setMsg('Saved planned corridor & geofence to kit document.')
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Save failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="panel route-editor">
      <h3>Planned corridor (supervisor)</h3>
      <p className="muted small">
        Define the purple path on the map. Driver devices do not see this polyline — only live
        coordinates they push.
      </p>

      <div className="route-waypoints">
        <p className="muted small">{route.length} waypoint(s)</p>
        <ul className="waypoint-list">
          {route.map((p, i) => (
            <li key={`${p.lat}-${p.lng}-${i}`}>
              {i + 1}. {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
            </li>
          ))}
        </ul>
      </div>

      <div className="form-row route-add">
        <input
          className="input"
          type="number"
          step="any"
          placeholder="Lat"
          value={lat}
          onChange={(e) => setLat(e.target.value)}
        />
        <input
          className="input"
          type="number"
          step="any"
          placeholder="Lng"
          value={lng}
          onChange={(e) => setLng(e.target.value)}
        />
        <button type="button" className="btn secondary" onClick={addPoint}>
          Add waypoint
        </button>
        <button type="button" className="btn secondary" onClick={removeLast}>
          Undo last
        </button>
      </div>

      <div className="form-group">
        <label htmlFor="geoR">Delivery geofence radius (m)</label>
        <input
          id="geoR"
          className="input"
          type="number"
          min={50}
          step={10}
          value={radiusM}
          onChange={(e) => setRadiusM(Number(e.target.value))}
        />
      </div>

      <button type="button" className="btn primary" disabled={busy} onClick={() => void save()}>
        {busy ? 'Saving…' : 'Save route to Firebase'}
      </button>
      {msg && <p className="small muted mt-8">{msg}</p>}
    </div>
  )
}

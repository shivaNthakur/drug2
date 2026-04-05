import { useEffect, useState } from 'react'
import { doc, setDoc, serverTimestamp } from 'firebase/firestore'
import { useTaskManagement } from '../hooks/useTaskManagement'
import { useDrivers } from '../hooks/useDrivers'
import { getDb } from '../lib/firebase'
import type { GpsPoint } from '../types/models'
import './TaskAssignmentPanel.css'

interface TaskAssignmentPanelProps {
  supervisorId: string
  defaultKitId?: string
}

export function TaskAssignmentPanel({ supervisorId, defaultKitId = 'default' }: TaskAssignmentPanelProps) {
  const { createTask, loading, error } = useTaskManagement()
  const drivers = useDrivers(true)
  const [driverId, setDriverId] = useState('')

  const [formData, setFormData] = useState({
    kitId: defaultKitId,
    shipmentId: '',
    shipmentType: 'pharmaceutical',
    description: '',
    priority: 'medium' as const,
    originLat: 28.7041,
    originLng: 77.1025,
    originAddress: 'warehouse',
    destLat: 28.6139,
    destLng: 77.209,
    destAddress: 'hospital',
    minTemp: 2,
    maxTemp: 8,
    minHumidity: 30,
    maxHumidity: 70,
    notes: '',
  })

  useEffect(() => {
    setFormData((prev) => ({ ...prev, kitId: defaultKitId }))
  }, [defaultKitId])

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'kitId' || name === 'shipmentId' || name === 'description' || name === 'notes' || name === 'originAddress' || name === 'destAddress' || name === 'shipmentType' || name === 'priority'
        ? value
        : Number(value),
    }))
  }

  const resetForm = () => {
    setFormData({
      kitId: defaultKitId,
      shipmentId: '',
      shipmentType: 'pharmaceutical',
      description: '',
      priority: 'medium',
      originLat: 28.7041,
      originLng: 77.1025,
      originAddress: 'warehouse',
      destLat: 28.6139,
      destLng: 77.209,
      destAddress: 'hospital',
      minTemp: 2,
      maxTemp: 8,
      minHumidity: 30,
      maxHumidity: 70,
      notes: '',
    })
    setDriverId('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!driverId) {
      alert('Select a driver (register driver accounts first).')
      return
    }

    try {
      const origin: GpsPoint & { address?: string } = {
        lat: formData.originLat,
        lng: formData.originLng,
        address: formData.originAddress,
      }

      const destination: GpsPoint & { address?: string } = {
        lat: formData.destLat,
        lng: formData.destLng,
        address: formData.destAddress,
      }

      const taskId = await createTask({
        shipmentId: formData.shipmentId,
        driverId,
        supervisorId,
        kitId: formData.kitId,
        origin,
        destination,
        status: 'assigned',
        shipmentType: formData.shipmentType,
        description: formData.description,
        priority: formData.priority as 'low' | 'medium' | 'high' | 'critical',
        requiredTemp: {
          min: formData.minTemp,
          max: formData.maxTemp,
        },
        requiredHumidity: {
          min: formData.minHumidity,
          max: formData.maxHumidity,
        },
        notes: formData.notes,
      })

      if (taskId) {
        const db = getDb()
        if (db) {
          const midLat = (formData.originLat + formData.destLat) / 2
          const midLng = (formData.originLng + formData.destLng) / 2
          const plannedRoute = [
            { lat: formData.originLat, lng: formData.originLng },
            { lat: midLat, lng: midLng },
            { lat: formData.destLat, lng: formData.destLng },
          ]
          await setDoc(
            doc(db, 'kits', formData.kitId),
            {
              kitLabel: `Kit ${formData.kitId}`,
              plannedRoute,
              deliveryPoint: {
                lat: formData.destLat,
                lng: formData.destLng,
                radiusM: 400,
              },
              taskId,
              driverId,
              shipmentType: formData.shipmentType,
              updatedAt: serverTimestamp(),
            },
            { merge: true },
          )
        }

        alert(`Task created: ${taskId}. Kit ${formData.kitId} updated with corridor + geofence.`)
        resetForm()
      }
    } catch (err) {
      console.error('Failed to create task:', err)
    }
  }

  return (
    <div className="task-assignment-panel">
      <div className="panel-header">
        <h2>Assign delivery task</h2>
        <p className="muted small">
          Links shipment, driver UID, and kit document. Corridor is written to Firestore for the
          supervisor map.
        </p>
      </div>

      {error && <div className="error-banner">{error}</div>}

      <form onSubmit={handleSubmit} className="task-form">
        <fieldset>
          <legend>Assignment</legend>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="driverId">Driver *</label>
              <select
                id="driverId"
                value={driverId}
                onChange={(e) => setDriverId(e.target.value)}
                required
              >
                <option value="">Select driver…</option>
                {drivers.map((d) => (
                  <option key={d.uid} value={d.uid}>
                    {d.name} ({d.uid})
                  </option>
                ))}
              </select>
              {drivers.length === 0 && (
                <p className="muted small">No drivers in Firestore — register as Driver first.</p>
              )}
            </div>
            <div className="form-group">
              <label htmlFor="kitId">Kit ID *</label>
              <input
                id="kitId"
                name="kitId"
                type="text"
                value={formData.kitId}
                onChange={handleInputChange}
                required
                placeholder="default / container_1"
              />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Shipment Details</legend>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="shipmentId">Shipment ID *</label>
              <input
                id="shipmentId"
                name="shipmentId"
                type="text"
                value={formData.shipmentId}
                onChange={handleInputChange}
                required
                placeholder="e.g., SHP-2026-001"
              />
            </div>

            <div className="form-group">
              <label htmlFor="shipmentType">Type *</label>
              <select
                id="shipmentType"
                name="shipmentType"
                value={formData.shipmentType}
                onChange={handleInputChange}
              >
                <option value="pharmaceutical">Pharmaceutical</option>
                <option value="vaccine">Vaccine</option>
                <option value="blood">Blood Products</option>
                <option value="organ">Organ/Tissue</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="priority">Priority *</label>
              <select name="priority" value={formData.priority} onChange={handleInputChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Enter shipment details"
              rows={3}
            />
          </div>
        </fieldset>

        <fieldset>
          <legend>Route Information</legend>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="originAddress">Origin Address *</label>
              <input
                id="originAddress"
                name="originAddress"
                type="text"
                value={formData.originAddress}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="destAddress">Destination Address *</label>
              <input
                id="destAddress"
                name="destAddress"
                type="text"
                value={formData.destAddress}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="originLat">Origin Latitude *</label>
              <input
                id="originLat"
                name="originLat"
                type="number"
                step="0.0001"
                value={formData.originLat}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="originLng">Origin Longitude *</label>
              <input
                id="originLng"
                name="originLng"
                type="number"
                step="0.0001"
                value={formData.originLng}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="destLat">Dest Latitude *</label>
              <input
                id="destLat"
                name="destLat"
                type="number"
                step="0.0001"
                value={formData.destLat}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="destLng">Dest Longitude *</label>
              <input
                id="destLng"
                name="destLng"
                type="number"
                step="0.0001"
                value={formData.destLng}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>
        </fieldset>

        <fieldset>
          <legend>Environmental Constraints</legend>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="minTemp">Min Temperature (°C) *</label>
              <input
                id="minTemp"
                name="minTemp"
                type="number"
                step="0.1"
                value={formData.minTemp}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="maxTemp">Max Temperature (°C) *</label>
              <input
                id="maxTemp"
                name="maxTemp"
                type="number"
                step="0.1"
                value={formData.maxTemp}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="minHumidity">Min Humidity (%) *</label>
              <input
                id="minHumidity"
                name="minHumidity"
                type="number"
                step="1"
                value={formData.minHumidity}
                onChange={handleInputChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="maxHumidity">Max Humidity (%) *</label>
              <input
                id="maxHumidity"
                name="maxHumidity"
                type="number"
                step="1"
                value={formData.maxHumidity}
                onChange={handleInputChange}
                required
              />
            </div>
          </div>
        </fieldset>

        <div className="form-group">
          <label htmlFor="notes">Additional Notes</label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Any special instructions for the driver"
            rows={2}
          />
        </div>

        <button type="submit" disabled={loading} className="submit-button">
          {loading ? 'Creating Task...' : 'Create & Assign Task'}
        </button>
      </form>
    </div>
  )
}

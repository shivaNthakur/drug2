import type { Timestamp } from 'firebase/firestore'

export type GpsPoint = {
  lat: number
  lng: number
  speedKmh?: number
  heading?: number
}

export type UserRole = 'driver' | 'supervisor' | 'admin'

// User types
export type User = {
  uid: string
  email: string
  name: string
  role: UserRole
  phone?: string
  createdAt: Timestamp
  lastLogin?: Timestamp
}

export type Driver = User & {
  role: 'driver'
  vehicleId?: string
  licenseNumber?: string
  licenseExpiry?: Timestamp
}

export type Supervisor = User & {
  role: 'supervisor'
  teamSize?: number
  driversAssigned?: string[]
}

// Task & Shipment types
export type DeliveryTask = {
  id: string
  shipmentId: string
  driverId: string
  supervisorId: string
  kitId: string
  origin: GpsPoint & { address?: string }
  destination: GpsPoint & { address?: string }
  status: 'assigned' | 'in-transit' | 'delivered' | 'failed' | 'completed'
  shipmentType: string
  description?: string
  priority: 'low' | 'medium' | 'high' | 'critical'
  createdAt: Timestamp
  startedAt?: Timestamp
  deliveredAt?: Timestamp
  requiredTemp?: { min: number; max: number }
  requiredHumidity?: { min: number; max: number }
  notes?: string
  irregularities?: string[]
}

export type KitTelemetry = {
  kitLabel: string
  kitId?: string
  taskId?: string
  driverId?: string
  /** Cargo category for competition / ops display */
  shipmentType?: string
  createdAt?: Timestamp | null
  temperatureC: number
  humidityPct: number
  voltageV: number
  fanOn: boolean
  doorLocked: boolean
  coolingActive: boolean
  /** ESP32 lock / comms module — set false if MQTT heartbeat lost */
  espLockOnline?: boolean
  /** ESP32 sensors module */
  espSensorOnline?: boolean
  gps: GpsPoint
  shockMagnitude: number
  shockDetected: boolean
  plannedRoute?: GpsPoint[]
  deliveryPoint?: { lat: number; lng: number; radiusM: number }
  onRoute: boolean
  unplannedStop: boolean
  tamperAlert: boolean
  stoppedAtUnplanned: boolean
  driverSupervisorChannelOpen: boolean
  arrivedAutoAt?: Timestamp | null
  receiverConfirmedAt?: Timestamp | null
  updatedAt?: Timestamp | null
}

export type ReadingPoint = {
  id: string
  ts: Timestamp
  temperatureC: number
  humidityPct: number
  voltageV: number
  shockMagnitude?: number
  accelerometer?: { x: number; y: number; z: number }
  gyroscope?: { x: number; y: number; z: number }
  door?: boolean
}

export type AlertItem = {
  id: string
  kitId: string
  taskId?: string
  driverId?: string
  type: string
  message: string
  severity: 'info' | 'warning' | 'critical'
  ts: Timestamp
  acknowledged?: boolean
  gpsLocation?: GpsPoint
}

export type ChatMessage = {
  id: string
  taskId?: string
  kitId?: string
  from: string
  fromRole: UserRole
  to?: string
  role: 'driver' | 'supervisor'
  text: string
  ts: Timestamp
  read?: boolean
}

export type ShockEvent = {
  id: string
  ts: Timestamp
  magnitude: number
  location?: GpsPoint
  note?: string
}

export type TaskReport = {
  id: string
  taskId: string
  kitId: string
  driverId: string
  supervisorId: string
  generatedAt: Timestamp
  summary: {
    startTime: Timestamp
    endTime?: Timestamp
    duration?: number
    distance?: number
    tempBreach?: number
    humidityBreach?: number
    shockEvents?: number
    tamperAlerts?: number
  }
  irregularities: Array<{
    type: string
    count: number
    firstOccurrence: Timestamp
    lastOccurrence: Timestamp
    description: string
  }>
  recommendations: string[]
  alerts: AlertItem[]
  readings: ReadingPoint[]
}

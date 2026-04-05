import { Timestamp } from 'firebase/firestore'
import type { KitTelemetry } from '../types/models'

export function defaultKitTelemetry(kitLabel = 'Cold chain kit'): KitTelemetry {
  return {
    kitLabel,
    shipmentType: 'Pharmaceutical cold chain',
    createdAt: Timestamp.now(),
    espLockOnline: true,
    espSensorOnline: true,
    temperatureC: 4,
    humidityPct: 50,
    voltageV: 3.95,
    fanOn: false,
    doorLocked: true,
    coolingActive: false,
    gps: { lat: 28.6139, lng: 77.209, speedKmh: 0, heading: 0 },
    shockMagnitude: 0,
    shockDetected: false,
    plannedRoute: [
      { lat: 28.6, lng: 77.18 },
      { lat: 28.605, lng: 77.195 },
      { lat: 28.61, lng: 77.205 },
      { lat: 28.615, lng: 77.215 },
      { lat: 28.62, lng: 77.22 },
    ],
    deliveryPoint: { lat: 28.62, lng: 77.22, radiusM: 400 },
    onRoute: true,
    unplannedStop: false,
    tamperAlert: false,
    stoppedAtUnplanned: false,
    driverSupervisorChannelOpen: true,
    arrivedAutoAt: null,
    receiverConfirmedAt: null,
    updatedAt: Timestamp.now(),
  }
}

import { getDb } from '../lib/firebase'
import { setDoc, doc, collection, addDoc, Timestamp } from 'firebase/firestore'
import type { Driver, Supervisor, DeliveryTask, KitTelemetry } from '../types/models'

/**
 * Initialize demo users in Firebase
 * Call this once to set up test accounts
 */
export async function initializeDemoUsers() {
  const db = getDb()
  if (!db) {
    console.error('Firebase not configured')
    return
  }

  try {
    // Create demo driver
    const driver: Driver = {
      uid: 'driver1',
      email: 'driver@example.com',
      name: 'John Driver',
      role: 'driver',
      phone: '+91-9876543210',
      licenseNumber: 'DL-2025-12345',
      licenseExpiry: Timestamp.fromDate(new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)),
      createdAt: Timestamp.now(),
      lastLogin: Timestamp.now(),
    }

    // Create demo supervisor
    const supervisor: Supervisor = {
      uid: 'supervisor1',
      email: 'supervisor@example.com',
      name: 'Jane Supervisor',
      role: 'supervisor',
      phone: '+91-9876543211',
      createdAt: Timestamp.now(),
      lastLogin: Timestamp.now(),
      teamSize: 5,
      driversAssigned: ['driver1'],
    }

    await setDoc(doc(db, 'users', driver.uid), driver)
    await setDoc(doc(db, 'users', supervisor.uid), supervisor)

    console.log('✅ Demo users created successfully')
  } catch (err) {
    console.error('Error initializing demo users:', err)
  }
}

/**
 * Initialize a sample kit document
 */
export async function initializeSampleKit(kitId: string) {
  const db = getDb()
  if (!db) {
    console.error('Firebase not configured')
    return
  }

  try {
    const kitData: KitTelemetry = {
      kitLabel: `Cold Chain Kit ${kitId}`,
      kitId,
      temperatureC: 5.2,
      humidityPct: 45,
      voltageV: 4.2,
      fanOn: false,
      doorLocked: true,
      coolingActive: false,
      espLockOnline: true,
      espSensorOnline: true,
      gps: {
        lat: 28.7041,
        lng: 77.1025,
        speedKmh: 0,
        heading: 0,
      },
      shockMagnitude: 0,
      shockDetected: false,
      plannedRoute: [
        { lat: 28.7041, lng: 77.1025 },
        { lat: 28.6139, lng: 77.209 },
      ],
      deliveryPoint: {
        lat: 28.6139,
        lng: 77.209,
        radiusM: 100,
      },
      onRoute: true,
      unplannedStop: false,
      tamperAlert: false,
      stoppedAtUnplanned: false,
      driverSupervisorChannelOpen: true,
      updatedAt: Timestamp.now(),
    }

    await setDoc(doc(db, 'kits', kitId), kitData)
    console.log(`✅ Sample kit ${kitId} created successfully`)
  } catch (err) {
    console.error('Error initializing kit:', err)
  }
}

/**
 * Add sample reading data
 */
export async function addSampleReading(kitId: string, offset: number = 0) {
  const db = getDb()
  if (!db) return

  try {
    const reading = {
      ts: Timestamp.fromDate(new Date(Date.now() - offset)),
      temperatureC: 4.5 + Math.random() * 2,
      humidityPct: 40 + Math.random() * 20,
      voltageV: 4.1 + Math.random() * 0.1,
      shockMagnitude: Math.random() * 0.5,
    }

    await addDoc(collection(db, 'kits', kitId, 'readings'), reading)
  } catch (err) {
    console.error('Error adding reading:', err)
  }
}

/**
 * Initialize a sample task
 */
export async function initializeSampleTask(
  kitId: string,
  driverId: string,
  supervisorId: string,
) {
  const db = getDb()
  if (!db) return

  try {
    const task: DeliveryTask = {
      id: `task-${Date.now()}`,
      shipmentId: `SHP-${Date.now()}`,
      driverId,
      supervisorId,
      kitId,
      origin: {
        lat: 28.7041,
        lng: 77.1025,
        address: 'Delhi Medical Warehouse',
      },
      destination: {
        lat: 28.6139,
        lng: 77.209,
        address: 'Apollo Hospital Delhi',
      },
      status: 'in-transit',
      shipmentType: 'pharmaceutical',
      description: 'Urgent vaccine shipment - Temperature critical',
      priority: 'critical',
      createdAt: Timestamp.now(),
      startedAt: Timestamp.now(),
      requiredTemp: { min: 2, max: 8 },
      requiredHumidity: { min: 30, max: 70 },
      notes: 'Handle with care - fragile cargo',
    }

    await addDoc(collection(db, 'tasks'), task)
    console.log('✅ Sample task created successfully')
  } catch (err) {
    console.error('Error initializing task:', err)
  }
}

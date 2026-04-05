import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getFirestore, type Firestore } from 'firebase/firestore'
import { getDatabase, type Database } from 'firebase/database'
import {
  getAuth,
  setPersistence,
  browserSessionPersistence,
  browserLocalPersistence,
  type Auth,
} from 'firebase/auth'
import { getAnalytics, isSupported, type Analytics } from 'firebase/analytics'

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
}

export function isFirebaseConfigured(): boolean {
  return Boolean(
    firebaseConfig.apiKey &&
      firebaseConfig.projectId &&
      firebaseConfig.appId,
  )
}

export function isRtdbConfigured(): boolean {
  return Boolean(isFirebaseConfigured() && firebaseConfig.databaseURL)
}

let app: FirebaseApp | null = null
let db: Firestore | null = null
let rtdb: Database | null = null
let auth: Auth | null = null
let analytics: Analytics | null = null

export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseConfigured()) return null
  if (!app) app = initializeApp(firebaseConfig)
  return app
}

export function getDb(): Firestore | null {
  const a = getFirebaseApp()
  if (!a) return null
  if (!db) db = getFirestore(a)
  return db
}

export function getRtdb(): Database | null {
  const a = getFirebaseApp()
  if (!a || !firebaseConfig.databaseURL) return null
  if (!rtdb) rtdb = getDatabase(a)
  return rtdb
}

export function getFirebaseAuth(): Auth | null {
  const a = getFirebaseApp()
  if (!a) return null
  if (!auth) auth = getAuth(a)
  return auth
}

/**
 * Session persistence = each browser tab can sign in as a different user (demo: driver + supervisor).
 * Set VITE_AUTH_SESSION_PER_TAB=false to use default shared login across tabs.
 */
export async function initAuthPersistence(): Promise<void> {
  const a = getFirebaseAuth()
  if (!a) return
  const perTab = import.meta.env.VITE_AUTH_SESSION_PER_TAB !== 'false'
  try {
    await setPersistence(a, perTab ? browserSessionPersistence : browserLocalPersistence)
  } catch (e) {
    console.warn('[firebase] Auth persistence', e)
  }
}

export async function initAnalytics(): Promise<void> {
  const a = getFirebaseApp()
  if (!a || typeof window === 'undefined') return
  const ok = await isSupported().catch(() => false)
  if (ok) analytics = getAnalytics(a)
}

export function getAnalyticsInstance(): Analytics | null {
  return analytics
}

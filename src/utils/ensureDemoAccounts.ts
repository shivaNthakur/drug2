import {
  createUserWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import { doc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore'
import { getFirebaseAuth, getDb, isFirebaseConfigured } from '../lib/firebase'
import type { User, UserRole } from '../types/models'
import { DEMO_DRIVER, DEMO_SUPERVISOR } from '../constants/demoAccounts'

function isEmailInUse(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code: string }).code === 'auth/email-already-in-use'
  )
}

async function ensureAccount(
  email: string,
  password: string,
  name: string,
  role: UserRole,
): Promise<void> {
  const auth = getFirebaseAuth()
  const db = getDb()
  if (!auth || !db) return

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password)
    await updateProfile(cred.user, { displayName: name })
    const user: User = {
      uid: cred.user.uid,
      email,
      name,
      role,
      createdAt: Timestamp.now(),
    }
    await setDoc(doc(db, 'users', cred.user.uid), {
      ...user,
      createdAt: serverTimestamp(),
    })
  } catch (e) {
    if (isEmailInUse(e)) return
    console.warn('[demo seed]', email, e)
  }
}

/**
 * Ensures demo driver + supervisor exist in Firebase Auth + Firestore `users/{uid}`.
 * Signs out afterward so the login form stays logged out.
 */
export async function ensureDemoAccountsSeeded(): Promise<void> {
  if (!isFirebaseConfigured()) return
  const auth = getFirebaseAuth()
  if (!auth) return

  if (import.meta.env.VITE_SEED_DEMO_USERS === 'false') return

  await ensureAccount(
    DEMO_DRIVER.email,
    DEMO_DRIVER.password,
    DEMO_DRIVER.name,
    'driver',
  )
  await ensureAccount(
    DEMO_SUPERVISOR.email,
    DEMO_SUPERVISOR.password,
    DEMO_SUPERVISOR.name,
    'supervisor',
  )

  try {
    await signOut(auth)
  } catch {
    /* ignore */
  }
}

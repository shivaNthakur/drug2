import { createContext, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp, Timestamp } from 'firebase/firestore'
import type { User, UserRole } from '../types/models'
import {
  getDb,
  getFirebaseApp,
  getFirebaseAuth,
  initAuthPersistence,
  isFirebaseConfigured,
} from '../lib/firebase'

interface AuthContextType {
  currentUser: User | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string, role: UserRole) => Promise<void>
  logout: () => Promise<void>
  register: (
    email: string,
    password: string,
    name: string,
    role: UserRole,
    phone?: string,
  ) => Promise<void>
  isDriver: boolean
  isSupervisor: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

async function loadUserProfile(uid: string): Promise<User | null> {
  const db = getDb()
  if (!db) return null
  const snap = await getDoc(doc(db, 'users', uid))
  if (!snap.exists()) return null
  return snap.data() as User
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const app = getFirebaseApp()
    const auth = getFirebaseAuth()
    if (!app || !auth || !isFirebaseConfigured()) {
      const stored = localStorage.getItem('currentUser')
      if (stored) {
        try {
          setCurrentUser(JSON.parse(stored))
        } catch {
          localStorage.removeItem('currentUser')
        }
      }
      setIsLoading(false)
      return
    }

    let cancelled = false
    const clearLoadingSoon = () => {
      if (!cancelled) setIsLoading(false)
    }

    void initAuthPersistence()

    // If Auth or Firestore never resolves (blocked network, thrown error), don't hang forever.
    const watchdog = window.setTimeout(() => {
      console.warn(
        '[auth] Initial session check is taking long — showing login. Check Firestore rules for users/{uid} read.',
      )
      clearLoadingSoon()
    }, 12_000)

    const unsub = onAuthStateChanged(auth, (fu) => {
      if (!fu) {
        window.clearTimeout(watchdog)
        setCurrentUser(null)
        clearLoadingSoon()
        return
      }

      loadUserProfile(fu.uid)
        .then((profile) => {
          if (!cancelled) setCurrentUser(profile)
        })
        .catch((err) => {
          console.error('[auth] Failed to load users/' + fu.uid, err)
          if (!cancelled) setCurrentUser(null)
        })
        .finally(() => {
          window.clearTimeout(watchdog)
          clearLoadingSoon()
        })
    })

    return () => {
      cancelled = true
      window.clearTimeout(watchdog)
      unsub()
    }
  }, [])

  const login = async (email: string, password: string, role: UserRole) => {
    const auth = getFirebaseAuth()
    const db = getDb()
    if (!auth) {
      if (!db) throw new Error('Firebase not configured')
      setIsLoading(true)
      try {
        const userRef = doc(db, 'users', email.split('@')[0])
        const snap = await getDoc(userRef)
        if (snap.exists()) {
          const userData = snap.data() as User
          if (userData.role === role) {
            setCurrentUser(userData)
            localStorage.setItem('currentUser', JSON.stringify(userData))
            return
          }
        }
        throw new Error('Invalid credentials or role mismatch')
      } finally {
        setIsLoading(false)
      }
      return
    }
    if (!db) throw new Error('Firestore not configured')

    setIsLoading(true)
    try {
      await signInWithEmailAndPassword(auth, email, password)
      const uid = auth.currentUser?.uid
      if (!uid) throw new Error('Sign-in failed')
      const profile = await loadUserProfile(uid)
      if (!profile) {
        await signOut(auth)
        throw new Error('User profile missing in Firestore (users/' + uid + ')')
      }
      if (profile.role !== role) {
        await signOut(auth)
        throw new Error(
          `This account is registered as ${profile.role}. Select the matching role to sign in.`,
        )
      }
      setCurrentUser(profile)
      localStorage.removeItem('currentUser')
    } finally {
      setIsLoading(false)
    }
  }

  const logout = async () => {
    const auth = getFirebaseAuth()
    if (auth) await signOut(auth)
    setCurrentUser(null)
    localStorage.removeItem('currentUser')
  }

  const register = async (
    email: string,
    password: string,
    name: string,
    role: UserRole,
    phone?: string,
  ) => {
    const auth = getFirebaseAuth()
    const db = getDb()
    if (!auth || !db) throw new Error('Firebase Auth / Firestore not configured')

    setIsLoading(true)
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password)
      await updateProfile(cred.user, { displayName: name })

      const user: User = {
        uid: cred.user.uid,
        email,
        name,
        role,
        phone,
        createdAt: Timestamp.now(),
      }

      await setDoc(doc(db, 'users', cred.user.uid), {
        ...user,
        createdAt: serverTimestamp(),
      })

      setCurrentUser(user)
      localStorage.removeItem('currentUser')
    } finally {
      setIsLoading(false)
    }
  }

  const value: AuthContextType = {
    currentUser,
    isAuthenticated: !!currentUser,
    isLoading,
    login,
    logout,
    register,
    isDriver: currentUser?.role === 'driver',
    isSupervisor: currentUser?.role === 'supervisor',
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

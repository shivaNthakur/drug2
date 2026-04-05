import { useEffect, useState } from 'react'
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { User } from '../types/models'

/** Registered drivers (`users` with role driver). */
export function useDrivers(enabled: boolean) {
  const [drivers, setDrivers] = useState<User[]>([])

  useEffect(() => {
    if (!enabled) {
      setDrivers([])
      return
    }
    const db = getDb()
    if (!db) return

    const q = query(collection(db, 'users'), where('role', '==', 'driver'))
    const off = onSnapshot(q, (snap) => {
      const rows: User[] = []
      snap.forEach((d) => rows.push(d.data() as User))
      rows.sort((a, b) => a.name.localeCompare(b.name))
      setDrivers(rows)
    })

    return () => off()
  }, [enabled])

  return drivers
}

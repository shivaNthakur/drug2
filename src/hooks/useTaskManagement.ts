import { useCallback, useEffect, useState } from 'react'
import {
  collection,
  addDoc,
  updateDoc,
  doc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore'
import { getDb } from '../lib/firebase'
import type { DeliveryTask } from '../types/models'

export function useTaskManagement() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const createTask = useCallback(
    async (task: Omit<DeliveryTask, 'id' | 'createdAt'>) => {
      const db = getDb()
      if (!db) {
        setError('Firebase not configured')
        return null
      }

      try {
        setLoading(true)
        const docRef = await addDoc(collection(db, 'tasks'), {
          ...task,
          createdAt: serverTimestamp(),
          status: 'assigned',
        })
        return docRef.id
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to create task'
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const updateTask = useCallback(
    async (taskId: string, updates: Partial<DeliveryTask>) => {
      const db = getDb()
      if (!db) {
        setError('Firebase not configured')
        return
      }

      try {
        setLoading(true)
        const taskRef = doc(db, 'tasks', taskId)
        await updateDoc(taskRef, updates)
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to update task'
        setError(msg)
        throw err
      } finally {
        setLoading(false)
      }
    },
    [],
  )

  const getTasksByDriver = useCallback(
    async (driverId: string) => {
      const db = getDb()
      if (!db) {
        setError('Firebase not configured')
        return []
      }

      try {
        const q = query(collection(db, 'tasks'), where('driverId', '==', driverId))
        const snapshot = await getDocs(q)
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryTask))
        return data
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to fetch tasks'
        setError(msg)
        return []
      }
    },
    [],
  )

  const subscribeToDriverTasks = useCallback((driverId: string, onUpdate: (tasks: DeliveryTask[]) => void) => {
    const db = getDb()
    if (!db) {
      setError('Firebase not configured')
      return () => {}
    }

    const q = query(collection(db, 'tasks'), where('driverId', '==', driverId))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryTask))
      onUpdate(data)
    })

    return unsubscribe
  }, [])

  const subscribeToSupervisorTasks = useCallback(
    (supervisorId: string, onUpdate: (tasks: DeliveryTask[]) => void) => {
      const db = getDb()
      if (!db) {
        setError('Firebase not configured')
        return () => {}
      }

      const q = query(collection(db, 'tasks'), where('supervisorId', '==', supervisorId))
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryTask))
        onUpdate(data)
      })

      return unsubscribe
    },
    [],
  )

  return {
    loading,
    error,
    createTask,
    updateTask,
    getTasksByDriver,
    subscribeToDriverTasks,
    subscribeToSupervisorTasks,
  }
}

/** Live task list for the signed-in supervisor. */
export function useSupervisorTasks(supervisorId: string | undefined) {
  const [tasks, setTasks] = useState<DeliveryTask[]>([])

  useEffect(() => {
    if (!supervisorId) {
      setTasks([])
      return
    }
    const db = getDb()
    if (!db) return

    const q = query(collection(db, 'tasks'), where('supervisorId', '==', supervisorId))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryTask))
      setTasks(data)
    })

    return () => unsubscribe()
  }, [supervisorId])

  return tasks
}

/** Tasks assigned to the signed-in driver. */
export function useDriverTasks(driverId: string | undefined) {
  const [tasks, setTasks] = useState<DeliveryTask[]>([])

  useEffect(() => {
    if (!driverId) {
      setTasks([])
      return
    }
    const db = getDb()
    if (!db) return

    const q = query(collection(db, 'tasks'), where('driverId', '==', driverId))
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryTask))
      setTasks(data)
    })

    return () => unsubscribe()
  }, [driverId])

  return tasks
}

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from './AuthContext'
import { useSupervisorTasks, useDriverTasks } from '../hooks/useTaskManagement'
import type { DeliveryTask } from '../types/models'

const DEFAULT_KIT = import.meta.env.VITE_KIT_ID || 'default'

type KitScopeValue = {
  kitId: string
  tasks: DeliveryTask[]
  selectedTaskId: string | null
  setSelectedTaskId: (id: string | null) => void
  selectedTask: DeliveryTask | null
  isSupervisorView: boolean
}

const KitScopeContext = createContext<KitScopeValue | null>(null)

export function KitScopeProvider({ children }: { children: ReactNode }) {
  const { currentUser } = useAuth()
  const isSupervisorView =
    currentUser?.role === 'supervisor' || currentUser?.role === 'admin'

  const supervisorTasks = useSupervisorTasks(
    isSupervisorView ? currentUser?.uid : undefined,
  )
  const driverTasks = useDriverTasks(
    currentUser?.role === 'driver' ? currentUser.uid : undefined,
  )
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

  const tasks = isSupervisorView ? supervisorTasks : driverTasks

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId],
  )

  const kitId = isSupervisorView
    ? selectedTask?.kitId || DEFAULT_KIT
    : selectedTask?.kitId || driverTasks[0]?.kitId || DEFAULT_KIT

  useEffect(() => {
    if (tasks.length === 0) return
    if (selectedTaskId && tasks.some((t) => t.id === selectedTaskId)) return
    setSelectedTaskId(tasks[0]!.id)
  }, [tasks, selectedTaskId])

  const value: KitScopeValue = {
    kitId,
    tasks,
    selectedTaskId,
    setSelectedTaskId,
    selectedTask,
    isSupervisorView,
  }

  return <KitScopeContext.Provider value={value}>{children}</KitScopeContext.Provider>
}

export function useKitScope(): KitScopeValue {
  const ctx = useContext(KitScopeContext)
  if (!ctx) throw new Error('useKitScope must be used within KitScopeProvider')
  return ctx
}

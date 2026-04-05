import { createContext, useContext, type ReactNode } from 'react'
import { useDashboardData } from '../hooks/useDashboardData'

type Telemetry = ReturnType<typeof useDashboardData>

const TelemetryContext = createContext<Telemetry | null>(null)

export function TelemetryProvider({
  kitId,
  children,
}: {
  kitId: string
  children: ReactNode
}) {
  const data = useDashboardData(kitId)
  return <TelemetryContext.Provider value={data}>{children}</TelemetryContext.Provider>
}

export function useTelemetry(): Telemetry {
  const ctx = useContext(TelemetryContext)
  if (!ctx) throw new Error('useTelemetry must be used within TelemetryProvider')
  return ctx
}

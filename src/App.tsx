import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import type { ReactNode } from 'react'
import { AuthProvider, useAuth } from './context/AuthContext'
import { KitScopeProvider, useKitScope } from './context/KitScopeContext'
import { TelemetryProvider } from './context/TelemetryContext'
import { LoginPage } from './components/LoginPage'
import { MedicalShell } from './layout/MedicalShell'
import { HomePage } from './pages/HomePage'
import { DashboardPage } from './pages/DashboardPage'
import { TrackingPage } from './pages/TrackingPage'
import { HistoryPage } from './pages/HistoryPage'
import { AlertsPage } from './pages/AlertsPage'
import { TasksPage } from './pages/TasksPage'
import { ReportPage } from './pages/ReportPage'
import { ChatPage } from './pages/ChatPage'
import { SettingsPage } from './pages/SettingsPage'

function TelemetryBridge({ children }: { children: ReactNode }) {
  const { kitId } = useKitScope()
  return (
    <TelemetryProvider key={kitId} kitId={kitId}>
      {children}
    </TelemetryProvider>
  )
}

function AuthenticatedRoutes() {
  return (
    <KitScopeProvider>
      <TelemetryBridge>
        <Routes>
          <Route path="/" element={<MedicalShell />}>
            <Route index element={<HomePage />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="tracking" element={<TrackingPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="alerts" element={<AlertsPage />} />
            <Route path="tasks" element={<TasksPage />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="report" element={<ReportPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </TelemetryBridge>
    </KitScopeProvider>
  )
}

function AuthenticatedApp() {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="dashboard shell">
        <p className="muted">Loading authentication…</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return (
    <BrowserRouter>
      <AuthenticatedRoutes />
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  )
}

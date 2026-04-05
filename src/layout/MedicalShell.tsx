import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useKitScope } from '../context/KitScopeContext'
import { useTelemetry } from '../context/TelemetryContext'
import { format } from 'date-fns'

const nav = [
  { to: '/', label: 'Home', end: true, supervisorOnly: false },
  { to: '/dashboard', label: 'Dashboard', supervisorOnly: false },
  { to: '/tracking', label: 'GPS Track', supervisorOnly: false },
  { to: '/history', label: 'History', supervisorOnly: false },
  { to: '/alerts', label: 'Alerts', supervisorOnly: false },
  { to: '/tasks', label: 'Tasks', supervisorOnly: false },
  { to: '/chat', label: 'Chat', supervisorOnly: false },
  { to: '/report', label: 'Report', supervisorOnly: true },
  { to: '/settings', label: 'Settings', supervisorOnly: false },
]

export function MedicalShell() {
  const { currentUser, logout } = useAuth()
  const {
    kitId,
    tasks,
    selectedTaskId,
    setSelectedTaskId,
    selectedTask,
    isSupervisorView,
  } = useKitScope()
  const { kit, alerts, rtdbConnected, loading } = useTelemetry()

  const kitOnline = rtdbConnected || (kit.espSensorOnline !== false && !loading)
  const filteredNav = nav.filter((n) => !n.supervisorOnly || isSupervisorView)

  return (
    <div className="cc-app">
      <aside className="cc-sidebar">
        <div className="cc-brand">
          <span className="cc-brand-icon" aria-hidden>
            +
          </span>
          <div>
            <div className="cc-brand-title">ColdChain</div>
            <div className="cc-brand-sub">Drug Transport Monitor</div>
          </div>
        </div>

        <div className={`cc-kit-status ${kitOnline ? 'online' : 'offline'}`}>
          <span className="cc-kit-dot" />
          {kitOnline ? 'Kit online' : 'Kit offline'}
        </div>

        {isSupervisorView && tasks.length > 0 && (
          <div className="cc-task-select">
            <label htmlFor="taskSel">Active delivery</label>
            <select
              id="taskSel"
              value={selectedTaskId ?? ''}
              onChange={(e) => setSelectedTaskId(e.target.value || null)}
            >
              {tasks.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shipmentId} · {t.kitId}
                </option>
              ))}
            </select>
            {selectedTask && (
              <p className="cc-task-meta muted small">
                {selectedTask.status} · driver{' '}
                {(selectedTask.driverId || '—').toString().slice(0, 10)}
                …
              </p>
            )}
          </div>
        )}

        <nav className="cc-nav" aria-label="Main">
          {filteredNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `cc-nav-link ${isActive ? 'active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="cc-sidebar-foot">
          <p className="muted tiny">
            Kit <code>{kitId}</code>
          </p>
          <p className="muted tiny">ESP32 — Firebase RTDB</p>
          <p className="muted tiny">Real-time cold chain IoT</p>
          <button type="button" className="cc-logout" onClick={() => void logout()}>
            Sign out · {currentUser?.name}
          </button>
        </div>
      </aside>

      <div className="cc-main">
        <header className="cc-main-head">
          <div>
            <p className="cc-breadcrumb muted small">
              {alerts.length > 0 ? `${alerts.length} active alert(s)` : 'All clear'}{' '}
              · Last update{' '}
              {kit.updatedAt ? format(kit.updatedAt.toDate(), 'HH:mm:ss') : '—'}
            </p>
          </div>
        </header>
        <main className="cc-outlet">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

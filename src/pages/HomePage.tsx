import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useKitScope } from '../context/KitScopeContext'

export function HomePage() {
  const { currentUser } = useAuth()
  const { kitId, isSupervisorView } = useKitScope()

  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Welcome back</h1>
      <p className="cc-page-lead muted">
        {currentUser?.name} · {isSupervisorView ? 'Supervisor console' : 'Driver handset'} · monitoring
        kit <code>{kitId}</code>
      </p>

      <div className="cc-home-grid">
        <Link to="/dashboard" className="cc-home-card">
          <h3>Dashboard</h3>
          <p className="muted small">Live sensors, health, and status</p>
        </Link>
        <Link to="/tracking" className="cc-home-card">
          <h3>GPS track</h3>
          <p className="muted small">Map and kit position</p>
        </Link>
        <Link to="/chat" className="cc-home-card">
          <h3>Live chat</h3>
          <p className="muted small">Supervisor ↔ driver · no refresh</p>
        </Link>
      </div>
    </div>
  )
}

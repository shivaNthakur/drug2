import { useAuth } from '../context/AuthContext'
import { useTelemetry } from '../context/TelemetryContext'
import { ChatDock } from '../components/ChatDock'
import type { ChatMessage } from '../types/models'

export function ChatPage() {
  const { currentUser } = useAuth()
  const { messages, sendMessage, loading } = useTelemetry()

  if (loading) {
    return (
      <div className="cc-page">
        <p className="muted">Loading…</p>
      </div>
    )
  }

  const viewerRole: ChatMessage['role'] =
    currentUser?.role === 'driver' ? 'driver' : 'supervisor'
  const viewerName =
    currentUser?.name || (viewerRole === 'supervisor' ? 'Supervisor' : 'Driver')

  return (
    <div className="cc-page cc-chat-page">
      <div className="cc-chat-head">
        <h1 className="cc-page-title">Operations chat</h1>
        <span className="cc-live-badge" title="Firestore onSnapshot — updates instantly">
          ● Live
        </span>
      </div>
      <p className="cc-page-lead muted">
        Firebase syncs every message to both supervisor and driver — open two tabs (or one normal +
        one Incognito) with{' '}
        <code>VITE_AUTH_SESSION_PER_TAB=true</code> to demo side-by-side.
      </p>
      <section className="panel cc-chat-panel">
        <ChatDock
          messages={messages}
          onSend={sendMessage}
          viewerRole={viewerRole}
          viewerName={viewerName}
          layout="full"
        />
      </section>
    </div>
  )
}

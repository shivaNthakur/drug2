import { useEffect, useMemo, useRef, useState } from 'react'
import { format } from 'date-fns'
import type { ChatMessage } from '../types/models'

type Props = {
  messages: ChatMessage[]
  onSend: (text: string, role: ChatMessage['role'], from: string) => void
  /** When set, role impersonation is disabled (competition / audit). */
  viewerRole?: ChatMessage['role']
  viewerName?: string
  layout?: 'default' | 'full'
}

export function ChatDock({
  messages,
  onSend,
  viewerRole,
  viewerName,
  layout = 'default',
}: Props) {
  const [text, setText] = useState('')
  const [role, setRole] = useState<ChatMessage['role']>('supervisor')
  const [from, setFrom] = useState('Supervisor')
  const logEndRef = useRef<HTMLDivElement>(null)

  const locked = viewerRole != null && viewerName != null
  const sendRole = locked ? viewerRole : role
  const sendFrom = locked ? viewerName : from

  const ordered = useMemo(
    () => [...messages].sort((a, b) => a.ts.seconds - b.ts.seconds),
    [messages],
  )

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [ordered.length, ordered[ordered.length - 1]?.id])

  return (
    <div className={`chat ${layout === 'full' ? 'chat-full' : ''}`}>
      <h3>Driver ↔ supervisor</h3>
      <p className="muted small">
        Real-time via Firestore <code>kits/&lt;kitId&gt;/messages</code> — no refresh needed.
        {locked && ' Role is fixed for this account.'}
      </p>
      <div className="chat-log">
        {ordered.length === 0 && <p className="muted small">No messages yet.</p>}
        {ordered.map((m) => (
          <div key={m.id} className={`chat-bubble role-${m.role}`}>
            <div className="chat-meta">
              <strong>{m.from}</strong> <span className="muted">· {m.role}</span>{' '}
              <span className="muted">{format(m.ts.toDate(), 'HH:mm:ss')}</span>
            </div>
            <div>{m.text}</div>
          </div>
        ))}
        <div ref={logEndRef} />
      </div>
      <div className="chat-compose">
        {!locked && (
          <>
            <input
              className="input"
              placeholder="Your name"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
            <select
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value as ChatMessage['role'])}
            >
              <option value="supervisor">Supervisor</option>
              <option value="driver">Driver / in-charge</option>
            </select>
          </>
        )}
        {locked && (
          <p className="muted small">
            Sending as <strong>{sendFrom}</strong> ({sendRole})
          </p>
        )}
        <textarea
          className="input textarea"
          rows={layout === 'full' ? 3 : 2}
          placeholder="Type a message…"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              onSend(text, sendRole, sendFrom)
              setText('')
            }
          }}
        />
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            onSend(text, sendRole, sendFrom)
            setText('')
          }}
        >
          Send
        </button>
      </div>
    </div>
  )
}

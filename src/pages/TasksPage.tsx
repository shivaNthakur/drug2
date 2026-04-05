import { useAuth } from '../context/AuthContext'
import { useKitScope } from '../context/KitScopeContext'
import { TaskAssignmentPanel } from '../components/TaskAssignmentPanel'
import { format } from 'date-fns'

export function TasksPage() {
  const { currentUser } = useAuth()
  const { tasks, isSupervisorView, kitId } = useKitScope()

  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Tasks</h1>
      <p className="cc-page-lead muted">
        {isSupervisorView ? 'Assign deliveries and drivers' : 'Your assigned deliveries'}
      </p>

      {isSupervisorView && currentUser?.uid && (
        <TaskAssignmentPanel supervisorId={currentUser.uid} defaultKitId={kitId} />
      )}

      <section className="panel mt-24">
        <h2>{isSupervisorView ? 'All supervised tasks' : 'My tasks'}</h2>
        {tasks.length === 0 ? (
          <p className="muted small">No tasks yet.</p>
        ) : (
          <ul className="cc-task-list">
            {tasks.map((t) => (
              <li key={t.id} className="cc-task-row">
                <div>
                  <strong>{t.shipmentId}</strong>
                  <span className="muted small"> · {t.status}</span>
                </div>
                <div className="muted small">
                  Kit {t.kitId} ·{' '}
                  {t.createdAt &&
                    typeof t.createdAt === 'object' &&
                    'toDate' in t.createdAt &&
                    format(t.createdAt.toDate(), 'MMM d, HH:mm')}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

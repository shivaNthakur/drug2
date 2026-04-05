import { format } from 'date-fns'
import type { MilestoneItem } from '../utils/milestones'

type Props = {
  items: MilestoneItem[]
  query: string
}

export function MilestonesFeed({ items, query }: Props) {
  const q = query.trim().toLowerCase()
  const filtered = q
    ? items.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.body.toLowerCase().includes(q) ||
          format(m.ts.toDate(), 'HH:mm:ss').includes(q),
      )
    : items

  return (
    <aside className="sidebar right">
      <div className="milestones">
        <div className="milestones-head">
          <h3>Milestones</h3>
          <p className="muted small">Live feed · newest first</p>
        </div>
        <div className="milestones-scroll">
          {filtered.length === 0 && (
            <p className="muted small pad">No entries match your search.</p>
          )}
          {filtered.map((m) => (
            <article key={`${m.id}-${m.ts.seconds}`} className={`milestone sev-${m.severity}`}>
              <time className="milestone-time">{format(m.ts.toDate(), 'HH:mm:ss')}</time>
              <h4 className="milestone-title">{m.title}</h4>
              <p className="milestone-body">{m.body}</p>
            </article>
          ))}
        </div>
      </div>
    </aside>
  )
}

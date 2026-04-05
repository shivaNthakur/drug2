import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts'
import { format } from 'date-fns'
import type { ReadingPoint } from '../types/models'

type Props = {
  readings: ReadingPoint[]
}

export function ShockHistoryBars({ readings }: Props) {
  const data = [...readings]
    .sort((a, b) => a.ts.seconds - b.ts.seconds)
    .slice(-16)
    .map((r) => ({
      t: format(r.ts.toDate(), 'HH:mm'),
      g: Math.max(0, r.shockMagnitude ?? 0),
      hot: (r.shockMagnitude ?? 0) > 0.5,
    }))

  if (data.length === 0) {
    return (
      <div className="mini-chart muted small">Shock history appears after ESP logs MPU-6050 peaks.</div>
    )
  }

  return (
    <div className="mini-chart">
      <p className="mini-chart-title">Shock magnitude (recent samples)</p>
      <ResponsiveContainer width="100%" height={140}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
          <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="#94a3b8" />
          <YAxis tick={{ fontSize: 10 }} stroke="#94a3b8" unit=" g" />
          <Tooltip
            contentStyle={{ fontSize: 12 }}
            formatter={(v) => [`${Number(v).toFixed(2)} g`, 'Shock']}
          />
          <Bar dataKey="g" radius={[4, 4, 0, 0]} maxBarSize={28}>
            {data.map((d, i) => (
              <Cell key={i} fill={d.hot ? '#7c3aed' : '#c4b5fd'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

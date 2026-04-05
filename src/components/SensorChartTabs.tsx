import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from 'recharts'
import { format } from 'date-fns'
import type { ReadingPoint } from '../types/models'
import {
  BATTERY_CRITICAL_V,
  BATTERY_LOW_V,
  HUMIDITY_MAX_PCT,
  HUMIDITY_MIN_PCT,
  TEMP_ALERT_HIGH_C,
  TEMP_FAN_ON_C,
} from '../constants/thresholds'

type TabId = 'temp' | 'humidity' | 'combined' | 'power'

type Row = {
  t: string
  temp: number
  rh: number
  v: number
}

type Props = {
  readings: ReadingPoint[]
}

export function SensorChartTabs({ readings }: Props) {
  const [tab, setTab] = useState<TabId>('combined')
  const [showTemp, setShowTemp] = useState(true)
  const [showRh, setShowRh] = useState(true)

  const data: Row[] = useMemo(
    () =>
      [...readings]
        .sort((a, b) => a.ts.seconds - b.ts.seconds)
        .slice(-56)
        .map((r) => ({
          t: format(r.ts.toDate(), 'HH:mm'),
          temp: r.temperatureC,
          rh: r.humidityPct,
          v: r.voltageV,
        })),
    [readings],
  )

  if (data.length === 0) {
    return (
      <div className="chart-empty muted small">
        No history yet. ESP32 pushes to RTDB <code>…/history</code> (charts) and optionally Firestore{' '}
        <code>kits/&lt;kitId&gt;/readings</code>.
      </div>
    )
  }

  const tabs: { id: TabId; label: string }[] = [
    { id: 'combined', label: 'Combined' },
    { id: 'temp', label: 'Temperature' },
    { id: 'humidity', label: 'Humidity' },
    { id: 'power', label: 'Battery' },
  ]

  return (
    <div className="sensor-chart">
      <div className="chart-tabs">
        {tabs.map((x) => (
          <button
            key={x.id}
            type="button"
            className={`chart-tab ${tab === x.id ? 'active' : ''}`}
            onClick={() => setTab(x.id)}
          >
            {x.label}
          </button>
        ))}
      </div>

      {tab === 'combined' && (
        <div className="chart-filters">
          <label className="chk">
            <input
              type="checkbox"
              checked={showTemp}
              onChange={() => setShowTemp((s) => !s)}
            />
            Temperature
          </label>
          <label className="chk">
            <input
              type="checkbox"
              checked={showRh}
              onChange={() => setShowRh((s) => !s)}
            />
            Humidity
          </label>
        </div>
      )}

      <div className="chart-wrap tall">
        <ResponsiveContainer width="100%" height={280}>
          {tab === 'temp' && (
            <LineChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="#64748b" />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 10 }}
                stroke="#0a7ea4"
                label={{ value: '°C', angle: -90, position: 'insideLeft', fill: '#0a7ea4' }}
              />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Legend />
              <ReferenceLine
                y={TEMP_ALERT_HIGH_C}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{ value: `${TEMP_ALERT_HIGH_C}°C alert`, fill: '#dc2626', fontSize: 10 }}
              />
              <ReferenceLine
                y={TEMP_FAN_ON_C}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: `${TEMP_FAN_ON_C}°C fan`, fill: '#d97706', fontSize: 10 }}
              />
              <Line
                type="monotone"
                dataKey="temp"
                name="Temperature (°C)"
                stroke="#5b21b6"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          )}

          {tab === 'humidity' && (
            <LineChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="#64748b" />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 10 }}
                stroke="#15803d"
                label={{ value: '%RH', angle: -90, position: 'insideLeft', fill: '#15803d' }}
              />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Legend />
              <ReferenceLine
                y={HUMIDITY_MAX_PCT}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{ value: 'max', fill: '#dc2626', fontSize: 10 }}
              />
              <ReferenceLine
                y={HUMIDITY_MIN_PCT}
                stroke="#2563eb"
                strokeDasharray="4 4"
                label={{ value: 'min', fill: '#2563eb', fontSize: 10 }}
              />
              <Line
                type="monotone"
                dataKey="rh"
                name="Humidity (%RH)"
                stroke="#16a34a"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          )}

          {tab === 'power' && (
            <LineChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="#64748b" />
              <YAxis
                domain={[3, 4.3]}
                tick={{ fontSize: 10 }}
                stroke="#0e7490"
                label={{ value: 'V', angle: -90, position: 'insideLeft', fill: '#0e7490' }}
              />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Legend />
              <ReferenceLine
                y={BATTERY_LOW_V}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: 'Low', fill: '#d97706', fontSize: 10 }}
              />
              <ReferenceLine
                y={BATTERY_CRITICAL_V}
                stroke="#dc2626"
                strokeDasharray="4 4"
                label={{ value: 'Critical', fill: '#dc2626', fontSize: 10 }}
              />
              <Line
                type="monotone"
                dataKey="v"
                name="Battery (V)"
                stroke="#0e7490"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          )}

          {tab === 'combined' && (
            <LineChart data={data} margin={{ top: 12, right: 20, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="t" tick={{ fontSize: 10 }} stroke="#64748b" />
              <YAxis
                yAxisId="left"
                tick={{ fontSize: 10 }}
                stroke="#5b21b6"
                hide={!showTemp}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fontSize: 10 }}
                stroke="#15803d"
                hide={!showRh}
              />
              <Tooltip contentStyle={{ fontSize: 12 }} />
              <Legend />
              {showTemp && (
                <>
                  <ReferenceLine
                    yAxisId="left"
                    y={TEMP_ALERT_HIGH_C}
                    stroke="#fca5a5"
                    strokeDasharray="4 4"
                  />
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="temp"
                    name="Temp (°C)"
                    stroke="#5b21b6"
                    strokeWidth={2}
                    dot={false}
                  />
                </>
              )}
              {showRh && (
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="rh"
                  name="RH (%)"
                  stroke="#16a34a"
                  strokeWidth={2}
                  dot={false}
                />
              )}
            </LineChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

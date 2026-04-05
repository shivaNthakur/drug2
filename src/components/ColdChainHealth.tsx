import { useMemo } from 'react'
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts'
import type { KitTelemetry } from '../types/models'
import {
  BATTERY_LOW_V,
  HUMIDITY_MAX_PCT,
  HUMIDITY_MIN_PCT,
  TEMP_ALERT_HIGH_C,
} from '../constants/thresholds'

type Props = {
  kit: KitTelemetry
}

export function ColdChainHealth({ kit }: Props) {
  const score = useMemo(() => {
    let s = 0
    if (kit.temperatureC <= TEMP_ALERT_HIGH_C) s += 40
    else if (kit.temperatureC <= TEMP_ALERT_HIGH_C + 2) s += 20
    if (
      kit.humidityPct >= HUMIDITY_MIN_PCT &&
      kit.humidityPct <= HUMIDITY_MAX_PCT
    )
      s += 30
    else s += 10
    if (kit.voltageV >= BATTERY_LOW_V) s += 30
    else if (kit.voltageV >= BATTERY_LOW_V - 0.15) s += 15
    return Math.min(100, Math.round(s))
  }, [kit.humidityPct, kit.temperatureC, kit.voltageV])

  const data = [{ name: 'health', value: score, fill: score >= 75 ? '#0d9488' : score >= 50 ? '#ca8a04' : '#dc2626' }]

  return (
    <div className="health-ring">
      <div className="health-ring-chart">
        <ResponsiveContainer width="100%" height={120}>
          <RadialBarChart
            innerRadius="68%"
            outerRadius="100%"
            data={data}
            startAngle={90}
            endAngle={-270}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
            <RadialBar background dataKey="value" cornerRadius={6} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="health-ring-label">
          <span className="health-score">{score}</span>
          <span className="health-unit">/100</span>
        </div>
      </div>
      <p className="health-caption">Cold-chain health (temp · RH · battery)</p>
    </div>
  )
}

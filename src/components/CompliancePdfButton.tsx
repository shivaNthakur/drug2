import type { KitTelemetry, ReadingPoint } from '../types/models'
import { generateCompliancePdf } from '../utils/compliancePdf'

type Props = {
  kit: KitTelemetry
  readings: ReadingPoint[]
  kitId: string
}

export function CompliancePdfButton({ kit, readings, kitId }: Props) {
  const shocks = readings
    .filter((r) => (r.shockMagnitude ?? 0) > 0.4)
    .map((r) => ({ time: r.ts.toDate(), magnitude: r.shockMagnitude ?? 0 }))

  return (
    <button
      type="button"
      className="btn secondary"
      onClick={() => generateCompliancePdf(kit, readings, shocks, kitId)}
    >
      Download compliance PDF
    </button>
  )
}

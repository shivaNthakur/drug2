import { jsPDF } from 'jspdf'
import { format } from 'date-fns'
import type { ReadingPoint, KitTelemetry } from '../types/models'

function sortByTime(a: ReadingPoint, b: ReadingPoint) {
  return a.ts.seconds - b.ts.seconds
}

/** One-click regulatory-style PDF: temperature trace + shock table. */
export function generateCompliancePdf(
  kit: KitTelemetry,
  readings: ReadingPoint[],
  shockRows: { time: Date; magnitude: number }[],
  kitId: string,
) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const margin = 14
  let y = margin

  doc.setFontSize(16)
  doc.text('Cold-chain transport — compliance report', margin, y)
  y += 8
  doc.setFontSize(10)
  doc.setTextColor(60, 60, 60)
  doc.text(`Kit ID: ${kitId}`, margin, y)
  y += 5
  doc.text(`Generated: ${format(new Date(), 'yyyy-MM-dd HH:mm')}`, margin, y)
  y += 5
  doc.text(`Label: ${kit.kitLabel}`, margin, y)
  y += 10

  doc.setTextColor(20, 20, 20)
  doc.setFontSize(12)
  doc.text('Temperature & humidity trace', margin, y)
  y += 6

  const sorted = [...readings].sort(sortByTime)
  const slice = sorted.slice(-80)
  if (slice.length < 2) {
    doc.setFontSize(10)
    doc.text('Insufficient logged samples for chart (need ESP32 → Firebase history).', margin, y)
    y += 8
  } else {
    const w = 180
    const h = 45
    const x0 = margin
    const y0 = y
    doc.setDrawColor(220, 220, 220)
    doc.rect(x0, y0, w, h)
    const temps = slice.map((r) => r.temperatureC)
    const tMin = Math.min(...temps, 2)
    const tMax = Math.max(...temps, 8)
    const pad = 0.5
    const lo = tMin - pad
    const hi = tMax + pad
    doc.setDrawColor(0, 120, 160)
    for (let i = 1; i < slice.length; i++) {
      const xa = x0 + ((i - 1) / (slice.length - 1)) * w
      const xb = x0 + (i / (slice.length - 1)) * w
      const ya =
        y0 + h - ((slice[i - 1].temperatureC - lo) / (hi - lo || 1)) * h
      const yb = y0 + h - ((slice[i].temperatureC - lo) / (hi - lo || 1)) * h
      doc.line(xa, ya, xb, yb)
    }
    doc.setFontSize(8)
    doc.setTextColor(80, 80, 80)
    doc.text(`${lo.toFixed(1)} °C`, x0 + w + 2, y0 + h)
    doc.text(`${hi.toFixed(1)} °C`, x0 + w + 2, y0 + 4)
    y += h + 8
  }

  doc.setFontSize(12)
  doc.setTextColor(20, 20, 20)
  doc.text('Shock / impact events (MPU-6050)', margin, y)
  y += 6
  doc.setFontSize(9)
  doc.text('Time (UTC)', margin, y)
  doc.text('Magnitude (g)', margin + 80, y)
  y += 4
  doc.setDrawColor(230, 230, 230)
  if (shockRows.length === 0) {
    doc.text('No shock events in selected window.', margin, y + 4)
    y += 10
  } else {
    shockRows.slice(-30).forEach((row) => {
      doc.text(format(row.time, 'yyyy-MM-dd HH:mm:ss'), margin, y)
      doc.text(row.magnitude.toFixed(2), margin + 80, y)
      y += 5
      if (y > 270) {
        doc.addPage()
        y = margin
      }
    })
  }

  y += 6
  doc.setFontSize(9)
  doc.setTextColor(90, 90, 90)
  doc.text(
    'This report is generated from cloud-logged telemetry for audit support. Calibrate sensors and PDF retention per your SOP.',
    margin,
    y,
    { maxWidth: 182 },
  )

  doc.save(`compliance-${kitId}-${format(new Date(), 'yyyyMMdd-HHmm')}.pdf`)
}

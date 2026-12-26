// ── HourlyCircularChart — entries by hour of the day, midnight at the top ──────

import type { CSSProperties } from 'react'
import { DayRing } from '@vaultwares-themes/vaultsqware/react/charts'
import type { BarItem } from '../lib/types'
import { fmtInt } from '../lib/utils'

export default function HourlyCircularChart({ byHour, label }: { byHour?: BarItem[]; label: string }) {
  if (!byHour || byHour.length === 0) {
    return (
      <div className="flex items-center justify-center h-[180px] text-xs text-quiet italic">
        No hourly data available
      </div>
    )
  }
  const hours = Array.from({ length: 24 }, () => 0)
  for (const item of byHour) {
    const h = parseInt(item.label, 10)
    if (h >= 0 && h < 24) hours[h] = item.count
  }
  // The busiest hour is coral: the ring draws its peak with this step of the ramp.
  return (
    <div style={{ '--vwsq-chart-ramp-4': 'var(--vwsq-chart-2)' } as CSSProperties}>
      <DayRing label={label} hours={hours} unit="entries" format={fmtInt} />
    </div>
  )
}

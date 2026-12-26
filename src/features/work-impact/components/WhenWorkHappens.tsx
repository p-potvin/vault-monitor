// ── WhenWorkHappens — entries by day of the week ──────────────────────────────

import { Histogram } from '@vaultwares-themes/vaultsqware/react/charts'
import type { BarItem } from '../lib/types'
import { fmtInt } from '../lib/utils'

const ORDER = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function WhenWorkHappens({ byDow, label }: { byDow?: BarItem[]; label: string }) {
  if (!byDow || byDow.length === 0) return null
  const counts = new Map(byDow.map(b => [b.label, b.count]))
  const buckets = ORDER.map(name => ({ name, count: counts.get(name) ?? 0 }))
  return <Histogram label={label} buckets={buckets} height={240} format={fmtInt} />
}

// ── KindShareBar — what the work is made of: five kinds by name, the rest in "Other" ──

import { ShareBar } from '@vaultwares-themes/vaultsqware/react/charts'
import type { BarItem } from '../lib/types'
import { fmtInt } from '../lib/utils'

export default function KindShareBar({ items, label }: { items: BarItem[]; label: string }) {
  const sorted = [...items].sort((a, b) => b.count - a.count)
  if (!sorted.some(i => i.count > 0)) {
    return <div className="text-xs text-quiet italic py-8 text-center">No kind data available</div>
  }
  const rest = sorted.slice(5).reduce((sum, i) => sum + i.count, 0)
  const parts = sorted.slice(0, 5).map(i => ({ name: i.label, value: i.count }))
  if (rest > 0) parts.push({ name: 'Other', value: rest })
  return <ShareBar label={label} parts={parts} format={fmtInt} />
}

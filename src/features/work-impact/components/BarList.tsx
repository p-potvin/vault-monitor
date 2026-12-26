// ── BarList — horizontal bar-list with label / track / fill / count ──────────
// One measure over names, so one colour: the name is written beside its bar.

import { fmtInt } from '../lib/utils'

interface BarListProps {
  items: { label: string; count: number }[]
  max?: number
  logScale?: boolean
  unit?: string
}

export default function BarList({ items, max, logScale = false, unit }: BarListProps) {
  const peak = max ?? Math.max(...items.map(i => i.count), 1)

  if (!items.length) return null

  return (
    <div className="flex flex-col gap-[5px] w-full">
      {items.map(({ label, count }, idx) => {
        let pct = 0
        if (peak > 0) {
          if (logScale) {
            pct = Math.round((Math.log(count + 1) / Math.log(peak + 1)) * 100)
          } else {
            pct = Math.round((count / peak) * 100)
          }
        }
            return (
              <div key={`${label}-${idx}`} className="flex items-center gap-2 min-w-0 text-[13px]">
                <span
                  className="text-body shrink-0 text-right overflow-hidden text-ellipsis whitespace-nowrap"
                  style={{ width: 195 }}
                  title={label}
                >
                  {label}
                </span>
                <div className="flex-1 min-w-0 bg-raised rounded-full h-[8px] overflow-hidden">
                  <div
                    className={`h-full bg-chart-1 rounded-full transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="text-quiet tabular-nums shrink-0" style={{ width: 68, textAlign: 'right' }}>
                  {fmtInt(count)}{unit ? ` ${unit}` : ''}
                </span>
              </div>
            )
          })}
        </div>
      )
    }

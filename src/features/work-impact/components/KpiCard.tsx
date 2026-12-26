// ── KpiCard — single-stat display card ───────────────────────────────────────

import { InfoTooltip } from '../../../components/InfoTooltip'

type KpiVariant = 'default' | 'accent' | 'green' | 'red'

interface KpiCardProps {
  label: string
  value: string | number
  sub?: string
  variant?: KpiVariant
  tooltip?: string
}

const VALUE_CLASSES: Record<KpiVariant, string> = {
  default: 'text-bright',
  accent:  'text-accent-ink',
  green:   'text-online',
  red:     'text-alert',
}

export default function KpiCard({ label, value, sub, variant = 'default', tooltip }: KpiCardProps) {
  return (
    <div className="bg-surface border border-line rounded-xl p-[14px] flex flex-col gap-1 min-w-0 cursor-default">
      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-quiet flex items-center gap-1.5">
        <span>{label}</span>
        {tooltip && <InfoTooltip text={tooltip} />}
      </span>
      <span className={`text-[28px] font-bold leading-none tabular-nums ${VALUE_CLASSES[variant]}`}>
        {value}
      </span>
      {sub && (
        <span className="text-[12px] text-quiet mt-0.5">{sub}</span>
      )}
    </div>
  )
}

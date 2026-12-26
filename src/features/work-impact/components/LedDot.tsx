// ── LedDot — animated LED status indicator ───────────────────────────────────

export type LedVariant = 'green' | 'cyan' | 'violet' | 'gold' | 'alert' | 'off'

interface LedDotProps {
  variant?: LedVariant
  size?: number
  className?: string
}

const VARIANT_STYLES: Record<LedVariant, string> = {
  green:  'bg-online shadow-[0_0_6px_var(--vwsq-signal-online)]',
  cyan:   'bg-relay shadow-[0_0_6px_var(--vwsq-signal-relay)]',
  violet: 'bg-coral shadow-[0_0_6px_var(--vwsq-coral-500)]',
  gold:   'bg-accent shadow-[0_0_6px_var(--vwsq-iris-500)]',
  alert:  'bg-alert shadow-[0_0_6px_var(--vwsq-signal-alert)]',
  off:    'bg-chart-other',
}

export default function LedDot({ variant = 'green', size = 8, className = '' }: LedDotProps) {
  return (
    <span
      className={`inline-block rounded-full vwsq-led--live ${VARIANT_STYLES[variant]} ${className}`}
      style={{ width: size, height: size, flexShrink: 0 }}
      aria-hidden="true"
    />
  )
}

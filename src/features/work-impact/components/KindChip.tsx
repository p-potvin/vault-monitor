// ── KindChip — coloured kind badge ───────────────────────────────────────────

import type { I18nStrings } from '../lib/i18n'

interface KindChipProps {
  kind: string
  t: I18nStrings
}

const KIND_CLASSES: Record<string, string> = {
  'code-change':  'bg-online/10   text-online   border border-online/25',
  'plan':         'bg-relay/10    text-relay    border border-relay/25',
  'verification': 'bg-accent/10    text-accent-ink    border border-accent/25',
  'commands':     'bg-chart-other/10   text-body   border border-body/25',
  'handoff':      'bg-alert/10 text-alert border border-alert/25',
  'general':      'bg-chart-other/10   text-quiet   border border-quiet/25',
}

export default function KindChip({ kind, t }: KindChipProps) {
  const cls = KIND_CLASSES[kind] ?? KIND_CLASSES['general']
  const label = t.kindLabels[kind] ?? kind
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide ${cls}`}>
      {label}
    </span>
  )
}

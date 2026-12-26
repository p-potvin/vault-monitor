// ── ProjectCard — collapsible <details> project entry ────────────────────────

import KindChip from './KindChip'
import { fmtInt } from '../lib/utils'
import type { ProjectSummary } from '../lib/types'
import type { I18nStrings } from '../lib/i18n'
import { getProjectMetadata } from '../lib/aliases'

interface ProjectCardProps {
  project: ProjectSummary
  t: I18nStrings
}

export default function ProjectCard({ project, t }: ProjectCardProps) {
  const { name, entries, first, last, recentSummaries, kinds } = project
  const meta = getProjectMetadata(name)

  return (
    <details className="group bg-surface border border-line rounded-xl overflow-hidden">
      <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer select-none hover:bg-raised transition-colors list-none">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[13px] font-bold text-bright truncate">{name}</span>
          {meta?.owner && (
            <span className="px-1.5 py-0.5 rounded-[4px] bg-raised text-[10px] text-body border border-line shrink-0">
              {meta.owner}
            </span>
          )}
          {meta?.isPrivate && (
            <span className="text-[11px] text-body shrink-0" title={t.privateRepository}>🔒</span>
          )}
        </div>
        <div className="flex items-center gap-4 shrink-0">
          <span className="text-[12px] text-quiet tabular-nums">{fmtInt(entries)} {t.units.events}</span>
          <span className="text-quiet text-[11px] font-mono">
            {first} → {last}
          </span>
          {/* Kind chips */}
          <div className="flex gap-1">
            {Object.entries(kinds).slice(0, 3).map(([k]) => (
              <KindChip key={k} kind={k} t={t} />
            ))}
          </div>
          <span className="text-quiet group-open:rotate-90 transition-transform inline-block">›</span>
        </div>
      </summary>

      {recentSummaries && recentSummaries.length > 0 && (
        <div className="px-4 pb-3 pt-2 border-t border-line flex flex-col gap-1">
          {recentSummaries.map((s, i) => (
            <p key={i} className="text-[12px] text-body leading-snug line-clamp-2">
              {s}
            </p>
          ))}
        </div>
      )}
    </details>
  )
}

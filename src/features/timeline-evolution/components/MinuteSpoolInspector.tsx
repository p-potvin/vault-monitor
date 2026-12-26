import React, { useState, useEffect } from 'react';
import type { MinuteRollup, TimelineDay } from '../types';
import { NaturalPathCanvas } from './NaturalPathCanvas';

interface MinuteSpoolInspectorProps {
  currentDay: TimelineDay;
  spoolsForDay: MinuteRollup[];
  loading?: boolean;
  latestSpoolDay?: { date: string; count: number } | null;
  onJumpToSpoolDay: (date: string) => void;
  lang: 'en' | 'qc';
}

export const MinuteSpoolInspector: React.FC<MinuteSpoolInspectorProps> = ({
  currentDay,
  spoolsForDay,
  loading = false,
  latestSpoolDay,
  onJumpToSpoolDay,
  lang,
}) => {
  const jumpTarget = latestSpoolDay || { date: '2026-10-12', count: 187 };
  const [selectedMinuteIdx, setSelectedMinuteIdx] = useState<number>(0);

  // Reset selected minute when day changes
  useEffect(() => {
    setSelectedMinuteIdx(0);
  }, [currentDay.date]);

  const hasSpools = spoolsForDay && spoolsForDay.length > 0;
  const currentSpool = hasSpools ? spoolsForDay[Math.min(selectedMinuteIdx, spoolsForDay.length - 1)] : null;

  useEffect(() => {
    const el = document.getElementById(`spool-pill-${selectedMinuteIdx}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedMinuteIdx]);

  return (
    <div className="p-4 rounded-xl border border-line bg-surface space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-alert animate-pulse" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-bright m-0">
              {lang === 'qc' ? 'INSPECTEUR DE SPOOL À LA MINUTE PRÈS' : 'EXACT MINUTE SPOOL INSPECTOR'}
            </h3>
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-accent-soft text-accent-ink border border-accent-soft">
              1 spool = 1 minute
            </span>
          </div>
          <div className="text-xs text-quiet mt-1">
            {lang === 'qc'
              ? 'Télémétrie brute saisie par le traqueur de frappes, fenêtres actives et trajectoires'
              : 'Hardware-level telemetry: keystrokes, active window context, and mouse travel'}
          </div>
        </div>

        {hasSpools ? (
          <div className="text-sm font-mono text-quiet">
            <span className="text-accent-ink font-bold">{spoolsForDay.length}</span> {lang === 'qc' ? 'minutes capturées ce jour' : 'minutes spooled today'}
          </div>
        ) : (
          <button
            onClick={() => onJumpToSpoolDay(jumpTarget.date)}
            className="px-3 py-1.5 rounded-lg bg-raised hover:bg-accent-soft text-accent-ink border border-accent-glow text-xs font-mono font-bold transition flex items-center gap-1.5"
          >
            <span>▶</span>
            <span>{lang === 'qc' ? `Sauter au ${jumpTarget.date} (${jumpTarget.count} spools)` : `Jump to ${jumpTarget.date} (${jumpTarget.count} spools)`}</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="p-6 rounded-lg bg-raised border border-line text-center text-sm text-quiet">
          {lang === 'qc' ? `Chargement des minutes du ${currentDay.date}…` : `Loading the minutes of ${currentDay.date}…`}
        </div>
      ) : !hasSpools ? (
        <div className="p-6 rounded-lg bg-raised border border-line text-center space-y-2">
          <div className="text-sm font-semibold text-bright/80">
            {lang === 'qc'
              ? `Aucun fichier spool de télémétrie locale archivé pour le ${currentDay.date}.`
              : `No input tracker minute spool archived for ${currentDay.date}.`}
          </div>
          <div className="text-xs text-quiet max-w-md mx-auto">
            {lang === 'qc'
              ? 'Le traqueur de spool a été initialisé fin mai 2026. Les jours contenant des spools détaillés sont accessibles ci-dessous.'
              : 'Input spools were deployed late May 2026. Jump to a recorded day below to inspect minute-by-minute rollups.'}
          </div>
          <div className="pt-2 flex justify-center gap-2 flex-wrap">
            <button
              onClick={() => onJumpToSpoolDay(jumpTarget.date)}
              className="px-3 py-1.5 rounded bg-accent-soft text-accent-ink border border-accent-glow text-xs font-mono font-bold"
            >
              {jumpTarget.date} ({jumpTarget.count} spools)
            </button>
            <button
              onClick={() => onJumpToSpoolDay('2026-07-29')}
              className="px-3 py-1 rounded bg-elevated text-quiet hover:text-bright border border-line text-xs font-mono font-bold"
            >
              2026-07-29 (2.7 MB spool)
            </button>
            <button
              onClick={() => onJumpToSpoolDay('2026-07-11')}
              className="px-3 py-1 rounded bg-elevated text-quiet hover:text-bright border border-line text-xs font-mono font-bold"
            >
              2026-07-11 (2.8 MB spool)
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Minute Scrubber Range */}
          <div className="space-y-2 bg-raised p-3 rounded-lg border border-line">
            <div className="flex items-center justify-between text-xs text-quiet font-mono">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMinuteIdx((prev) => Math.max(0, prev - 1))}
                  className="px-2 py-0.5 rounded bg-surface hover:bg-line text-bright border border-line text-[11px] font-mono font-bold"
                  title="Previous Minute"
                >
                  ◀ -1m
                </button>
                <span className="text-accent-ink font-bold text-sm">
                  {currentSpool?.time} UTC · Minute #{selectedMinuteIdx + 1} / {spoolsForDay.length}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMinuteIdx((prev) => Math.min(spoolsForDay.length - 1, prev + 1))}
                  className="px-2 py-0.5 rounded bg-surface hover:bg-line text-bright border border-line text-[11px] font-mono font-bold"
                  title="Next Minute"
                >
                  +1m ▶
                </button>
              </div>
              <span className="hidden sm:inline text-[11px]">
                {spoolsForDay[0]?.time} UTC → {spoolsForDay[spoolsForDay.length - 1]?.time} UTC
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={spoolsForDay.length - 1}
              value={selectedMinuteIdx}
              onChange={(e) => setSelectedMinuteIdx(Number(e.target.value))}
              className="w-full accent-accent cursor-pointer"
            />
          </div>

          {/* Minute Rollup Spotlight Card */}
          {currentSpool && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Telemetry metrics & active window */}
              <div className="md:col-span-7 space-y-3 p-3.5 rounded-lg border border-line bg-raised">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <div className="flex items-center gap-2 truncate">
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-accent-soft text-accent-ink border border-accent-soft">
                      {currentSpool.focus}
                    </span>
                    <span className="text-sm font-bold text-bright font-mono truncate" title={currentSpool.window}>
                      {currentSpool.window}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-quiet shrink-0">
                    {currentSpool.activeSec}s active
                  </span>
                </div>

                {/* Metric grid */}
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Frappes' : 'Keys'}</div>
                    <div className="text-lg font-mono font-bold text-accent-ink">{currentSpool.keys}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Caractères' : 'Chars'}</div>
                    <div className="text-lg font-mono font-bold text-bright">{currentSpool.chars}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Clics' : 'Clicks'}</div>
                    <div className="text-lg font-mono font-bold text-coral-ink">{currentSpool.clicks}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Souris' : 'Mouse'}</div>
                    <div className="text-lg font-mono font-bold text-file">{currentSpool.mouseM}m</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Défilement' : 'Scrolls'}</div>
                    <div className="text-sm font-mono font-bold text-quiet">{currentSpool.scrolls}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">{lang === 'qc' ? 'Bascule' : 'Switches'}</div>
                    <div className="text-sm font-mono font-bold text-quiet">{currentSpool.switches}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">Saves</div>
                    <div className="text-sm font-mono font-bold text-quiet">{currentSpool.saves}</div>
                  </div>
                  <div className="p-2 rounded bg-surface border border-line">
                    <div className="text-[10px] uppercase font-bold text-quiet">Copies/Pastes</div>
                    <div className="text-sm font-mono font-bold text-quiet">{currentSpool.copies}/{currentSpool.pastes}</div>
                  </div>
                </div>

                <div className="text-[10px] text-quiet font-mono flex items-center justify-between">
                  <span>ID: {currentSpool.id || 'rollup-auto'}</span>
                  <span>{currentSpool.timestamp}</span>
                </div>
              </div>

              {/* Natural Mouse Trajectory Path */}
              <div className="md:col-span-5 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-quiet flex items-center justify-between">
                  <span>{lang === 'qc' ? 'REPLAY DE TRAJECTOIRE SOURIS 2D' : '2D NATURAL MOUSE PATH REPLAY'}</span>
                  <span className="text-[10px] text-accent-ink font-mono">
                    {currentDay.naturalPathSample ? 'telemetry sample' : 'no path capture'}
                  </span>
                </div>

                {currentDay.naturalPathSample ? (
                  <NaturalPathCanvas points={currentDay.naturalPathSample} lang={lang} />
                ) : (
                  <div className="h-40 rounded-lg bg-raised border border-line flex flex-col items-center justify-center p-4 text-center">
                    <span className="text-xs text-quiet italic">
                      {lang === 'qc'
                        ? 'Trajectoire vectorielle non-enregistrée pour cette minute exacte.'
                        : 'Vector mouse path unrecorded for this exact slice.'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quick horizontal minute scroller */}
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
            {spoolsForDay.map((s, idx) => {
              const isSel = idx === selectedMinuteIdx;
              return (
                <button
                  key={`${s.time}-${idx}`}
                  id={`spool-pill-${idx}`}
                  onClick={() => setSelectedMinuteIdx(idx)}
                  className={`shrink-0 px-3 py-1.5 rounded-lg border text-left transition font-mono ${
                    isSel
                      ? 'bg-accent-fill text-on-accent border-accent shadow-md'
                      : 'bg-raised text-bright/80 hover:text-bright border-line'
                  }`}
                >
                  <div className="text-xs font-bold">{s.time}</div>
                  <div className="text-xs truncate max-w-[100px]">{s.window}</div>
                  <div className="text-xs flex items-center gap-1">
                    <span>{s.keys}k</span>
                    <span>·</span>
                    <span>{s.mouseM}m</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

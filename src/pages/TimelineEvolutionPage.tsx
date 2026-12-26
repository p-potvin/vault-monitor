import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { TimelineData, Keyframe } from '../features/timeline-evolution/types';
import { PlaybackControls } from '../features/timeline-evolution/components/PlaybackControls';
import { TimelineScrubber } from '../features/timeline-evolution/components/TimelineScrubber';
import { EvolutionMetrics } from '../features/timeline-evolution/components/EvolutionMetrics';
import { ProjectRaceChart } from '../features/timeline-evolution/components/ProjectRaceChart';
import { MinuteSpoolInspector } from '../features/timeline-evolution/components/MinuteSpoolInspector';
import { AgentContractMatrix } from '../features/timeline-evolution/components/AgentContractMatrix';
import { KeyframeBanner } from '../features/timeline-evolution/components/KeyframeBanner';
import { useLangState } from '../i18n';
import { useTimelineData, useTimelineSpools } from '../useData';

interface TimelineEvolutionPageProps {
  setLoading?: (loading: boolean) => void;
}

export const TimelineEvolutionPage: React.FC<TimelineEvolutionPageProps> = ({ setLoading }) => {
  const { data, loading, error } = useTimelineData();

  useEffect(() => {
    if (setLoading) setLoading(loading);
  }, [loading, setLoading]);

  if (loading) return null;
  if (error || !data) return <div className="page-state error-line">{error || 'No timeline data'}</div>;
  return <Timeline data={data} />;
};

const Timeline: React.FC<{ data: TimelineData }> = ({ data }) => {
  const [lang] = useLangState();
  const [currentIndex, setCurrentIndex] = useState<number>(() => data.days.length - 1);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(5);
  const [activeKeyframe, setActiveKeyframe] = useState<Keyframe | null>(null);

  const currentDay = data.days[currentIndex] || data.days[data.days.length - 1];
  const { spools: spoolsForDay, loading: spoolsLoading } = useTimelineSpools(currentDay.date, currentDay.spoolMinutes > 0);
  const latestSpoolDay = React.useMemo(() => {
    for (let i = data.days.length - 1; i >= 0; i--) {
      const d = data.days[i];
      if (d.spoolMinutes > 0) return { date: d.date, count: d.spoolMinutes };
    }
    return null;
  }, [data]);
  const monthSpan = React.useMemo(() => {
    if (data.days.length === 0) return 9;
    const s = new Date(data.days[0].date);
    const e = new Date(data.days[data.days.length - 1].date);
    return Math.max(1, (e.getUTCFullYear() - s.getUTCFullYear()) * 12 + (e.getUTCMonth() - s.getUTCMonth()) + 1);
  }, [data]);

  // Playback timer loop
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    // Interval derived from speed: speed 1x = 1000ms/day, 5x = 200ms/day, 20x = 50ms/day, 60x = 16ms/day
    const intervalMs = Math.max(16, Math.round(1000 / playbackSpeed));

    timerRef.current = window.setInterval(() => {
      setCurrentIndex((prev) => {
        if (prev >= data.days.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, intervalMs);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [data, isPlaying, playbackSpeed]);

  // Update keyframe banner when moving through dates
  useEffect(() => {
    if (currentDay.keyframe) {
      setActiveKeyframe(currentDay.keyframe);
    }
  }, [currentDay.keyframe]);

  // Navigation handlers
  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      // If at end and hitting play, start from beginning
      if (!prev && currentIndex >= data.days.length - 1) {
        setCurrentIndex(0);
      }
      return !prev;
    });
  }, [currentIndex, data]);

  const handleStepBack = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex((prev) => Math.max(0, prev - 1));
  }, []);

  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex((prev) => Math.min(data.days.length - 1, prev + 1));
  }, [data]);

  const handleJumpStart = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(0);
  }, []);

  const handleJumpEnd = useCallback(() => {
    setIsPlaying(false);
    setCurrentIndex(data.days.length - 1);
  }, [data]);

  const handleSelectKeyframe = useCallback((kf: Keyframe) => {
    setIsPlaying(false);
    const idx = data.days.findIndex((d) => d.date === kf.date);
    if (idx !== -1) {
      setCurrentIndex(idx);
      setActiveKeyframe(kf);
    }
  }, [data]);

  const handleJumpToSpoolDay = useCallback((targetDate: string) => {
    setIsPlaying(false);
    const idx = data.days.findIndex((d) => d.date === targetDate);
    if (idx !== -1) {
      setCurrentIndex(idx);
    }
  }, [data]);

  // Global Keyboard shortcuts (Space = Play/Pause, Left/Right = Step)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing inside input/textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;

      if (e.code === 'Space') {
        e.preventDefault();
        handleTogglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        handleStepBack();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        handleStepForward();
      } else if (e.code === 'Home') {
        e.preventDefault();
        handleJumpStart();
      } else if (e.code === 'End') {
        e.preventDefault();
        handleJumpEnd();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleTogglePlay, handleStepBack, handleStepForward, handleJumpStart, handleJumpEnd]);

  return (
    <div className="space-y-6 pb-16 max-w-[1400px] mx-auto px-2 sm:px-4">
      {/* Top Page Header & Overview */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-accent animate-pulse" />
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-bright m-0">
              VaultWares <span className="text-accent-ink">Chronos</span> — {monthSpan}-Month Evolution Time Machine
            </h1>
          </div>
          <p className="text-sm text-quiet mt-1">
            {lang === 'qc'
              ? 'Rétrospective temporelle continue : comment VaultWares et 40+ dépôts ont évolué depuis le 11 mars 2026'
              : `Continuous temporal playback: how VaultWares and 40+ repositories evolved over the past ${monthSpan} months`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Link to Standalone Fullscreen HTML version */}
          <a
            href="/time-machine.html"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-raised hover:bg-elevated text-bright border border-line text-xs font-mono font-bold transition flex items-center gap-1.5"
            title="Open dedicated standalone HTML player"
          >
            <span>↗</span>
            <span>{lang === 'qc' ? 'Page HTML autonome' : 'Standalone Fullscreen App'}</span>
          </a>
        </div>
      </div>

      {/* 1. Playback Transport Bar */}
      <PlaybackControls
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onStepBack={handleStepBack}
        onStepForward={handleStepForward}
        onJumpStart={handleJumpStart}
        onJumpEnd={handleJumpEnd}
        playbackSpeed={playbackSpeed}
        onSpeedChange={setPlaybackSpeed}
        currentDate={currentDay.date}
        dayIndex={currentIndex}
        totalDays={data.days.length}
        lang={lang}
      />

      {/* 2. Interactive Timeline Scrubber with Sparkline & Keyframe pins */}
      <TimelineScrubber
        days={data.days}
        currentIndex={currentIndex}
        onSelectIndex={(idx) => {
          setIsPlaying(false);
          setCurrentIndex(idx);
        }}
        keyframes={data.keyframes}
        onSelectKeyframe={handleSelectKeyframe}
        lang={lang}
      />

      {/* 3. Milestone Keyframe Banner (if present for current slice) */}
      {activeKeyframe && (
        <KeyframeBanner
          keyframe={activeKeyframe}
          onClose={() => setActiveKeyframe(null)}
          lang={lang}
        />
      )}

      {/* 4. Live Cumulative KPI Metrics (Dynamic state as of this date) */}
      <EvolutionMetrics
        currentDay={currentDay}
        totalDays={data.days.length}
        lang={lang}
      />

      {/* 5. Project Evolution Bar Race & Work Types today */}
      <ProjectRaceChart
        currentDay={currentDay}
        lang={lang}
      />

      {/* 6. Exact Minute Spool Telemetry Inspector */}
      <MinuteSpoolInspector
        currentDay={currentDay}
        spoolsForDay={spoolsForDay}
        loading={spoolsLoading}
        latestSpoolDay={latestSpoolDay}
        onJumpToSpoolDay={handleJumpToSpoolDay}
        lang={lang}
      />

      {/* 7. Daily Recorded Events & Changes Spotlight */}
      <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
        <div className="flex items-center justify-between border-b border-line pb-2">
          <div className="text-xs font-bold uppercase tracking-wider text-quiet flex items-center gap-2">
            <span>{lang === 'qc' ? 'ÉVÉNEMENTS ENREGISTRÉS CE JOUR' : 'EVENTS RECORDED ON THIS DATE'}</span>
            <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-accent-soft text-accent-ink">
              {currentDay.totalEventsOnDay} {lang === 'qc' ? 'entrées' : 'ledger entries'}
            </span>
          </div>
          <span className="text-xs font-mono text-quiet">{currentDay.date}</span>
        </div>

        {currentDay.eventsSample.length === 0 ? (
          <div className="text-sm text-quiet italic py-4 text-center">
            {lang === 'qc'
              ? 'Aucun détail de commit explicite dans le registre pour ce jour (commits synthétisés dans les séries d’impact).'
              : 'No detailed change block in CHANGES.md for this date (commits captured via historical backfill series).'}
          </div>
        ) : (
          <div className="space-y-2.5">
            {currentDay.eventsSample.map((ev, idx) => (
              <div
                key={`${ev.datetime}-${idx}`}
                className="p-3.5 rounded-lg border border-line bg-raised hover:border-accent-soft transition space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-accent-ink font-bold">{ev.time}</span>
                    <span className="font-bold text-bright font-mono">{ev.project}</span>
                    <span className="px-2 py-0.5 rounded text-xs font-mono bg-elevated text-bright/80 border border-line">
                      {ev.kind}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-mono text-quiet">
                    <span className="text-coral-ink font-semibold">{ev.model}</span>
                    <span>·</span>
                    <span>{ev.actor}</span>
                    {ev.head && <span className="bg-accent-soft text-accent-ink px-1.5 rounded">sha:{ev.head}</span>}
                  </div>
                </div>
                <p className="text-sm text-bright opacity-90 leading-relaxed m-0 font-sans">
                  {ev.summary}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 8. Human-Agent Work Contract Paradigm & Solo Dev Benchmark */}
      <AgentContractMatrix
        models={data.agentCollaboration.models}
        principles={data.agentCollaboration.principles}
        soloComparison={data.agentCollaboration.soloComparison}
        lang={lang}
      />
    </div>
  );
};

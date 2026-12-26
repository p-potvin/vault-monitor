import React from 'react';
import type { TimelineDay } from '../types';

interface EvolutionMetricsProps {
  currentDay: TimelineDay;
  totalDays: number;
  lang: 'en' | 'qc';
}

const fmtInt = (n: number | undefined) =>
  new Intl.NumberFormat().format(Math.trunc(Number.isFinite(n || 0) ? n || 0 : 0));

export const EvolutionMetrics: React.FC<EvolutionMetricsProps> = ({ currentDay, lang }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
      {/* 1. Cumulative Events */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-accent-ink">
          <span>{lang === 'qc' ? 'ÉVÉNEMENTS CUMULÉS' : 'CUMULATIVE EVENTS'}</span>
          <span className="w-2 h-2 rounded-full bg-accent" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-accent-ink tracking-tight">
          {fmtInt(currentDay.cumEvents)}
        </div>
        <div className="text-xs text-quiet flex items-center gap-1 font-mono">
          <span className="text-accent-ink font-bold">+{currentDay.events}</span>
          <span>{lang === 'qc' ? 'ce jour' : 'this day'}</span>
        </div>
      </div>

      {/* 2. Cumulative Active Projects */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-coral-ink">
          <span>{lang === 'qc' ? 'PROJETS TOUCHÉS' : 'PROJECTS TOUCHED'}</span>
          <span className="w-2 h-2 rounded-full bg-coral" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-coral-ink tracking-tight">
          {currentDay.cumProjects}
        </div>
        <div className="text-xs text-quiet flex items-center gap-1 font-mono">
          <span className="text-coral-ink font-bold">{currentDay.projectCount}</span>
          <span>{lang === 'qc' ? 'actifs ce jour' : 'active today'}</span>
        </div>
      </div>

      {/* 3. Cumulative Active Days */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-online">
          <span>{lang === 'qc' ? 'JOURS ACTIFS' : 'ACTIVE DAYS'}</span>
          <span className="w-2 h-2 rounded-full bg-online" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-online tracking-tight">
          {currentDay.activeDays}
        </div>
        <div className="text-xs text-quiet font-mono">
          {Math.round((currentDay.activeDays / (currentDay.index + 1)) * 100)}% {lang === 'qc' ? 'de constance' : 'consistency'}
        </div>
      </div>

      {/* 4. Operator Keystrokes */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-warning">
          <span>{lang === 'qc' ? 'FRAPPES CLAVIER' : 'KEYSTROKES'}</span>
          <span className="w-2 h-2 rounded-full bg-warning" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-bright tracking-tight">
          {fmtInt(currentDay.cumKeystrokes)}
        </div>
        <div className="text-xs text-quiet flex items-center gap-1 font-mono">
          <span className="text-warning font-bold">+{fmtInt(currentDay.keystrokes)}</span>
          <span>{lang === 'qc' ? 'spoolées' : 'spooled'}</span>
        </div>
      </div>

      {/* 5. Mouse Travel */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-file">
          <span>{lang === 'qc' ? 'PARCOURS SOURIS' : 'MOUSE TRAVEL'}</span>
          <span className="w-2 h-2 rounded-full bg-file" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-bright tracking-tight">
          {fmtInt(currentDay.cumMouseDistanceM)}
          <span className="text-sm font-normal text-quiet ml-1">m</span>
        </div>
        <div className="text-xs text-quiet font-mono">
          +{currentDay.mouseDistanceM}m {lang === 'qc' ? "aujourd'hui" : 'today'}
        </div>
      </div>

      {/* 6. Spool Minutes Logged */}
      <div className="p-4 rounded-xl border border-line bg-raised flex flex-col justify-between">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-alert">
          <span>{lang === 'qc' ? 'MINUTES SPOOLÉES' : 'SPOOL MINUTES'}</span>
          <span className="w-2 h-2 rounded-full bg-alert" />
        </div>
        <div className="my-1.5 text-2xl lg:text-3xl font-extrabold font-mono text-alert tracking-tight">
          {currentDay.spoolMinutes}
        </div>
        <div className="text-xs text-quiet font-mono">
          {currentDay.spoolMinutes > 0 ? (lang === 'qc' ? 'Télémétrie active' : 'Telemetry active') : (lang === 'qc' ? 'Pas de spool' : 'No spool recorded')}
        </div>
      </div>
    </div>
  );
};

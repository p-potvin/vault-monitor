import React from 'react';
import type { TimelineDay } from '../types';

interface ProjectRaceChartProps {
  currentDay: TimelineDay;
  lang: 'en' | 'qc';
}

export const ProjectRaceChart: React.FC<ProjectRaceChartProps> = ({ currentDay, lang }) => {
  const topProjects = currentDay.topCumProjects || [];
  const maxCount = Math.max(1, ...(topProjects.map((p) => p.count) || [1]));

  const kinds = Object.entries(currentDay.kinds || {}).sort(([, a], [, b]) => b - a);
  const models = Object.entries(currentDay.models || {}).sort(([, a], [, b]) => b - a);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* Cumulative Project Dominance Bar Race */}
      <div className="lg:col-span-7 p-4 rounded-xl border border-line bg-surface space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-quiet flex items-center gap-2">
            <span>{lang === 'qc' ? 'ÉVOLUTION DES PROJETS (TOP CUMULATIF)' : 'PROJECT EVOLUTION (CUMULATIVE LEADERS)'}</span>
          </div>
          <span className="text-xs font-mono text-accent-ink">
            {lang === 'qc' ? 'Au' : 'As of'} {currentDay.date}
          </span>
        </div>

        <div className="space-y-2.5 pt-1">
          {topProjects.length === 0 ? (
            <div className="text-sm text-quiet italic py-4 text-center">
              {lang === 'qc' ? 'Aucune donnée de projet à cette date' : 'No project data at this date'}
            </div>
          ) : (
            topProjects.map((p, idx) => {
              const widthPct = Math.max(5, Math.round((p.count / maxCount) * 100));
              const isTodayActive = currentDay.projects.includes(p.name);
              return (
                <div key={p.name} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-mono font-medium truncate flex items-center gap-1.5">
                      <span className="text-xs text-quiet w-5 font-bold">#{idx + 1}</span>
                      <span className={isTodayActive ? 'text-accent-ink font-bold' : 'text-bright'}>
                        {p.name}
                      </span>
                      {isTodayActive && (
                        <span className="px-1.5 py-0.5 rounded text-xs bg-accent-soft text-accent-ink font-bold">
                          {lang === 'qc' ? 'actif aujourd’hui' : 'active today'}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-quiet text-xs tabular-nums">
                      {p.count} {lang === 'qc' ? 'entrées' : 'entries'}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-raised overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300 ease-out"
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: 'var(--vwsq-chart-1)',
                      }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Activity Breakdown this day: Kinds & Models */}
      <div className="lg:col-span-5 p-4 rounded-xl border border-line bg-surface flex flex-col justify-between space-y-4">
        {/* Work Kinds on this day */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-quiet mb-2">
            {lang === 'qc' ? 'NATURE DU TRAVAIL CE JOUR' : 'WORK TYPE BREAKDOWN TODAY'}
          </div>
          {kinds.length === 0 ? (
            <div className="text-xs text-quiet italic py-2">
              {lang === 'qc' ? 'Aucun type de travail recensé' : 'No work logged'}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {kinds.map(([k, count]) => (
                <div
                  key={k}
                  className="px-2.5 py-1 rounded-lg border border-line bg-raised text-xs font-mono flex items-center gap-1.5"
                >
                  <span className="text-bright">{k}</span>
                  <span className="px-1.5 py-0.2 rounded bg-accent-soft text-accent-ink font-bold text-[10px]">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* AI Models active on this day */}
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-quiet mb-2 flex items-center justify-between">
            <span>{lang === 'qc' ? 'MODÈLES IA ACTIFS' : 'AI MODELS IN USE'}</span>
            <span className="text-[10px] text-coral-ink font-mono font-bold">
              {models.length} {lang === 'qc' ? 'collaborateur(s)' : 'agent(s)'}
            </span>
          </div>
          {models.length === 0 ? (
            <div className="text-xs text-quiet italic py-2">
              {lang === 'qc' ? 'Télémétrie de modèle non-enregistrée' : 'No explicit model tag today'}
            </div>
          ) : (
            <div className="space-y-1.5">
              {models.map(([m, c]) => (
                <div
                  key={m}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-raised border border-line text-xs font-mono"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-1.5 h-1.5 rounded-full bg-coral shrink-0" />
                    <span className="truncate text-bright">{m}</span>
                  </div>
                  <span className="text-coral-ink font-bold shrink-0">{c} ev</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

import type { InputTrackerData } from '../../types';
import type { WorkImpactData } from '../work-impact/lib/types';

/** One dot of the story is one work entry; every chapter sorts the same dots by one of these. */
export interface Count { name: string; count: number }
export interface StoryDay extends Count { projects: number }
export type Point = [x: number, y: number];
export type Family = 'claude' | 'gemini' | 'gpt' | 'others' | 'unnamed';

export interface StoryModel {
  days: StoryDay[];
  projects: Count[];
  models: Array<Count & { name: Family }>;
  hours: Array<{ hour: number; count: number }>;
  /** Cursor paths of the latest tracker events, in screen pixels. */
  trails: Point[][];
  typed: number;
  pasted: number;
  facts: {
    entries: number;
    first: string;
    last: string;
    streak: number;
    streakStart: string;
    peak: StoryDay;
    median: number;
    topShare: number;
    named: number;
    unnamed: number;
    leader?: Count & { name: Family };
    /** Entries in the project, model and hour counts that no day of the story holds. */
    undated: number;
  };
  hands?: {
    since: string;
    keystrokes: number;
    clicks: number;
    switches: number;
    mouseKm: number;
    keysPerEntry?: number;
    pathsFrom?: string;
    pathsTo?: string;
  };
}

const DAY_MS = 86_400_000;
const sum = (rows: Array<{ count: number }>) => rows.reduce((total, row) => total + row.count, 0);

export function modelFamily(name: string): Family {
  const low = name.toLowerCase();
  if (low.includes('claude')) return 'claude';
  if (low.includes('gemini') || low.includes('antigravity')) return 'gemini';
  if (/gpt|codex|^o3/.test(low)) return 'gpt';
  if (/swe-|cascade|devin|deepseek|mistral|glm|copilot/.test(low)) return 'others';
  return 'unnamed';
}

/** The days in a row with an entry, up to the last day that has one: today may only be starting. */
function currentStreak(days: StoryDay[]) {
  let start = days.length - 1;
  while (start > 0 && Date.parse(days[start].name) - Date.parse(days[start - 1].name) === DAY_MS) start -= 1;
  return { streak: days.length - start, streakStart: days[start].name };
}

function buildHands(input: InputTrackerData, days: StoryDay[], trailTimes: string[]): StoryModel['hands'] {
  const totals = input.totals ?? {};
  const hours = input.effective_window_hours;
  if (!input.generated_at || !hours || !totals.keystrokes) return undefined;
  const since = new Date(Date.parse(input.generated_at) - hours * 3_600_000).toISOString().slice(0, 10);
  // The day tracking began is only partly tracked, so entries are counted from the next one.
  const entries = sum(days.filter((day) => day.name > since));
  const times = [...trailTimes].sort();
  return {
    since,
    keystrokes: totals.keystrokes,
    clicks: totals.clicks ?? 0,
    switches: totals.context_switches ?? 0,
    mouseKm: (totals.mouse_distance_m ?? 0) / 1000,
    keysPerEntry: entries > 0 ? Math.round(totals.keystrokes / entries) : undefined,
    pathsFrom: times[0],
    pathsTo: times[times.length - 1],
  };
}

function readTrails(input: InputTrackerData | null) {
  const trails: Point[][] = [];
  const times: string[] = [];
  for (const event of input?.events ?? []) {
    const raw = event.event_type === 'natural_path' ? event.metrics?.mouse_path : undefined;
    if (!Array.isArray(raw)) continue;
    const points = raw.flatMap((point): Point[] =>
      typeof point?.x === 'number' && typeof point?.y === 'number' ? [[point.x, point.y]] : []);
    if (points.length < 2) continue;
    trails.push(points);
    if (event.timestamp) times.push(event.timestamp);
  }
  return { trails, times };
}

/** `null` when no day has an entry: there is no dot to draw. */
export function buildStory(work: WorkImpactData, input: InputTrackerData | null): StoryModel | null {
  const touched = new Map((work.contextSwitches ?? []).map((day) => [day.date, day.projects.length]));
  const days = work.daySeries
    .filter((day) => day.count > 0)
    .map((day) => ({ name: day.date, count: day.count, projects: touched.get(day.date) ?? 0 }));
  if (days.length === 0) return null;

  const projects = work.byProject.filter((row) => row.count > 0).map((row) => ({ name: row.label, count: row.count }));
  const hours = (work.byHour ?? []).map((row) => ({ hour: Number(row.label), count: row.count }));

  const byFamily: Record<Family, number> = { claude: 0, gemini: 0, gpt: 0, others: 0, unnamed: 0 };
  for (const row of work.agentData?.models ?? []) byFamily[modelFamily(row.label)] += row.count;
  const named = byFamily.claude + byFamily.gemini + byFamily.gpt + byFamily.others;
  const unnamed = Math.max(0, (work.agentData?.totalEvents ?? 0) - named);
  byFamily.unnamed = unnamed;
  const models = (Object.keys(byFamily) as Family[]).map((name) => ({ name, count: byFamily[name] }));
  const leader = models.filter((row) => row.name !== 'unnamed').reduce((best, row) => (row.count > best.count ? row : best));

  const entries = sum(days);
  const sorted = days.map((day) => day.count).sort((a, b) => a - b);
  const { trails, times } = readTrails(input);
  return {
    days,
    projects,
    models: named > 0 ? models : [],
    hours: sum(hours) > 0 ? hours : [],
    trails,
    typed: input?.totals?.chars_typed ?? 0,
    pasted: input?.totals?.chars_pasted ?? 0,
    facts: {
      entries,
      first: days[0].name,
      last: days[days.length - 1].name,
      ...currentStreak(days),
      peak: days.reduce((best, day) => (day.count > best.count ? day : best)),
      median: sorted[Math.floor(sorted.length / 2)],
      topShare: projects.length ? sum(projects.slice(0, 5)) / sum(projects) : 0,
      named,
      unnamed,
      leader: named > 0 ? leader : undefined,
      undated: Math.max(0, (work.agentData?.totalEvents ?? 0) - entries),
    },
    hands: input ? buildHands(input, days, times) : undefined,
  };
}

/** How many dots the stage needs: the largest number any chapter shows. */
export function dotCount(model: StoryModel): number {
  const points = model.trails.reduce((total, trail) => total + trail.length, 0);
  return Math.max(sum(model.days), sum(model.projects), sum(model.models), sum(model.hours), points);
}

export type ChapterId = 'galaxy' | 'days' | 'projects' | 'models' | 'hours' | 'trails' | 'pasted';

/** The chapters this data can tell. The tracker can be offline: its chapters then stay out. */
export function chaptersOf(model: StoryModel): ChapterId[] {
  const has: Record<ChapterId, boolean> = {
    galaxy: true,
    days: true,
    projects: model.projects.length > 0,
    models: model.models.length > 0,
    hours: model.hours.length > 0,
    trails: model.trails.length > 0 && model.hands !== undefined,
    pasted: model.typed > 0 && model.pasted > 0 && model.hands !== undefined,
  };
  return (Object.keys(has) as ChapterId[]).filter((id) => has[id]);
}

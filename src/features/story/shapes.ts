import { packEnclose, packSiblings } from 'd3-hierarchy';
import type { ChapterId, Family, Point, StoryModel } from './model';

/** Theme tokens a dot can take. A dot holds its place in this list. */
export const INKS = [
  'chart-1', 'chart-2', 'chart-3', 'chart-4', 'chart-5', 'chart-6', 'chart-other',
  'chart-ramp-1', 'chart-ramp-2', 'chart-ramp-3', 'chart-ramp-4', 'chart-ramp-5',
] as const;
const [IRIS, CORAL, , OCHRE] = [0, 1, 2, 3];
const OTHER = 6;
const RAMP = 7;
const FAMILY_INK: Record<Family, number> = { claude: 1, gemini: 0, gpt: 2, others: 3, unnamed: OTHER };

/** The words a drawing needs, in the page's language. */
export interface StoryWords {
  int: (n: number) => string;
  short: (n: number) => string;
  percent: (n: number) => string;
  hour: (h: number) => string;
  month: (date: Date) => string;
  day: (iso: string) => string;
  weekday: (iso: string) => string;
  family: Record<Family, string>;
  daysInARow: string;
  typed: string;
  pasted: string;
  screen: string;
  entries: (n: number) => string;
  projects: (n: number) => string;
  ofAll: (share: string) => string;
  characters: (n: string, perDot: string) => string;
}

export interface Label { x: number; y: number; text: string; tone?: 'quiet' | 'count' | 'big'; anchor?: 'start' | 'middle' }
export interface Outline { d: string; x: number; y: number; tone: 'streak' | 'edge' }
export interface Hit { group: number; title: string; text: string }

/** Where each dot goes in one chapter. Dots past `size` have no place in it and fade out. */
export interface Shape {
  size: number;
  x: Float32Array;
  y: Float32Array;
  r: Float32Array;
  ink: Uint8Array;
  alpha: Float32Array;
  group: Int32Array;
  /** Dims a crowded drawing, where glows add up to white. */
  glow: number;
  labels: Label[];
  outlines: Outline[];
  hit: (x: number, y: number) => Hit | null;
  galaxy?: { radius: number; q: Float32Array; angle: Float32Array; lift: Float32Array };
  trails?: { lines: Point[][]; along: Float32Array };
}

export interface Area { x: number; y: number; w: number; h: number; cx: number; cy: number; side: number }

/** Below this width the words sit under the drawing, not beside it. The stylesheet has the same limit. */
export const NARROW = 820;
const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const DAY_MS = 86_400_000;

/** The same scatter at every load. */
export const SCATTER = (() => {
  const out = new Float32Array(16384);
  let seed = 1311;
  for (let i = 0; i < out.length; i += 1) {
    seed = (seed * 16807) % 2147483647;
    out[i] = seed / 2147483647;
  }
  return out;
})();
export const scatter = (i: number) => SCATTER[i % SCATTER.length];

export function areaOf(width: number, height: number): Area {
  const box = width >= NARROW
    ? { x: width * 0.36 + 20, y: 64, w: width * 0.64 - 48, h: height - 104 }
    : { x: 16, y: 24, w: width - 32, h: height * 0.54 - 24 };
  return { ...box, cx: box.x + box.w / 2, cy: box.y + box.h / 2, side: Math.min(box.w, box.h) };
}

function blank(total: number): Shape {
  return {
    size: 0,
    x: new Float32Array(total), y: new Float32Array(total), r: new Float32Array(total),
    ink: new Uint8Array(total), alpha: new Float32Array(total), group: new Int32Array(total).fill(-1),
    glow: 1, labels: [], outlines: [], hit: () => null,
  };
}

function put(shape: Shape, x: number, y: number, r: number, ink: number, alpha: number, group: number) {
  const i = shape.size;
  if (i >= shape.x.length) return;
  shape.x[i] = x; shape.y[i] = y; shape.r[i] = r;
  shape.ink[i] = ink; shape.alpha[i] = alpha; shape.group[i] = group;
  shape.size += 1;
}

const around = (area: Area, r: number, angle: number): Point => [area.cx + r * Math.sin(angle), area.cy - r * Math.cos(angle)];
/** Distance from the middle, and the angle clockwise from the top. */
const polar = (area: Area, x: number, y: number): Point =>
  [Math.hypot(x - area.cx, y - area.cy), (Math.atan2(y - area.cy, x - area.cx) + Math.PI / 2 + TAU) % TAU];

function galaxy(shape: Shape, model: StoryModel, area: Area) {
  const n = model.facts.entries;
  const q = new Float32Array(n), angle = new Float32Array(n), lift = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    q[i] = ((i + 0.5) / n) ** 0.62;
    angle[i] = (i % 3) * TAU / 3 + q[i] * 5.2 + (scatter(i) - 0.5) * (1.5 - q[i]);
    lift[i] = (scatter(i * 7) - 0.5) * 0.22 * (1 - q[i] * 0.8);
    put(shape, area.cx, area.cy, area.side / 520 + scatter(i * 3) * area.side / 700, i % 11 === 0 ? CORAL : RAMP + 1 + (i % 4), 0.9, -1);
  }
  shape.galaxy = { radius: Math.min(area.w * 0.49, area.h * 0.66), q, angle, lift };
}

function dayWheel(shape: Shape, model: StoryModel, area: Area, words: StoryWords, width: number) {
  const { days, facts } = model;
  const start = Date.parse(facts.first);
  const indexOf = (iso: string) => Math.round((Date.parse(iso) - start) / DAY_MS);
  const length = indexOf(facts.last) + 1;
  const tight = area.side < 520;
  const inner = area.side * (tight ? 0.25 : 0.2);
  const pitch = area.side * (tight ? 0.22 : 0.28) / facts.peak.count;
  const gap = 0.1;
  const angleOf = (k: number) => gap / 2 + ((k + 0.5) / length) * (TAU - gap);
  shape.glow = Math.min(1, pitch * 0.42);

  const byIndex = new Map<number, number>();
  days.forEach((day, j) => {
    const k = indexOf(day.name);
    byIndex.set(k, j);
    for (let n = 0; n < day.count; n += 1) {
      const [x, y] = around(area, inner + n * pitch, angleOf(k));
      const ink = day === facts.peak ? CORAL : RAMP + Math.min(4, Math.floor((n / facts.peak.count) * 7));
      put(shape, x, y, Math.max(0.9, area.side / 640), ink, 0.95, j);
    }
  });

  const from = angleOf(indexOf(facts.streakStart)), to = angleOf(length - 1), rim = inner - 7;
  const [x0, y0] = [rim * Math.sin(from), -rim * Math.cos(from)], [x1, y1] = [rim * Math.sin(to), -rim * Math.cos(to)];
  shape.outlines.push({ d: `M${x0},${y0}A${rim},${rim} 0 ${to - from > Math.PI ? 1 : 0} 1 ${x1},${y1}`, x: area.cx, y: area.cy, tone: 'streak' });

  // Month names thin out as the story gets longer.
  const step = Math.max(tight ? 2 : 1, Math.ceil(length / 30 / 12));
  for (let k = 0, month = 0; k < length; k += 1) {
    const date = new Date(start + k * DAY_MS);
    if (date.getUTCDate() !== 1) continue;
    month += 1;
    if (month % step !== 0) continue;
    const [x, y] = around(area, inner - 26, angleOf(Math.min(k + 14, length - 1)));
    shape.labels.push({ x, y: y + 4, text: words.month(date), tone: 'quiet' });
  }
  shape.labels.push({ x: area.cx, y: area.cy + 4, text: words.int(facts.streak), tone: 'big' });
  shape.labels.push({ x: area.cx, y: area.cy + 25, text: words.daysInARow, tone: 'quiet' });
  const [px, py] = around(area, inner + facts.peak.count * pitch + 16, angleOf(indexOf(facts.peak.name)));
  shape.labels.push({ x: Math.max(48, Math.min(px, width - 48)), y: py + 4, text: words.int(facts.peak.count) });

  shape.hit = (x, y) => {
    const [r, angle] = polar(area, x, y);
    if (r < inner - 6 || r > area.side * 0.52) return null;
    const j = byIndex.get(Math.round(((angle - gap / 2) / (TAU - gap)) * length - 0.5));
    return j === undefined ? null : { group: j, title: words.weekday(days[j].name), text: `${words.entries(days[j].count)}, ${words.projects(days[j].projects)}` };
  };
}

function projectClusters(shape: Shape, model: StoryModel, area: Area, words: StoryWords) {
  const circles = packSiblings(model.projects.map((project) => ({ r: Math.sqrt(project.count) + 0.9 })));
  const bounds = packEnclose(circles);
  const scale = area.side / 2 / bounds.r;
  const clusters = circles.map((circle, j) => ({
    x: area.cx + (circle.x - bounds.x) * scale,
    y: area.cy + (circle.y - bounds.y) * scale,
    r: Math.sqrt(model.projects[j].count) * scale * 0.97,
  }));
  clusters.forEach((cluster, j) => {
    const { name, count } = model.projects[j];
    for (let n = 0; n < count; n += 1) {
      const r = cluster.r * Math.sqrt((n + 0.5) / count), angle = n * GOLDEN;
      put(shape, cluster.x + r * Math.cos(angle), cluster.y + r * Math.sin(angle), scale * 0.52, Math.min(j, OTHER), j < OTHER ? 0.95 : 0.7, j);
    }
    if (name.length * 6.8 < cluster.r * 2.2) {
      shape.labels.push({ x: cluster.x, y: cluster.y - 1, text: name }, { x: cluster.x, y: cluster.y + 16, text: words.int(count), tone: 'count' });
    }
  });
  shape.hit = (x, y) => {
    const j = clusters.findIndex((cluster) => Math.hypot(x - cluster.x, y - cluster.y) < cluster.r + 3);
    return j < 0 ? null : { group: j, title: model.projects[j].name, text: words.entries(model.projects[j].count) };
  };
}

function modelRows(shape: Shape, model: StoryModel, area: Area, words: StoryWords) {
  const rows = model.models;
  const max = Math.max(...rows.map((row) => row.count)), all = rows.reduce((total, row) => total + row.count, 0);
  const rowHeight = Math.min(area.h / rows.length, 150), top = area.cy - (rowHeight * rows.length) / 2, bar = rowHeight - 34;
  const ideal = Math.sqrt((area.w * bar) / max);
  const deep = Math.max(1, Math.floor(bar / ideal));
  const pitch = Math.min(ideal, area.w / Math.ceil(max / deep));
  rows.forEach((row, j) => {
    const y = top + j * rowHeight + 26;
    for (let n = 0; n < row.count; n += 1) {
      put(shape, area.x + (Math.floor(n / deep) + 0.5) * pitch, y + ((n % deep) + 0.5) * pitch, pitch * 0.36, FAMILY_INK[row.name], row.name === 'unnamed' ? 0.75 : 0.95, j);
    }
    shape.labels.push({ x: area.x, y: y - 9, text: `${words.family[row.name]}  ${words.int(row.count)}`, anchor: 'start' });
  });
  shape.hit = (x, y) => {
    const j = Math.floor((y - top) / rowHeight), row = rows[j];
    return !row || x < area.x ? null : { group: j, title: words.family[row.name], text: `${words.entries(row.count)}, ${words.ofAll(words.percent(row.count / all))}` };
  };
}

function hourClock(shape: Shape, model: StoryModel, area: Area, words: StoryWords) {
  const counts = model.hours.map((row) => row.count), max = Math.max(...counts), min = Math.min(...counts);
  const across = 9, inner = area.side * 0.21, pitch = (area.side * 0.28) / Math.ceil(max / across), sector = TAU / 24;
  model.hours.forEach(({ hour, count }, j) => {
    const ink = count === max ? CORAL : count === min ? OCHRE : IRIS;
    for (let n = 0; n < count; n += 1) {
      const angle = (hour - 0.5 + 0.07 + (((n % across) + 0.5) / across) * 0.86) * sector;
      const [x, y] = around(area, inner + Math.floor(n / across) * pitch, angle);
      put(shape, x, y, Math.max(1, area.side / 430), ink, 0.95, j);
    }
    if (hour % 6 === 0) {
      const [x, y] = around(area, inner - 30, hour * sector);
      shape.labels.push({ x, y: y + 4, text: words.hour(hour), tone: 'quiet' });
    }
    if (count === max || count === min) {
      const [x, y] = around(area, inner + Math.ceil(count / across) * pitch + 16, hour * sector);
      shape.labels.push({ x, y: y + 4, text: words.int(count) });
    }
  });
  shape.hit = (x, y) => {
    const [r, angle] = polar(area, x, y);
    if (r < inner - 6 || r > area.side * 0.52) return null;
    const hour = Math.round(angle / sector) % 24, j = model.hours.findIndex((row) => row.hour === hour);
    return j < 0 ? null : { group: j, title: `${words.hour(hour)} – ${words.hour((hour + 1) % 24)}`, text: words.entries(model.hours[j].count) };
  };
}

function cursorTrails(shape: Shape, model: StoryModel, area: Area, words: StoryWords) {
  // The tracker gives pixels, not the size of the screen: the smallest usual one that holds them all.
  const points = model.trails.flat();
  const reachX = Math.max(...points.map((point) => point[0])), reachY = Math.max(...points.map((point) => point[1]));
  const [screenW, screenH] = [[1920, 1080], [2560, 1440], [3840, 2160]].find(([w, h]) => reachX <= w && reachY <= h) ?? [reachX, reachY];
  const scale = Math.min(area.w / screenW, area.h / screenH);
  const x0 = area.cx - (screenW * scale) / 2, y0 = area.cy - (screenH * scale) / 2, w = screenW * scale, h = screenH * scale;
  const along = new Float32Array(shape.x.length);
  const lines = model.trails.map((trail, j) => trail.map(([px, py], n): Point => {
    const x = x0 + px * scale, y = y0 + py * scale;
    along[shape.size] = n / trail.length;
    put(shape, x, y, Math.max(0.8, 2.6 * scale), j % 5 === 0 ? CORAL : RAMP + 1 + (j % 4), 0.8, j);
    return [x, y];
  }));
  shape.trails = { lines, along };
  shape.outlines.push({ d: `M10,0H${w - 10}a10,10 0 0 1 10,10V${h - 10}a10,10 0 0 1 -10,10H10a10,10 0 0 1 -10,-10V10a10,10 0 0 1 10,-10Z`, x: x0, y: y0, tone: 'edge' });
  shape.labels.push({ x: x0, y: y0 + h + 22, text: `${words.screen}, ${screenW} × ${screenH}`, tone: 'quiet', anchor: 'start' });
}

function pasteDisc(shape: Shape, model: StoryModel, area: Area, words: StoryWords) {
  const total = shape.x.length, all = model.typed + model.pasted;
  const typed = Math.round((total * model.typed) / all), radius = area.side * 0.49, core = radius * Math.sqrt(typed / total);
  const size = radius / 2.14 / Math.sqrt(total);
  for (let n = 0; n < total; n += 1) {
    const r = radius * Math.sqrt((n + 0.5) / total), angle = n * GOLDEN, own = n < typed;
    const ink = own ? CORAL : RAMP + 1 + Math.min(2, Math.floor(((r - core) / (radius - core)) * 2 + scatter(n)));
    put(shape, area.cx + r * Math.cos(angle), area.cy + r * Math.sin(angle), size, ink, 0.95, own ? 0 : 1);
  }
  const middle = area.cy - (core + radius) / 2;
  shape.labels.push(
    { x: area.cx, y: area.cy, text: words.typed }, { x: area.cx, y: area.cy + 17, text: words.short(model.typed), tone: 'count' },
    { x: area.cx, y: middle, text: words.pasted }, { x: area.cx, y: middle + 17, text: words.short(model.pasted), tone: 'count' },
  );
  shape.hit = (x, y) => {
    const [r] = polar(area, x, y);
    if (r > radius) return null;
    const own = r < core;
    return { group: own ? 0 : 1, title: own ? words.typed : words.pasted, text: words.characters(words.int(own ? model.typed : model.pasted), words.int(Math.round(all / total))) };
  };
}

export function buildShape(chapter: ChapterId, model: StoryModel, total: number, width: number, height: number, words: StoryWords): Shape {
  const shape = blank(total), area = areaOf(width, height);
  if (chapter === 'galaxy') galaxy(shape, model, area);
  else if (chapter === 'days') dayWheel(shape, model, area, words, width);
  else if (chapter === 'projects') projectClusters(shape, model, area, words);
  else if (chapter === 'models') modelRows(shape, model, area, words);
  else if (chapter === 'hours') hourClock(shape, model, area, words);
  else if (chapter === 'trails') cursorTrails(shape, model, area, words);
  else pasteDisc(shape, model, area, words);
  return shape;
}

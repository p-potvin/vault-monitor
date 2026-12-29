import { describe, expect, it } from 'vitest';
import type { InputTrackerData } from '../../../types';
import type { WorkImpactData } from '../../work-impact/lib/types';
import { buildStory, chaptersOf, dotCount, modelFamily } from '../model';
import { buildShape, type StoryWords } from '../shapes';

const work = {
  daySeries: [
    { date: '2026-05-01', count: 3 },
    { date: '2026-05-02', count: 0 },
    { date: '2026-05-03', count: 5 },
    { date: '2026-05-04', count: 2 },
    { date: '2026-05-05', count: 0 },
  ],
  contextSwitches: [{ date: '2026-05-03', switches: 1, projects: ['a', 'b'] }],
  byProject: [{ label: 'a', count: 7 }, { label: 'b', count: 4 }],
  byHour: [{ label: '09', count: 8 }, { label: '17', count: 3 }],
  agentData: { totalEvents: 11, models: [{ label: 'Claude Opus 5', count: 6 }, { label: 'GPT-5', count: 2 }, { label: 'README.md', count: 1 }] },
} as unknown as WorkImpactData;

const input: InputTrackerData = {
  generated_at: '2026-05-05T12:00:00Z',
  effective_window_hours: 60,
  totals: { keystrokes: 700, clicks: 9, context_switches: 4, mouse_distance_m: 1500, chars_typed: 100, chars_pasted: 300 },
  events: [
    { event_type: 'natural_path', timestamp: '2026-05-05T10:00:00Z', metrics: { mouse_path: [{ x: 1, y: 2 }, { x: 30, y: 40 }, { x: 'bad' }] } },
    { event_type: 'natural_path', metrics: { mouse_path: [{ x: 1, y: 2 }] } },
    { event_type: 'minute_rollup', metrics: {} },
  ],
};

const words = new Proxy({ family: {} }, { get: (own, key) => (key in own ? own[key as 'family'] : typeof key === 'string' && ['daysInARow', 'typed', 'pasted', 'screen'].includes(key) ? key : String) }) as unknown as StoryWords;

describe('buildStory', () => {
  it('keeps the days that have entries, and ends the streak on the last of them', () => {
    const story = buildStory(work, input)!;
    expect(story.days.map((day) => day.name)).toEqual(['2026-05-01', '2026-05-03', '2026-05-04']);
    expect(story.facts).toMatchObject({ entries: 10, streak: 2, streakStart: '2026-05-03', median: 3, undated: 1 });
    expect(story.facts.peak).toEqual({ name: '2026-05-03', count: 5, projects: 2 });
  });

  it('counts an entry without a real model name as unnamed', () => {
    const story = buildStory(work, input)!;
    expect(story.facts).toMatchObject({ named: 8, unnamed: 3, leader: { name: 'claude', count: 6 } });
    expect(modelFamily('Gemini 3.5 Flash')).toBe('gemini');
    expect(modelFamily('Unknown')).toBe('unnamed');
  });

  it('compares keystrokes with the entries of the tracked days only', () => {
    // Tracking began on May 3 at midnight, so only May 4 is a full tracked day.
    expect(buildStory(work, input)!.hands).toMatchObject({ since: '2026-05-03', mouseKm: 1.5, keysPerEntry: 350 });
  });

  it('leaves out the tracker chapters when the tracker has nothing', () => {
    expect(chaptersOf(buildStory(work, null)!)).toEqual(['galaxy', 'days', 'projects', 'models', 'hours']);
    expect(chaptersOf(buildStory(work, input)!)).toEqual(['galaxy', 'days', 'projects', 'models', 'hours', 'trails', 'pasted']);
  });

  it('has no story without entries', () => {
    expect(buildStory({ ...work, daySeries: [] }, input)).toBeNull();
  });
});

describe('buildShape', () => {
  const story = buildStory(work, input)!;
  const total = dotCount(story);
  const sizes = { galaxy: 10, days: 10, projects: 11, models: 11, hours: 11, trails: 2, pasted: total };

  it.each(chaptersOf(story))('gives each dot of %s one finite place', (chapter) => {
    for (const [width, height] of [[1400, 1000], [400, 800]]) {
      const shape = buildShape(chapter, story, total, width, height, words);
      expect(shape.size).toBe(sizes[chapter]);
      expect([...shape.x, ...shape.y, ...shape.r].every(Number.isFinite)).toBe(true);
    }
  });

  it('finds the day under the pointer', () => {
    const shape = buildShape('days', story, total, 1400, 1000, words);
    expect(shape.hit(shape.x[4], shape.y[4])?.group).toBe(1);
    expect(shape.hit(0, 0)).toBeNull();
  });
});

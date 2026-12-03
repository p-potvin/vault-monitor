import { vi, describe, expect, it, beforeAll, afterAll } from "vitest";
import { adaptWorkImpact } from "../../api";

describe("adaptWorkImpact", () => {
  beforeAll(() => {
    vi.stubGlobal("fetch", vi.fn(async () => {
      return {
        ok: true,
        json: async () => [
          { canonical: "vaultwares-api", isFork: false, aliases: ["vaultwares-pipelines"] },
          { canonical: "vaultwares-media-processing", isFork: false, aliases: ["vault-video-enhancer"] },
          { canonical: "vaultwares-realtime", isFork: false, aliases: ["realtime-stt"] },
          { canonical: "OneTrainer", isFork: true, aliases: [] },
          { canonical: "video-depth-anything", isFork: true, aliases: [] },
          { canonical: "vault-explorer", isFork: false, aliases: [] },
          { canonical: "vault-monitor", isFork: false, aliases: [] },
          { canonical: "legacy-thing", isFork: false, aliases: [] },
          { canonical: "vault-flows", isFork: false, aliases: [] }
        ]
      }
    }));
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("maps live ledger series while tolerating optional snapshot metrics", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 12, activeDays: 2, projects: 1 },
        series: {
          days: [{ day: "2026-06-24", entries: 5 }, { day: "2026-06-25", entries: 7 }],
          projects: [{ project: "vault-monitor", entries: 12 }],
          kinds: [{ kind: "code-change", count: 12 }],
          months: [{ month: "2026-06", count: 12 }],
        },
      },
    });

    expect(result.totalEvents).toBe(12);
    expect(result.daySeries.find(d => d.date === "2026-06-25")).toEqual({ date: "2026-06-25", count: 7 });
    expect(result.byProject[0]).toEqual({ label: "vault-monitor", count: 12 });
    expect(result.byKind[0]).toEqual({ label: "code-change", count: 12 });
  });

  it("normalizes aliased project names and drops forks", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 100, activeDays: 1, projects: 5 },
        series: {
          days: [{ day: "2026-06-25", entries: 100, projects: ["vaultwares-pipelines", "vault-video-enhancer", "realtime-stt", "OneTrainer", "video-depth-anything"] }],
          projects: [
            { project: "vaultwares-pipelines",   entries: 40 },
            { project: "vault-video-enhancer",   entries: 30 },
            { project: "realtime-stt",           entries: 20 },
            { project: "OneTrainer",             entries: 7  },
            { project: "video-depth-anything",   entries: 3  },
          ],
          kinds: [], months: [],
        },
      },
    });
    const labels = result.byProject.map(p => p.label);
    expect(labels).toContain("vaultwares-api");
    expect(labels).toContain("vaultwares-media-processing");
    expect(labels).toContain("vaultwares-realtime");
    expect(labels).not.toContain("OneTrainer");
    expect(labels).not.toContain("video-depth-anything");
    expect(result.totalProjects).toBe(3);
  });

  it("normalizes user-advised project aliases (tailnet-sync, pro-realism, mini-omni, etc.)", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 8, activeDays: 1, projects: 8 },
        series: {
          days: [{ day: "2026-06-25", entries: 8 }],
          projects: [
            { project: "tailnet-sync", entries: 1 },
            { project: "pro-realism", entries: 1 },
            { project: "mini-omni", entries: 1 },
            { project: "ColONEL-KFC", entries: 1 },
            { project: "Mai-ViBo-2ruViSum-AIO", entries: 1 },
            { project: "openclaw", entries: 1 },
            { project: "thoughts/memories", entries: 1 },
            { project: "Prelanding-Page", entries: 1 },
          ],
          kinds: [], months: [],
        },
      },
    });
    const projMap = new Map(result.byProject.map(p => [p.label, p.count]));
    expect(projMap.get("General Tasks")).toBe(2); // tailnet-sync + openclaw
    expect(projMap.get("huggingface-spaces")).toBe(1); // pro-realism
    expect(projMap.get("vault-cacophony")).toBe(1); // mini-omni
    expect(projMap.get("colonel-kfc")).toBe(1); // ColONEL-KFC
    expect(projMap.get("Mai-ViBo-2ruViSum-AIO")).toBe(1); // Mai-ViBo-2ruViSum-AIO
    expect(projMap.get("thoughts")).toBe(1); // thoughts/memories
    expect(projMap.get("prelanding-page")).toBe(1); // Prelanding-Page
  });

  it("drops events before the VaultWares foundation cutoff (2026-03-11)", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 1000, activeDays: 99, projects: 10 },
        series: {
          days: [
            { day: "2026-01-15", entries: 5,   projects: ["legacy-thing"] },
            { day: "2026-03-10", entries: 8,   projects: ["legacy-thing"] },
            { day: "2026-03-11", entries: 20,  projects: ["vault-explorer"] },
            { day: "2026-06-25", entries: 12,  projects: ["vault-explorer"] },
          ],
          projects: [{ project: "vault-explorer", entries: 32 }, { project: "legacy-thing", entries: 13 }],
          kinds: [], months: [],
        },
      },
    });
    expect(result.rangeStart).toBe("2026-03-11");
    expect(result.totalEvents).toBe(32);
    expect(result.daySeries[0].date).toBe("2026-03-11");
  });

  it("renders busiestWeek as a human date range, not an ISO week label", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-04-26T08:00:00Z",
      data: {
        totals: { events: 100, activeDays: 1, projects: 1 },
        series: {
          days: [{ day: "2026-04-24", entries: 100 }],
          projects: [{ project: "vault-flows", entries: 100 }],
          kinds: [], months: [],
        },
      },
    });
    expect(result.busiestWeek).toMatch(/^[A-Z][a-z]{2} \d{1,2}/);
    expect(result.busiestWeek).not.toMatch(/W\d{2}/);
  });

  it("regroups rare or duplicate kinds into canonical kinds", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 10, activeDays: 1, projects: 1 },
        series: {
          days: [{ day: "2026-06-25", entries: 10 }],
          projects: [{ project: "vault-monitor", entries: 10 }],
          kinds: [
            { kind: "code-change", count: 4 },
            { kind: "deploy", count: 2 },
            { kind: "release", count: 1 },
            { kind: "bug", count: 1 },
            { kind: "docs", count: 1 },
            { kind: "config", count: 1 },
          ],
          months: [{ month: "2026-06", count: 10 }],
        },
      },
    });
    const kinds = result.byKind.reduce((acc, k) => ({ ...acc, [k.label]: k.count }), {} as Record<string, number>);
    expect(kinds["devops"]).toBe(4); // deploy (2) + release (1) + config (1)
    expect(kinds["code-change"]).toBe(4); // code-change (4)
    expect(kinds["bug"]).toBe(1); // bug (1)
    expect(kinds["documentation"]).toBe(1); // docs (1)
    expect(kinds["deploy"]).toBeUndefined();
    expect(kinds["release"]).toBeUndefined();
    expect(kinds["config"]).toBeUndefined();
  });

  it("calculates byMonth directly from daySeries matching totalEvents exactly", async () => {
    const result = await adaptWorkImpact({
      generated_at: "2026-06-25T08:00:00Z",
      data: {
        totals: { events: 30, activeDays: 2, projects: 1 },
        series: {
          days: [
            { day: "2026-03-05", entries: 5 }, // pre-cutoff, must be ignored
            { day: "2026-03-15", entries: 15 },
            { day: "2026-04-10", entries: 10 },
          ],
          projects: [{ project: "vault-monitor", entries: 25 }],
          kinds: [{ kind: "code-change", count: 25 }],
          months: [
            { month: "2026-03", count: 20 }, // has pre-cutoff noise in raw series
            { month: "2026-04", count: 10 },
          ],
        },
      },
    });
    const totalByMonth = result.byMonth.reduce((sum, m) => sum + m.count, 0);
    expect(totalByMonth).toBe(result.totalEvents);
    expect(result.totalEvents).toBe(25);
    const march = result.byMonth.find(m => m.label === "2026-03");
    expect(march?.count).toBe(15);
  });
});

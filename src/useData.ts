import { useCallback, useEffect, useState } from "react";
import { getAiRuns, getAiSessions, getChanges, getInputTracker, getTimeline, getTimelineSpools, getWorkImpact } from "./api";
import type { ChangeEvent, InputTrackerData } from "./types";
import type { AiSessionsData } from "./features/ai-sessions/types";
import type { AiRunsData } from "./features/ai-runs/types";
import type { MinuteRollup, TimelineData } from "./features/timeline-evolution/types";
import type { WorkImpactData } from "./features/work-impact/lib/types";

function useRequest<T>(request: (signal: AbortSignal) => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setData(null);
    request(controller.signal)
      .then(setData)
      .catch((reason: Error) => {
        if (reason.name !== "AbortError") setError(reason.message);
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, [request]);
  return { data, loading, error };
}

export function useWorkImpactData() {
  return useRequest<WorkImpactData>(getWorkImpact);
}

export function useChangesData() {
  const state = useRequest<ChangeEvent[]>(getChanges);
  return { events: state.data ?? [], loading: state.loading, error: state.error };
}

export function useAiSessionsData(months = 12) {
  const request = useCallback((signal: AbortSignal) => getAiSessions(signal, months), [months]);
  return useRequest<AiSessionsData>(request);
}

export function useAiRunsData(days = 30) {
  const request = useCallback((signal: AbortSignal) => getAiRuns(signal, days), [days]);
  return useRequest<AiRunsData>(request);
}

export function useInputTrackerData(hours = 168) {
  const request = useCallback((signal: AbortSignal) => getInputTracker(signal, hours), [hours]);
  return useRequest<InputTrackerData>(request);
}

export function useTimelineData() {
  return useRequest<TimelineData>(getTimeline);
}

// Playback goes through many days a second: only a day that stays on screen this long is downloaded.
const SPOOL_DELAY_MS = 250;

/** One day's minute by minute records, kept once downloaded. `recorded`: whether that day has any. */
export function useTimelineSpools(day: string, recorded: boolean) {
  const [known, setKnown] = useState<Record<string, MinuteRollup[]>>({});
  const [failed, setFailed] = useState("");
  const missing = recorded && !known[day];
  useEffect(() => {
    if (!missing) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      getTimelineSpools(day, controller.signal)
        .then((minutes) => setKnown((before) => ({ ...before, [day]: minutes })))
        .catch((reason: Error) => {
          if (reason.name !== "AbortError") setFailed(day);
        });
    }, SPOOL_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [day, missing]);
  return { spools: known[day] ?? [], loading: missing && failed !== day };
}

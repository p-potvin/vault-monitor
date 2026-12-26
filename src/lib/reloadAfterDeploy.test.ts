import { describe, expect, it, vi } from "vitest";
import { reloadAfterDeploy } from "./reloadAfterDeploy";

describe("reloadAfterDeploy", () => {
  it("reloads once when a tab's file is gone, and again only after a pause", () => {
    const page = new EventTarget();
    const kept = new Map<string, string>();
    const storage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } as unknown as Storage;
    const reload = vi.fn();
    let time = 1_000_000;
    reloadAfterDeploy(page, storage, reload, () => time);
    const fail = () => page.dispatchEvent(new Event("vite:preloadError", { cancelable: true }));

    expect(fail()).toBe(false); // handled: the error is not thrown
    expect(reload).toHaveBeenCalledTimes(1);

    time += 5_000;
    expect(fail()).toBe(true); // a real error this time
    expect(reload).toHaveBeenCalledTimes(1);

    time += 60_000;
    fail();
    expect(reload).toHaveBeenCalledTimes(2);
  });
});

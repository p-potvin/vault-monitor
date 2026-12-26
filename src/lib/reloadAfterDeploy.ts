const KEY = "vault-monitor-reloaded-at";
const PAUSE_MS = 30_000;

/**
 * A deployment replaces the files of the tabs. A page opened before it cannot load the tabs it has not shown yet:
 * it reloads to get the new version. At most once per 30 s, so a file that is really missing cannot loop.
 */
export function reloadAfterDeploy(target: EventTarget, storage: Storage, reload: () => void, now = Date.now) {
  target.addEventListener("vite:preloadError", (event) => {
    if (now() - Number(storage.getItem(KEY) ?? 0) < PAUSE_MS) return;
    storage.setItem(KEY, String(now()));
    event.preventDefault();
    reload();
  });
}

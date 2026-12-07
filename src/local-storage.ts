/** localStorage access that never throws (blocked, full, or jsdom without
 *  storage). Every UI persistence call site funnels through these three so the
 *  try/catch noise lives in exactly one place. */

export function lsGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function lsSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage full or blocked — persistence is best-effort everywhere
  }
}

export function lsRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore
  }
}

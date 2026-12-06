import { useEffect, useState } from 'react';

/** The one compact-viewport breakpoint used across the UI (phones). */
export const COMPACT_QUERY = '(max-width: 720px)';

/** Reactive matchMedia hook: true while the viewport matches the query
 *  (rotation-safe — no render-time snapshot). */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** True on phone-width viewports (≤ 720 px). */
export function useIsCompact(): boolean {
  return useMediaQuery(COMPACT_QUERY);
}

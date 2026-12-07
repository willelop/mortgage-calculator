/**
 * Minimal DE/EN i18n for the UI.
 *
 * - Language resolves in this order: explicit localStorage → browser language
 *   (de → 'de', otherwise 'en') → 'en'.
 * - The UI re-renders through `useLang()` (a store + useSyncExternalStore).
 * - Parameter labels/help keep their English strings in `engine/params.ts` and
 *   are localized through `labelOf`/`helpOf` — params.ts stays the single
 *   source of truth (no key is ever duplicated elsewhere).
 */

import { useSyncExternalStore } from 'react';
import { lsGet, lsSet } from './local-storage';

export type Lang = 'de' | 'en';

const LANG_KEY = 'buyvsrent.lang';

function initialLang(): Lang {
  const saved = lsGet(LANG_KEY);
  if (saved === 'de' || saved === 'en') return saved;
  return navigator.language?.toLowerCase().startsWith('de') ? 'de' : 'en';
}

let current: Lang = initialLang();
document.documentElement.lang = current === 'de' ? 'de' : 'en';

const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === current) return;
  current = lang;
  lsSet(LANG_KEY, lang); // best effort — ignored when storage is blocked
  document.documentElement.lang = lang;
  listeners.forEach((f) => f());
}

function subscribe(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** Reactive language for components. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang);
}

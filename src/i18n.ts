/**
 * Minimal DE/EN/ES/IT i18n for the UI.
 *
 * - Language resolves in this order: explicit localStorage → browser language
 *   (de → 'de', es → 'es', it → 'it', otherwise 'en') → 'en'.
 * - The UI re-renders through `useLang()` (a store + useSyncExternalStore).
 * - Parameter labels/help keep their English strings in `engine/params.ts` and
 *   are localized through `labelOf`/`helpOf` — params.ts stays the single
 *   source of truth (no key is ever duplicated elsewhere).
 */

import { useSyncExternalStore } from 'react';
import { lsGet, lsSet } from './local-storage';

export type Lang = 'de' | 'en' | 'es' | 'it';

const LANGS: readonly Lang[] = ['de', 'en', 'es', 'it'];

const LANG_KEY = 'buyvsrent.lang';

function initialLang(): Lang {
  const saved = lsGet(LANG_KEY);
  if (saved && (LANGS as readonly string[]).includes(saved)) return saved as Lang;
  const nav = navigator.language?.toLowerCase() ?? 'en';
  if (nav.startsWith('de')) return 'de';
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('it')) return 'it';
  return 'en';
}

/** Toolbar language cycle: de → en → es → it → de. */
export function nextLang(l: Lang): Lang {
  return l === 'de' ? 'en' : l === 'en' ? 'es' : l === 'es' ? 'it' : 'de';
}

let current: Lang = initialLang();
document.documentElement.lang = current;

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

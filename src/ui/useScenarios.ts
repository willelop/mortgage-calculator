import { useMemo, useState } from 'react';
import { ParamState } from '../engine/params';
import { ScenarioResult, runScenario } from '../engine/simulate';
import {
  applyPreset, PRESETS,
} from '../engine/presets';
import {
  localStorageSave, localStorageLoad, localStorageNames, localStorageDelete,
} from '../engine/state-io';

/** Prefix marking a locally saved scenario in the preset select. */
export const LOCAL_PREFIX = '__local:';

interface Args {
  /** current ParamState (read at action time, not hook time) */
  getState: () => ParamState;
  /** the one funnel for applying a new ParamState (state + scenario + sensitivity) */
  applyState: (s: ParamState) => void;
  onToast: (msg: string) => void;
  /** localized toast texts */
  toasts: { loaded: (name: string) => string; saved: (name: string) => string; cleared: string };
}

/** Saved scenarios, presets and the compare selection (roadmap v4 1b).
 *  All `__local:` naming, localStorage bookkeeping and preset application live
 *  here; the app shell only wires the results to the Toolbar/modals. */
export function useScenarios({ getState, applyState, onToast, toasts }: Args) {
  const [preset, setPreset] = useState('');
  const [savedNames, setSavedNames] = useState<string[]>(() => localStorageNames());
  // scenario comparison (roadmap 4c): name of a saved scenario shown side by side
  const [compareName, setCompareName] = useState<string | null>(null);

  const load = (name: string) => {
    const s = localStorageLoad(name);
    if (s) {
      applyState(s);
      setPreset(`${LOCAL_PREFIX}${name}`);
      onToast(toasts.loaded(name));
    }
  };

  const onPreset = (name: string) => {
    setPreset(name);
    if (!name) return;
    if (name.startsWith(LOCAL_PREFIX)) {
      load(name.slice(LOCAL_PREFIX.length));
      return;
    }
    const p = PRESETS.find((x) => x.name === name);
    if (p) {
      applyState(applyPreset(getState(), p));
    }
  };

  /** Suggested name for the save dialog: the current local preset, else the fallback. */
  const suggestedName = (fallback: string) =>
    preset.startsWith(LOCAL_PREFIX) ? preset.slice(LOCAL_PREFIX.length) : preset || fallback;

  const save = (name: string) => {
    localStorageSave(name, getState());
    setSavedNames(localStorageNames());
    setPreset(`${LOCAL_PREFIX}${name}`);
    onToast(toasts.saved(name));
  };

  const deleteOne = (name: string) => {
    localStorageDelete(name);
    setSavedNames(localStorageNames());
    if (preset === `${LOCAL_PREFIX}${name}`) setPreset('');
    if (compareName === name) setCompareName(null);
  };

  const clearAll = () => {
    localStorageNames().forEach(localStorageDelete);
    setSavedNames([]);
    if (preset.startsWith(LOCAL_PREFIX)) setPreset('');
    setCompareName(null);
    onToast(toasts.cleared);
  };

  // scenario comparison (roadmap 4c): run the saved scenario once per selection
  const compareResult = useMemo<ScenarioResult | null>(() => {
    if (!compareName) return null;
    const saved = localStorageLoad(compareName);
    return saved ? runScenario(saved) : null;
  }, [compareName]);

  return {
    preset, savedNames, compareName, compareResult,
    onPreset, suggestedName, save, deleteOne, clearAll, load, setCompareName,
  };
}

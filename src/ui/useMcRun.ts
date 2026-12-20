import { useCallback, useEffect, useRef, useState } from 'react';
import { ParamState } from '../engine/params';
import { McResult, runMonteCarlo } from '../engine/monte-carlo';

interface Args {
  /** current ParamState (read at run time — the worker completion may lag renders) */
  getState: () => ParamState;
  /** deterministic recompute (scenario + sensitivity) */
  refresh: (s: ParamState) => void;
  /** store the MC result */
  setMc: (m: McResult | null) => void;
  /** called after a completed run (switch to the results tab) */
  onDone: () => void;
  /** show the error modal */
  onError: (msg: string) => void;
  /** localized "Monte Carlo failed: " prefix */
  errorPrefix: string;
  runs: number;
  seed: number;
}

/** Monte-Carlo run plumbing (roadmap v4 1c): worker lifecycle, run ids,
 *  progress, cancel, and the no-Worker inline fallback. Since roadmap v9
 *  (live single-flow), the nominal scenario recomputes live on every edit —
 *  ▶ Run is the explicit MC action only. `runNominal` remains available for
 *  callers that need an explicit deterministic re-run. */
export function useMcRun(args: Args) {
  const [running, setRunning] = useState<'nominal' | 'mc' | null>(null);
  const [mcProgress, setMcProgress] = useState<number | null>(null);

  // latest args for long-lived worker callbacks (runs/seed/errorPrefix change)
  const argsRef = useRef(args);
  argsRef.current = args;

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  const getWorker = useCallback((): Worker => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL('../mc-worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent) => {
      const msg = e.data as { type: string; id: number; fraction?: number; result?: McResult; error?: string };
      if (msg.type === 'progress') {
        if (msg.id === runIdRef.current) setMcProgress(msg.fraction ?? 0);
        return;
      }
      if (msg.type === 'done') {
        if (msg.id === runIdRef.current) {
          argsRef.current.setMc(msg.result ?? null);
          argsRef.current.refresh(argsRef.current.getState());
          argsRef.current.onDone();
        }
        setMcProgress(null);
        setRunning(null);
        return;
      }
      if (msg.type === 'error') {
        if (msg.error && msg.error !== 'cancelled') {
          argsRef.current.onError(argsRef.current.errorPrefix + msg.error);
        }
        setMcProgress(null);
        setRunning(null);
      }
    };
    w.onerror = () => {
      setMcProgress(null);
      setRunning(null);
    };
    workerRef.current = w;
    return w;
    // language only affects the error text shown — safe to read at first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runNominal = useCallback(() => {
    setRunning('nominal');
    setTimeout(() => {
      argsRef.current.refresh(argsRef.current.getState());
      setRunning(null);
      argsRef.current.onDone();
    }, 10);
  }, []);

  const runMc = useCallback(() => {
    const { getState, runs, seed } = argsRef.current;
    // Sync fallback (no Worker support): run inline as before.
    if (typeof Worker === 'undefined') {
      setRunning('mc');
      setTimeout(() => {
        try {
          const res = runMonteCarlo(getState(), { runs, seed });
          argsRef.current.setMc(res);
          argsRef.current.refresh(getState());
          argsRef.current.onDone();
        } finally {
          setRunning(null);
        }
      }, 10);
      return;
    }
    setRunning('mc');
    setMcProgress(0);
    const id = ++runIdRef.current;
    getWorker().postMessage({ type: 'run', id, state: getState(), runs, seed });
  }, [getWorker]);

  const cancelMc = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    runIdRef.current++;
    setRunning(null);
    setMcProgress(null);
  }, []);

  useEffect(() => () => { workerRef.current?.terminate(); workerRef.current = null; }, []);

  return { running, mcProgress, runNominal, runMc, cancelMc };
}

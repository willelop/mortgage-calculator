import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MantineProvider, Button, Modal, SegmentedControl, TextInput } from '@mantine/core';
import { mantineTheme } from './ui/mantine-theme';
import { ParamState, defaultState, switchOn, num } from './engine/params';
import { runScenario, ScenarioResult, loanAmountFor } from './engine/simulate';
import { ltvSurchargePct } from './engine/mortgage';
import { runMonteCarlo, McResult } from './engine/monte-carlo';
import { sensitivityAnalysis, SensitivityResult } from './engine/sensitivity';
import { ParamForm } from './ui/ParamForm';
import { EssentialsForm } from './ui/EssentialsForm';
import { PrintOnePager } from './ui/PrintOnePager';
import { Results } from './ui/Results';
import { Toolbar } from './ui/Toolbar';
import { RunsBar } from './ui/RunsBar';
import { Warnings } from './ui/Warnings';
import { Logo } from './ui/Logo';
import { initialTheme, applyTheme, Theme } from './theme';
import { fmtEur } from './format';
import { useLang, setLang } from './i18n';
import {
  applyPreset, PRESETS, fromLocation, fromLocationAsync, toShareUrlAsync,
  localStorageSave, localStorageLoad, localStorageNames, localStorageDelete,
  autosaveState, loadAutosave,
} from './engine/state-io';

const STR = {
  de: {
    sharedLoaded: 'Geteiltes Szenario geladen.',
    restored: 'Letzte Sitzung wiederhergestellt.',
    newVersion: '🔄 Neue Version installiert — bitte neu laden.',
    mcFailed: 'Monte Carlo fehlgeschlagen: ',
    copied: 'Link in die Zwischenablage kopiert.',
    myScenario: 'Mein Szenario',
    savedToast: (name: string) => `Szenario „${name}“ gespeichert.`,
    loadedToast: (name: string) => `Szenario „${name}“ geladen.`,
    clearedToast: 'Gespeicherte Szenarien gelöscht.',
    resetToast: 'Auf Standardwerte zurückgesetzt.',
    showEssentialsOnly: 'Nur die Grundwerte zeigen',
    h1: 'Mieten oder Kaufen — Immobilienrechner',
    germany: 'Deutschland',
    subtitle: 'Deterministische + Monte-Carlo-Analyse. Alle Daten bleiben in deinem Browser.',
    mainAreaAria: 'Hauptbereich',
    inputsTab: '✏️ Eingaben',
    resultsTab: '📊 Ergebnisse',
    assumptionsTitle: 'Modellannahmen & Grenzen',
    comparedWith: 'Vergleich mit',
    endComparison: 'Vergleich beenden',
    footer: '100 % client-seitig, mit KI generiert (Mistral Vibe) — bereit für GitHub Pages. Keine Daten verlassen deinen Browser.',
    saveModalTitle: 'Szenario lokal speichern',
    scenarioName: 'Szenario-Name',
    cancel: 'Abbrechen',
    save: 'Speichern',
    savedList: 'Gespeicherte Szenarien:',
    deleteAria: (name: string) => `${name} löschen`,
    shareTitle: 'Link teilen',
    sharedLinkAria: 'Geteilter Link',
    close: 'Schließen',
    clearConfirmTitle: 'Gespeicherte Szenarien löschen?',
    resetConfirmTitle: 'Auf Standardwerte zurücksetzen?',
    clearConfirmBody: 'Alle lokal gespeicherten Szenarien werden unwiderruflich entfernt.',
    resetConfirmBody: 'Alle aktuellen Eingaben werden auf die deutschen Standardwerte zurückgesetzt.',
    delete: 'Löschen',
    reset: 'Zurücksetzen',
    errorTitle: 'Fehler',
    assumptions: (
      <>
        <li>Der Vermögensvergleich setzt in beiden Zweigen denselben Verzicht voraus; die gesamte monatliche Kostendifferenz zwischen Kaufen und Mieten wird mietend angelegt (oder entnommen).</li>
        <li>Die Anlagesteuern modellieren Abgeltungsteuer mit Teilfreistellung und Sparerpauschbetrag bei Entnahme/Verkauf; die Vorabpauschale wird jährlich erhoben (abschaltbar).</li>
        <li>Kursgewinne der selbstgenutzten Immobilie sind nach der 10-Jahres-Frist des § 23 EStG steuerfrei (abschaltbar).</li>
        <li>Keine Einkommensteuer-Effekte (z. B. keine Abschreibung, keine steuerliche Absetzbarkeit — nur Selbstnutzung).</li>
        <li>Details zu jeder Annahme stehen in den Parameter-Tooltips des Formulars.</li>
      </>
    ),
  },
  en: {
    sharedLoaded: 'Shared scenario loaded.',
    restored: 'Restored your last session.',
    newVersion: '🔄 New version installed — please reload.',
    mcFailed: 'Monte Carlo failed: ',
    copied: 'Link copied to clipboard.',
    myScenario: 'My scenario',
    savedToast: (name: string) => `Saved scenario "${name}".`,
    loadedToast: (name: string) => `Loaded "${name}".`,
    clearedToast: 'Saved scenarios cleared.',
    resetToast: 'Reset to defaults.',
    showEssentialsOnly: 'Show essentials only',
    h1: 'Buy vs. Rent — Mortgage Calculator',
    germany: 'Germany',
    subtitle: 'Deterministic + Monte-Carlo analysis. All data stays in your browser.',
    mainAreaAria: 'Main area',
    inputsTab: '✏️ Inputs',
    resultsTab: '📊 Results',
    assumptionsTitle: 'Model assumptions & limits',
    comparedWith: 'Compared with',
    endComparison: 'End comparison',
    footer: '100 % client-side, generated with AI (Mistral Vibe) — GitHub Pages-ready. No data leaves your browser.',
    saveModalTitle: 'Save scenario locally',
    scenarioName: 'Scenario name',
    cancel: 'Cancel',
    save: 'Save',
    savedList: 'Saved scenarios:',
    deleteAria: (name: string) => `Delete ${name}`,
    shareTitle: 'Share link',
    sharedLinkAria: 'Shared link',
    close: 'Close',
    clearConfirmTitle: 'Delete all saved scenarios?',
    resetConfirmTitle: 'Reset to defaults?',
    clearConfirmBody: 'All locally saved scenarios will be permanently removed.',
    resetConfirmBody: 'All current inputs will be reset to the German defaults.',
    delete: 'Delete',
    reset: 'Reset',
    errorTitle: 'Error',
    assumptions: (
      <>
        <li>Net worth comparison assumes both branches have the same income; the entire difference in monthly cost of buying vs. renting is invested (or withdrawn) in the renting branch.</li>
        <li>Investment taxes model Abgeltungsteuer with Teilfreistellung and Sparerpauschbetrag at withdrawal/liquidation; the Vorabpauschale is levied annually (toggleable).</li>
        <li>Owner-occupied property capital gains are tax-free after §23 EStG&apos;s 10-year holding period (toggleable).</li>
        <li>No income tax effects (e.g. no depreciation, no tax deductibility — self-use only).</li>
        <li>Check the parameter tooltips in the form for details on each assumption.</li>
      </>
    ),
  },
} as const;

export default function App(): JSX.Element {
  const restoredRef = useRef(false);
  const [theme, setTheme] = useState<Theme>(() => initialTheme());
  const lang = useLang();
  const de = lang === 'de';
  const t = STR[lang];

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    applyTheme(next); // set the DOM attribute before the re-render so charts recolor correctly
    setTheme(next);
  }, [theme]);

  const [state, setState] = useState<ParamState>(() => {
    // Priority: shared URL → last session (autosave) → defaults
    const fromUrl = fromLocation();
    if (fromUrl) return fromUrl;
    const last = loadAutosave();
    if (last) {
      restoredRef.current = true;
      return last;
    }
    return defaultState();
  });
  const [nominal, setNominal] = useState<ScenarioResult | null>(null);
  const [mc, setMc] = useState<McResult | null>(null);
  const [sens, setSens] = useState<SensitivityResult | null>(null);
  const [mcRuns, setMcRuns] = useState(1000);
  const [seed, setSeed] = useState(42);
  // one run flow (roadmap 2e): ± Randomness toggle decides whether ▶ Run also
  // executes the Monte Carlo (deterministic always runs as its base case)
  const [mcOn, setMcOn] = useState(false);
  const [running, setRunning] = useState<'nominal' | 'mc' | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [preset, setPreset] = useState('');
  const [savedNames, setSavedNames] = useState<string[]>(() => localStorageNames());
  const [mcProgress, setMcProgress] = useState<number | null>(null);
  // main toggle: inputs or results. Both columns stay mounted; inactive is hidden.
  const [mainTab, setMainTab] = useState<'inputs' | 'results'>('inputs');
  // roadmap 2b: essentials card vs full tabbed form. Fresh session (no share
  // link, no autosave) starts with the card; returning users keep their choice.
  const [formView, setFormView] = useState<'essentials' | 'full'>(() => {
    try {
      const stored = window.localStorage.getItem('buyvsrent.formView');
      if (stored === 'essentials' || stored === 'full') return stored;
    } catch { /* localStorage unavailable — fall through */ }
    const fresh = !fromLocation() && !loadAutosave();
    return fresh ? 'essentials' : 'full';
  });
  useEffect(() => {
    try { window.localStorage.setItem('buyvsrent.formView', formView); } catch { /* ignore */ }
  }, [formView]);

  // roadmap 2f: keys the user has edited at least once (dot guidance on the
  // essentials card), plus a "has run" flag that retires the first-run hint
  const [touched, setTouched] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(window.localStorage.getItem('buyvsrent.touched') ?? '[]')); }
    catch { return new Set(); }
  });
  const touchedRef = useRef(touched);
  const [hasRun, setHasRun] = useState(() => {
    try { return window.localStorage.getItem('buyvsrent.ran') === '1'; }
    catch { return false; }
  });

  const markTouched = useCallback((keys: string[]) => {
    const merged = new Set(touchedRef.current);
    for (const k of keys) merged.add(k);
    touchedRef.current = merged;
    setTouched(merged);
    try { window.localStorage.setItem('buyvsrent.touched', JSON.stringify([...merged])); }
    catch { /* ignore */ }
  }, []);

  // param edits flow through here so changed value keys get marked touched
  const handleParamChange = useCallback((next: ParamState) => {
    const prev = stateRef.current;
    const changed = Object.keys(next.values).filter((k) => prev.values[k] !== next.values[k]);
    if (changed.length > 0) markTouched(changed);
    setState(next);
  }, [markTouched]);

  const clearTouched = useCallback(() => {
    touchedRef.current = new Set();
    setTouched(new Set());
    try { window.localStorage.removeItem('buyvsrent.touched'); } catch { /* ignore */ }
  }, []);

  const markRan = useCallback(() => {
    setHasRun(true);
    try { window.localStorage.setItem('buyvsrent.ran', '1'); } catch { /* ignore */ }
  }, []);
  // scenario comparison (roadmap 4c): name of a saved scenario shown side by side
  const [compareName, setCompareName] = useState<string | null>(null);

  // Mobile-friendly modals replacing window.prompt / window.alert
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveNameDraft, setSaveNameDraft] = useState('');
  const [shareUrlModal, setShareUrlModal] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'clearSaved' | 'reset' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const toastTimerRef = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => () => window.clearTimeout(toastTimerRef.current), []);

  // autosave: persist every state change (debounced) so the next visit restores it
  const autosaveTimer = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(autosaveTimer.current);
    autosaveTimer.current = window.setTimeout(() => autosaveState(state), 250);
    return () => window.clearTimeout(autosaveTimer.current);
  }, [state]);

  // compressed share link (roadmap 3b): the sync decode can't inflate it, so
  // re-check asynchronously once mounted, apply the state, and refresh results
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).get('s')) return;
    if (fromLocation()) return; // plain link already applied synchronously
    let alive = true;
    fromLocationAsync().then((s) => {
      if (alive && s) {
        setState(s);
        setNominal(runScenario(s));
        setSens(sensitivityAnalysis(s));
        showToast(t.sharedLoaded);
      }
    });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // restore notice — only on first mount after loading from the autosave slot
  const [mountedOnce, setMountedOnce] = useState(false);
  useEffect(() => {
    if (mountedOnce) return;
    setMountedOnce(true);
    if (restoredRef.current) showToast(t.restored);
  }, [mountedOnce, showToast, de]);

  // PWA service worker (roadmap 4d): production only, never under automation
  // (Playwright/webdriver) so e2e runs stay deterministic. Only notify when an
  // existing controller is replaced (never on first-time install).
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    if ((navigator as { webdriver?: boolean }).webdriver) return;
    let alive = true;
    let notified = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.register('./sw.js').catch(() => {
      /* registration failed (e.g. insecure context) — the app works without */
    });
    const onControllerChange = () => {
      if (alive && hadController && !notified) {
        notified = true;
        showToast(t.newVersion);
      }
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
    return () => {
      alive = false;
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showToast, de]);

  // latest state for use inside long-lived worker callbacks
  const stateRef = useRef(state);
  stateRef.current = state;

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef(0);

  const getWorker = useCallback((): Worker => {
    if (workerRef.current) return workerRef.current;
    const w = new Worker(new URL('./mc-worker.ts', import.meta.url), { type: 'module' });
    w.onmessage = (e: MessageEvent) => {
      const msg = e.data as { type: string; id: number; fraction?: number; result?: McResult; error?: string };
      if (msg.type === 'progress') {
        if (msg.id === runIdRef.current) setMcProgress(msg.fraction ?? 0);
        return;
      }
      if (msg.type === 'done') {
        if (msg.id === runIdRef.current) {
          setMc(msg.result ?? null);
          setNominal(runScenario(stateRef.current));
          setSens(sensitivityAnalysis(stateRef.current));
          setMainTab('results');
        }
        setMcProgress(null);
        setRunning(null);
        return;
      }
      if (msg.type === 'error') {
        if (msg.error && msg.error !== 'cancelled') {
          setErrorMsg(`${msg.error.includes('Monte Carlo failed') ? msg.error : t.mcFailed + msg.error}`);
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

  useEffect(() => {
    // Run the nominal scenario once on load so the user sees something immediately.
    setNominal(runScenario(state));
    setSens(sensitivityAnalysis(state));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const freedCashOn = switchOn(state, 'freed_cash_invested');

  const sonderWarning = useMemo(() => {
    const loan = loanAmountFor(state);
    if (loan <= 0) return null;
    if (!switchOn(state, 'sondertilgung_cap_pct')) return null; // cap check switched off
    const capPct = num(state, 'sondertilgung_cap_pct');
    const cap = (capPct / 100) * loan;
    const extra = (loan * num(state, 'sondertilgung_pct')) / 100 + num(state, 'sondertilgung_eur');
    return extra > cap * 1.005 ? { extra, cap, capPct } : null;
  }, [state]);

  // payment-mode guard: desired payment must exceed the initial interest
  // (annuity shape only — grace years are interest-only by design)
  const paymentWarning = useMemo(() => {
    if (Math.round(num(state, 'tilgung_mode')) !== 1) return null;
    if (Math.round(num(state, 'tilgung_shape')) !== 0) return null;
    const loan = loanAmountFor(state);
    if (loan <= 0) return null;
    const price = num(state, 'property_price');
    const ltv = loan / Math.max(1, price);
    const rate = num(state, 'fixed_rate') + (switchOn(state, 'ltv_rate_surcharge') ? ltvSurchargePct(ltv) : 0);
    const interestOnly = (loan * rate) / 100 / 12;
    const mp = num(state, 'monthly_payment');
    return mp <= interestOnly * 1.0005
      ? { interestOnly, mp }
      : null;
  }, [state]);

  const runNominal = useCallback(() => {
    setRunning('nominal');
    setTimeout(() => {
      setNominal(runScenario(state));
      setSens(sensitivityAnalysis(state));
      setRunning(null);
      setMainTab('results');
    }, 10);
  }, [state]);

  const runMc = useCallback(() => {
    // Sync fallback (no Worker support): run inline as before.
    if (typeof Worker === 'undefined') {
      setRunning('mc');
      setTimeout(() => {
        try {
          const res = runMonteCarlo(state, { runs: mcRuns, seed });
          setMc(res);
          setNominal(runScenario(state));
          setSens(sensitivityAnalysis(state));
          setMainTab('results');
        } finally {
          setRunning(null);
        }
      }, 10);
      return;
    }
    setRunning('mc');
    setMcProgress(0);
    const id = ++runIdRef.current;
    getWorker().postMessage({ type: 'run', id, state, runs: mcRuns, seed });
  }, [state, mcRuns, seed, getWorker]);

  // the single ▶ Run action (roadmap 2e): deterministic always, MC on top when
  // the ± Randomness toggle is on (both paths recompute nominal + sensitivity)
  const run = useCallback(() => {
    markRan(); // retires the first-run hint (roadmap 2f)
    if (mcOn) runMc(); else runNominal();
  }, [mcOn, runMc, runNominal, markRan]);

  const cancelMc = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    runIdRef.current++;
    setRunning(null);
    setMcProgress(null);
  }, []);

  const enrolledCount = useMemo(
    () => Object.values(state.mc).filter((m) => m.enabled).length,
    [state.mc],
  );

  // scenario comparison (roadmap 4c): run the saved scenario once per selection
  const compareResult = useMemo<ScenarioResult | null>(() => {
    if (!compareName) return null;
    const saved = localStorageLoad(compareName);
    return saved ? runScenario(saved) : null;
  }, [compareName]);

  const share = useCallback(async () => {
    const url = await toShareUrlAsync(state);
    try {
      await navigator.clipboard.writeText(url);
      showToast(t.copied);
    } catch {
      setShareUrlModal(url);
    }
  }, [state, showToast, de]);

  const applyPresetByName = (name: string) => {
    setPreset(name);
    if (!name) return;
    if (name.startsWith('__local:')) {
      loadScenario(name.slice('__local:'.length));
      return;
    }
    const p = PRESETS.find((x) => x.name === name);
    if (p) {
      const next = applyPreset(state, p);
      setState(next);
      setNominal(runScenario(next));
      setSens(sensitivityAnalysis(next));
      setMc(null);
    }
  };

  const openSaveModal = () => {
    const suggested = preset.startsWith('__local:')
      ? preset.slice(8)
      : preset || t.myScenario;
    setSaveNameDraft(suggested);
    setSavedNames(localStorageNames());
    setSaveModalOpen(true);
  };

  const confirmSaveScenario = (e?: React.FormEvent) => {
    e?.preventDefault();
    const name = saveNameDraft.trim();
    if (!name) return;
    localStorageSave(name, state);
    setSavedNames(localStorageNames());
    setPreset(`__local:${name}`);
    setSaveModalOpen(false);
    showToast(t.savedToast(name));
  };

  const deleteSavedOne = (name: string) => {
    localStorageDelete(name);
    setSavedNames(localStorageNames());
    if (preset === `__local:${name}`) setPreset('');
    if (compareName === name) setCompareName(null);
  };

  const loadScenario = (name: string) => {
    const s = localStorageLoad(name);
    if (s) {
      setState(s);
      setNominal(runScenario(s));
      setSens(sensitivityAnalysis(s));
      setMc(null);
      showToast(t.loadedToast(name));
    }
  };

  const executeConfirmedAction = () => {
    if (confirmAction === 'clearSaved') {
      localStorageNames().forEach(localStorageDelete);
      setSavedNames([]);
      if (preset.startsWith('__local:')) setPreset('');
      setCompareName(null);
      showToast(t.clearedToast);
    } else if (confirmAction === 'reset') {
      const next = defaultState();
      setState(next);
      setPreset('');
      clearTouched(); // fresh start: the needed-dots come back (roadmap 2f)
      setNominal(runScenario(next));
      setSens(sensitivityAnalysis(next));
      setMc(null);
      showToast(t.resetToast);
    }
    setConfirmAction(null);
  };

  // scenario comparison (roadmap 4c): empty name ends the comparison
  const handleCompare = (name: string) => {
    if (!name) {
      setCompareName(null);
      return;
    }
    setCompareName(name);
    setMainTab('results');
  };

  // chart re-fitting after tab switches is handled by the ResizeObserver in Plot.tsx

  return (
    <MantineProvider theme={mantineTheme} forceColorScheme={theme}>
    <div className="app">
      <header>
        <div className="brand">
          <Logo />
          <div>
            <h1>{t.h1} <span className="de">({t.germany})</span></h1>
            <p className="subtitle">
              {t.subtitle}
            </p>
          </div>
        </div>
        <Toolbar
          lang={lang}
          theme={theme}
          state={state}
          preset={preset}
          savedNames={savedNames}
          compareName={compareName}
          onToggleLang={() => setLang(de ? 'en' : 'de')}
          onToggleTheme={toggleTheme}
          onPreset={applyPresetByName}
          onShare={share}
          onSave={openSaveModal}
          onClearSaved={() => setConfirmAction('clearSaved')}
          onReset={() => setConfirmAction('reset')}
          onStateChange={setState}
          onCompare={handleCompare}
        />
        {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
      </header>

      <Warnings
        lang={lang}
        freedCashOn={freedCashOn}
        sonderWarning={sonderWarning}
        paymentWarning={paymentWarning}
      />

      <RunsBar
        lang={lang}
        running={running}
        mcRuns={mcRuns}
        seed={seed}
        mcProgress={mcProgress}
        enrolledCount={enrolledCount}
        mcOn={mcOn}
        onMcToggle={setMcOn}
        onRun={run}
        onCancelMc={cancelMc}
        onMcRunsChange={setMcRuns}
        onSeedChange={setSeed}
      />

      <div className="main-tabs">
        <SegmentedControl
          aria-label={t.mainAreaAria}
          fullWidth
          size="md"
          value={mainTab}
          onChange={(v) => setMainTab(v as 'inputs' | 'results')}
          data={[
            { value: 'inputs', label: t.inputsTab },
            { value: 'results', label: t.resultsTab },
          ]}
        />
      </div>

      <main className={`grid ${mainTab === 'inputs' ? 'inputs-only' : 'results-only'}${compareName && compareResult ? ' compare-mode' : ''}`}>
        {nominal && <PrintOnePager nominal={nominal} sens={sens} inflationPct={num(state, 'inflation')} />}
        <div className="col-params" hidden={mainTab !== 'inputs'}>
          <EssentialsForm
            state={state}
            onChange={handleParamChange}
            hidden={formView !== 'essentials'}
            onShowAll={() => setFormView('full')}
            touched={formView === 'essentials' && !hasRun ? touched : undefined}
            showFirstRunHint={!hasRun}
          />
          <div hidden={formView !== 'full'} data-testid="full-form">
            <Button
              variant="subtle"
              size="xs"
              onClick={() => setFormView('essentials')}
              data-testid="show-essentials"
            >
              ← {t.showEssentialsOnly}
            </Button>
            <ParamForm state={state} onChange={handleParamChange} />
          </div>
        </div>
        <div className="col-results" hidden={mainTab !== 'results'}>
          <Results nominal={nominal} mc={mc} sens={sens} inflationPct={num(state, 'inflation')} />
          <section className="card assumptions">
            <h2>{t.assumptionsTitle}</h2>
            <ul>
              {t.assumptions}
            </ul>
          </section>
        </div>
        {compareName && compareResult && (
          <div className="col-results col-compare">
            <div className="compare-head">
              <strong>⚖ {t.comparedWith}: {compareName}</strong>
              <Button variant="default" size="xs" onClick={() => setCompareName(null)}>
                ✕ {t.endComparison}
              </Button>
            </div>
            <Results nominal={compareResult} mc={null} sens={null} inflationPct={num(state, 'inflation')} />
          </div>
        )}
      </main>

      <footer>
        <span>{t.footer}</span>
      </footer>

      <Modal
        opened={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title={t.saveModalTitle}
        transitionProps={{ duration: 0 }}
        centered
      >
        <form onSubmit={confirmSaveScenario} className="modal-stack">
          <TextInput
            label={t.scenarioName}
            value={saveNameDraft}
            onChange={(e) => setSaveNameDraft(e.currentTarget.value)}
            data-autofocus
          />
          <div className="modal-actions">
            <Button variant="default" onClick={() => setSaveModalOpen(false)}>
              {t.cancel}
            </Button>
            <Button type="submit" variant="filled" color="brand" disabled={!saveNameDraft.trim()}>
              {t.save}
            </Button>
          </div>
        </form>
        {savedNames.length > 0 && (
          <div className="saved-list">
            <p className="muted">{t.savedList}</p>
            {savedNames.map((n) => (
              <div key={n} className="saved-item">
                <button
                  type="button"
                  className="saved-item-name"
                  onClick={() => {
                    setPreset(`__local:${n}`);
                    loadScenario(n);
                    setSaveModalOpen(false);
                  }}
                >
                  {n}
                </button>
                <Button
                  size="xs"
                  variant="light"
                  color="red"
                  onClick={() => deleteSavedOne(n)}
                  aria-label={t.deleteAria(n)}
                >
                  🗑
                </Button>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        opened={shareUrlModal !== null}
        onClose={() => setShareUrlModal(null)}
        title={t.shareTitle}
        transitionProps={{ duration: 0 }}
        centered
      >
        <div className="modal-stack">
          <TextInput
            readOnly
            value={shareUrlModal ?? ''}
            onFocus={(e) => e.currentTarget.select()}
            aria-label={t.sharedLinkAria}
          />
          <div className="modal-actions">
            <Button variant="default" onClick={() => setShareUrlModal(null)}>
              {t.close}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        opened={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        title={
          confirmAction === 'clearSaved' ? t.clearConfirmTitle : t.resetConfirmTitle
        }
        transitionProps={{ duration: 0 }}
        centered
      >
        <div className="modal-stack">
          <p className="muted" style={{ margin: 0 }}>
            {confirmAction === 'clearSaved' ? t.clearConfirmBody : t.resetConfirmBody}
          </p>
          <div className="modal-actions">
            <Button variant="default" onClick={() => setConfirmAction(null)}>
              {t.cancel}
            </Button>
            <Button variant="filled" color={confirmAction === 'clearSaved' ? 'red' : 'brand'} onClick={executeConfirmedAction}>
              {confirmAction === 'clearSaved' ? t.delete : t.reset}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        opened={errorMsg !== null}
        onClose={() => setErrorMsg(null)}
        title={t.errorTitle}
        transitionProps={{ duration: 0 }}
        centered
      >
        <div className="modal-stack">
          <p style={{ margin: 0 }}>{errorMsg}</p>
          <div className="modal-actions">
            <Button variant="default" onClick={() => setErrorMsg(null)}>OK</Button>
          </div>
        </div>
      </Modal>
    </div>
    </MantineProvider>
  );
}

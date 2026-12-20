import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MantineProvider, Button } from '@mantine/core';
import { SaveModal, ShareModal, ConfirmModal, ErrorModal } from './ui/AppModals';
import { mantineTheme } from './ui/mantine-theme';
import { STR } from './ui/app-strings';
import { ParamState, defaultState, switchOn, num } from './engine/params';
import { runScenario, ScenarioResult } from './engine/simulate';
import { sondertilgungWarning, paymentModeWarning, renterDepletedWarning } from './engine/warnings';
import { McResult } from './engine/monte-carlo';
import { sensitivityAnalysis, SensitivityResult } from './engine/sensitivity';
import { useMcRun } from './ui/useMcRun';
import { ParamForm } from './ui/ParamForm';
import { EssentialsForm } from './ui/EssentialsForm';
import { Wizard } from './ui/Wizard';
import { PrintOnePager } from './ui/PrintOnePager';
import { Results } from './ui/Results';
import { Toolbar } from './ui/Toolbar';
import { RunsBar } from './ui/RunsBar';
import { Warnings } from './ui/Warnings';
import { Logo } from './ui/Logo';
import { initialTheme, applyTheme, Theme } from './theme';
import { useLang, setLang } from './i18n';
import { lsGet, lsSet, lsRemove } from './local-storage';
import { useScenarios } from './ui/useScenarios';
import {
  fromLocation, fromLocationAsync, toShareUrlAsync,
  autosaveState, loadAutosave,
} from './engine/state-io';


export default function App(): JSX.Element {
  const restoredRef = useRef(false);
  const [theme, setTheme] = useState<Theme>(() => initialTheme());
  const lang = useLang();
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

  // The "what a run produces" pipeline in one place: deterministic scenario +
  // sensitivity. Every state-apply / run path funnels through these two.
  const refresh = useCallback((s: ParamState) => {
    setNominal(runScenario(s));
    setSens(sensitivityAnalysis(s));
  }, []);
  const applyState = useCallback((s: ParamState) => {
    setState(s);
    refresh(s);
    setMc(null);
  }, [refresh]);
  const [mcRuns, setMcRuns] = useState(1000);
  const [seed, setSeed] = useState(42);
  const [toast, setToast] = useState<string | null>(null);
  // roadmap 2b: essentials card vs full tabbed form. Fresh session (no share
  // link, no autosave) starts with the card; returning users keep their choice.
  const [formView, setFormView] = useState<'essentials' | 'full'>(() => {
    const stored = lsGet('buyvsrent.formView');
    if (stored === 'essentials' || stored === 'full') return stored;
    const fresh = !fromLocation() && !loadAutosave();
    return fresh ? 'essentials' : 'full';
  });
  useEffect(() => {
    lsSet('buyvsrent.formView', formView);
  }, [formView]);

  // roadmap 2f: keys the user has edited at least once (dot guidance on the
  // essentials card), plus a "has run" flag that retires the first-run hint
  const [touched, setTouched] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(lsGet('buyvsrent.touched') ?? '[]')); }
    catch { return new Set(); }
  });
  const touchedRef = useRef(touched);
  const [hasRun, setHasRun] = useState(() => lsGet('buyvsrent.ran') === '1');

  const markTouched = useCallback((keys: string[]) => {
    const merged = new Set(touchedRef.current);
    for (const k of keys) merged.add(k);
    touchedRef.current = merged;
    setTouched(merged);
    lsSet('buyvsrent.touched', JSON.stringify([...merged]));
  }, []);

  // param edits flow through here so changed value keys get marked touched
  // roadmap v9 (live single-flow): debounced live recompute — the nominal
  // scenario + sensitivity re-run ~300 ms after the last edit. MC results
  // are stale after any param change, so they are cleared.
  const refreshTimerRef = useRef<number | undefined>(undefined);
  const handleParamChange = useCallback((next: ParamState) => {
    const prev = stateRef.current;
    const changed = Object.keys(next.values).filter((k) => prev.values[k] !== next.values[k]);
    if (changed.length > 0) markTouched(changed);
    setState(next);
    window.clearTimeout(refreshTimerRef.current);
    refreshTimerRef.current = window.setTimeout(() => {
      refresh(next);
      setMc(null);
    }, 300);
  }, [markTouched, refresh]);

  const clearTouched = useCallback(() => {
    touchedRef.current = new Set();
    setTouched(new Set());
    lsRemove('buyvsrent.touched');
  }, []);

  const markRan = useCallback(() => {
    setHasRun(true);
    lsSet('buyvsrent.ran', '1');
  }, []);

  // latest state for use inside callbacks that must see the current value
  const stateRef = useRef(state);
  stateRef.current = state;

  const toastTimerRef = useRef<number | undefined>(undefined);
  const showToast = useCallback((msg: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2500);
  }, []);

  useEffect(() => () => {
    window.clearTimeout(toastTimerRef.current);
    window.clearTimeout(refreshTimerRef.current);
  }, []);

  // Mobile-friendly modals replacing window.prompt / window.alert
  const [saveModalOpen, setSaveModalOpen] = useState(false);
  const [saveNameDraft, setSaveNameDraft] = useState('');
  const [shareUrlModal, setShareUrlModal] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'clearSaved' | 'reset' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // MC run plumbing (roadmap v4 1c): worker lifecycle, progress, cancel, fallback
  const mcRun = useMcRun({
    getState: () => stateRef.current,
    refresh,
    setMc,
    onDone: () => {
      // roadmap v9: no more tab switch — scroll the MC section into view
      try {
        document.getElementById('section-mc')?.scrollIntoView({ behavior: 'smooth' });
      } catch { /* jsdom lacks scrollIntoView */ }
    },
    onError: setErrorMsg,
    errorPrefix: t.mcFailed,
    runs: mcRuns,
    seed,
  });
  const { running, mcProgress, runMc, cancelMc } = mcRun;

  // saved scenarios, presets and compare selection (roadmap v4 1b)
  const scenarios = useScenarios({
    getState: () => stateRef.current,
    applyState,
    onToast: showToast,
    toasts: { loaded: t.loadedToast, saved: t.savedToast, cleared: t.clearedToast },
  });
  const { preset, savedNames, compareName, compareResult } = scenarios;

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
        applyState(s);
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
    // roadmap v8: auto-open the wizard once for a fresh first-time session
    // (no share link, no autosave) unless the user has seen it before
    const fresh = !fromLocation() && !loadAutosave();
    if (fresh && lsGet('buyvsrent.wizardSeen') !== '1') setWizardOpen(true);
  }, [mountedOnce, showToast, lang]);

  // roadmap v8: guided wizard state; "seen" flag retires the auto-open
  const [wizardOpen, setWizardOpen] = useState(false);
  const closeWizard = useCallback(() => {
    setWizardOpen(false);
    lsSet('buyvsrent.wizardSeen', '1');
  }, []);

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
  }, [showToast, lang]);

  useEffect(() => {
    // Run the nominal scenario once on load so the user sees something immediately.
    refresh(state);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const freedCashOn = switchOn(state, 'freed_cash_invested');

  const sonderWarning = useMemo(() => sondertilgungWarning(state), [state]);
  // payment-mode guard: desired payment must exceed the initial interest
  // (annuity shape only — grace years are interest-only by design)
  const paymentWarning = useMemo(() => paymentModeWarning(state), [state]);
  // renter's savings ran dry (roadmap v5 2a): derived from the last nominal run
  const renterDepleted = useMemo(() => (nominal ? renterDepletedWarning(nominal) : null), [nominal]);

  // roadmap v9 (live single-flow): the nominal scenario recomputes live on
  // every edit, so ▶ Run is now the explicit Monte-Carlo action only.
  const run = useCallback(() => {
    markRan(); // retires the first-run hint (roadmap 2f)
    runMc();
  }, [runMc, markRan]);

  // roadmap v8: finishing the wizard closes it and scrolls to the results.
  // The nominal scenario is already live (roadmap v9) — no explicit run needed.
  const finishWizard = useCallback(() => {
    setWizardOpen(false);
    lsSet('buyvsrent.wizardSeen', '1');
    markRan();
    try {
      document.getElementById('section-results')?.scrollIntoView({ behavior: 'smooth' });
    } catch { /* jsdom lacks scrollIntoView */ }
  }, [markRan]);

  const enrolledCount = useMemo(
    () => Object.values(state.mc).filter((m) => m.enabled).length,
    [state.mc],
  );

  const share = useCallback(async () => {
    const url = await toShareUrlAsync(state);
    try {
      await navigator.clipboard.writeText(url);
      showToast(t.copied);
    } catch {
      setShareUrlModal(url);
    }
  }, [state, showToast, lang]);

  const { onPreset, suggestedName, save: saveScenario, deleteOne: deleteSavedOne, clearAll: clearSavedScenarios, load: loadScenario, setCompareName } = scenarios;

  const openSaveModal = () => {
    setSaveNameDraft(suggestedName(t.myScenario));
    setSaveModalOpen(true);
  };

  const confirmSaveScenario = (e?: React.FormEvent) => {
    e?.preventDefault();
    const name = saveNameDraft.trim();
    if (!name) return;
    saveScenario(name);
    setSaveModalOpen(false);
  };

  const executeConfirmedAction = () => {
    if (confirmAction === 'clearSaved') {
      clearSavedScenarios();
    } else if (confirmAction === 'reset') {
      applyState(defaultState());
      scenarios.onPreset(''); // clear the preset select too
      clearTouched(); // fresh start: the needed-dots come back (roadmap 2f)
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
    try {
      document.getElementById('section-results')?.scrollIntoView({ behavior: 'smooth' });
    } catch { /* jsdom lacks scrollIntoView */ }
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
          onLangChange={(l) => setLang(l)}
          onToggleTheme={toggleTheme}
          onPreset={onPreset}
          onShare={share}
          onSave={openSaveModal}
          onClearSaved={() => setConfirmAction('clearSaved')}
          onReset={() => setConfirmAction('reset')}
          onStateChange={setState}
          onCompare={handleCompare}
          onOpenWizard={() => setWizardOpen(true)}
        />
        {toast && <div className="toast" role="status" aria-live="polite">{toast}</div>}
      </header>

      <Warnings
        lang={lang}
        freedCashOn={freedCashOn}
        sonderWarning={sonderWarning}
        paymentWarning={paymentWarning}
        renterDepleted={renterDepleted}
      />

      <nav className="section-nav" aria-label={t.sectionNavAria}>
        <a href="#section-inputs" className="section-nav-link">{t.navInputs}</a>
        <a href="#section-results" className="section-nav-link">{t.navResults}</a>
        <a href="#section-mc" className="section-nav-link">{t.navMc}</a>
      </nav>

      <main className="single-column">
        {nominal && <PrintOnePager nominal={nominal} sens={sens} inflationPct={num(state, 'inflation')} />}

        <section id="section-inputs" className="app-section">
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
        </section>

        <section id="section-mc" className="app-section">
          <RunsBar
            lang={lang}
            running={running}
            mcRuns={mcRuns}
            seed={seed}
            mcProgress={mcProgress}
            enrolledCount={enrolledCount}
            onRun={run}
            onCancelMc={cancelMc}
            onMcRunsChange={setMcRuns}
            onSeedChange={setSeed}
          />
        </section>

        <section id="section-results" className="app-section">
          <Results nominal={nominal} mc={mc} sens={sens} inflationPct={num(state, 'inflation')} />
          <section className="card assumptions">
            <h2>{t.assumptionsTitle}</h2>
            <ul>
              {t.assumptions}
            </ul>
          </section>
        </section>

        {compareName && compareResult && (
          <section className="app-section col-compare">
            <div className="compare-head">
              <strong>⚖ {t.comparedWith}: {compareName}</strong>
              <Button variant="default" size="xs" onClick={() => setCompareName(null)}>
                ✕ {t.endComparison}
              </Button>
            </div>
            <Results nominal={compareResult} mc={null} sens={null} inflationPct={num(state, 'inflation')} />
          </section>
        )}
      </main>

      <footer>
        <span>{t.footer}</span>
      </footer>

      <SaveModal
        opened={saveModalOpen}
        onClose={() => setSaveModalOpen(false)}
        title={t.saveModalTitle}
        nameLabel={t.scenarioName}
        cancelLabel={t.cancel}
        saveLabel={t.save}
        savedListLabel={t.savedList}
        deleteAria={t.deleteAria}
        draft={saveNameDraft}
        onDraftChange={setSaveNameDraft}
        onSubmit={confirmSaveScenario}
        savedNames={savedNames}
        onPick={(n) => {
          loadScenario(n); // selects the preset too (roadmap v4 1b)
          setSaveModalOpen(false);
        }}
        onDeleteOne={deleteSavedOne}
      />

      <ShareModal
        url={shareUrlModal}
        onClose={() => setShareUrlModal(null)}
        title={t.shareTitle}
        closeLabel={t.close}
        linkAria={t.sharedLinkAria}
      />

      <ConfirmModal
        opened={confirmAction !== null}
        onClose={() => setConfirmAction(null)}
        onConfirm={executeConfirmedAction}
        title={confirmAction === 'clearSaved' ? t.clearConfirmTitle : t.resetConfirmTitle}
        body={confirmAction === 'clearSaved' ? t.clearConfirmBody : t.resetConfirmBody}
        cancelLabel={t.cancel}
        actionLabel={confirmAction === 'clearSaved' ? t.delete : t.reset}
        destructive={confirmAction === 'clearSaved'}
      />

      <ErrorModal
        message={errorMsg}
        onClose={() => setErrorMsg(null)}
        title={t.errorTitle}
      />

      <Wizard
        opened={wizardOpen}
        onClose={closeWizard}
        state={state}
        onChange={handleParamChange}
        onFinish={finishWizard}
      />
    </div>
    </MantineProvider>
  );
}

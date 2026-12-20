import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MantineProvider, Button, SegmentedControl } from '@mantine/core';
import { SaveModal, ShareModal, ConfirmModal, ErrorModal } from './ui/AppModals';
import { mantineTheme } from './ui/mantine-theme';
import { STR } from './ui/app-strings';
import {
  ParamState, defaultState, switchOn, num,
  FEATURE_PROFILES, applyFeatureProfile, currentProfile, ProfileKey,
} from './engine/params';
import { runScenario, ScenarioResult } from './engine/simulate';
import { sondertilgungWarning, paymentModeWarning, renterDepletedWarning } from './engine/warnings';
import { McResult } from './engine/monte-carlo';
import { sensitivityAnalysis, SensitivityResult } from './engine/sensitivity';
import { useMcRun } from './ui/useMcRun';
import { ParamForm } from './ui/ParamForm';
import { EssentialsForm } from './ui/EssentialsForm';
import { Wizard } from './ui/Wizard';
import { MonteCarloResults } from './ui/charts/MonteCarloResults';
import { PRESETS, presetName } from './engine/presets';

/** roadmap v9 C3a: the five fixed nav destinations */
const NAV_ITEMS = [
  { key: 'inputs', icon: '✏️', labelKey: 'navInputs' },
  { key: 'results', icon: '📊', labelKey: 'navResults' },
  { key: 'mc', icon: '🎲', labelKey: 'navMc' },
  { key: 'compare', icon: '⚖', labelKey: 'navCompare' },
  { key: 'scenarios', icon: '🗂', labelKey: 'navScenarios' },
] as const;
type Section = (typeof NAV_ITEMS)[number]['key'];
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
  // roadmap v9 C3a: persistent section navigation (sidebar on desktop,
  // bottom nav on mobile) replaces the Inputs/Results tab switch
  const [section, setSection] = useState<Section>('inputs');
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

  // roadmap v9 C4: live recompute — debounce timer for the nominal refresh
  const liveTimer = useRef<number | undefined>(undefined);

  // param edits flow through here so changed value keys get marked touched
  const handleParamChange = useCallback((next: ParamState) => {
    const prev = stateRef.current;
    const changed = Object.keys(next.values).filter((k) => prev.values[k] !== next.values[k]);
    if (changed.length > 0) markTouched(changed);
    setState(next);
    // live results: recompute nominal + sensitivity ~300 ms after the last
    // edit; MC results go stale on any edit, so they are cleared
    window.clearTimeout(liveTimer.current);
    liveTimer.current = window.setTimeout(() => {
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
    window.clearTimeout(liveTimer.current);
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
    onDone: (kind) => setSection(kind === 'mc' ? 'mc' : 'results'),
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

  // roadmap v9 C4: ▶ Run is the Monte-Carlo action only — the nominal
  // scenario recomputes live on every edit (see handleParamChange)
  const run = useCallback(() => {
    markRan(); // retires the first-run hint (roadmap 2f)
    runMc();
  }, [runMc, markRan]);

  // roadmap v9 C3a: finishing the wizard refreshes directly (no run-pipeline
  // navigation side effects) and lands on the results section
  const finishWizard = useCallback(() => {
    setWizardOpen(false);
    lsSet('buyvsrent.wizardSeen', '1');
    markRan();
    refresh(stateRef.current);
    setSection('results');
  }, [refresh, markRan]);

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
    setSection('results');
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

      {/* roadmap v9 C3a: persistent section nav (sidebar desktop / bottom
          nav mobile) replaces the Inputs/Results SegmentedControl */}
      <div className="app-shell">
        <nav className="side-nav" aria-label={t.mainAreaAria}>
          {NAV_ITEMS.map((n) => (
            <button
              key={n.key}
              type="button"
              data-testid={`nav-${n.key}`}
              className={`nav-item${section === n.key ? ' on' : ''}`}
              onClick={() => setSection(n.key)}
            >
              {n.icon} <span>{t[n.labelKey]}</span>
            </button>
          ))}
        </nav>
        <main className="section-main">
        {nominal && <PrintOnePager nominal={nominal} sens={sens} inflationPct={num(state, 'inflation')} />}
        <div className="col-params section" hidden={section !== 'inputs'}>
          {/* roadmap v9 C1: mode selector in one visible place (Inputs page
              head) — same profiles as the Options menu, reused from engine */}
          <div className="card mode-card" data-testid="mode-card">
            <SegmentedControl
              fullWidth
              size="xs"
              aria-label={lang === 'de' ? 'Detailgrad wählen' : lang === 'es' ? 'Elegir nivel de detalle' : 'Choose detail level'}
              value={currentProfile(state)}
              onChange={(k) => handleParamChange(applyFeatureProfile(state, k as ProfileKey))}
              data={[
                ...FEATURE_PROFILES.map((p) => ({
                  value: p.key,
                  label: `${p.icon} ${lang === 'de' ? p.labelDe : p.label}`,
                })),
                ...(currentProfile(state) === 'custom'
                  ? [{ value: 'custom' as const, disabled: true, label: lang === 'de' ? '✳️ Individuell' : lang === 'es' ? '✳️ Personalizado' : '✳️ Custom' }]
                  : []),
              ]}
            />
          </div>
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
        <div className="col-results section" hidden={section !== 'results'}>
          <Results nominal={nominal} mc={null} sens={sens} inflationPct={num(state, 'inflation')} />
          <section className="card assumptions">
            <h2>{t.assumptionsTitle}</h2>
            <ul>
              {t.assumptions}
            </ul>
          </section>
        </div>
        {/* roadmap v9 C3a: Monte Carlo destination — runs bar stays above the
            shell for now (C4 makes it MC-only); results render here */}
        <div className="section" hidden={section !== 'mc'} data-testid="section-mc">
          <h2>{t.navMc}</h2>
          {mc ? (
            <MonteCarloResults mc={mc} deflate={(v) => v} realTerms={false} inflationPct={num(state, 'inflation')} />
          ) : (
            <div className="card"><p className="muted">{t.mcEmptyHint}</p></div>
          )}
        </div>
        <div className="section" hidden={section !== 'compare'} data-testid="section-compare">
          <h2>{t.navCompare}</h2>
          <div className="card">
            <select
              value={compareName ?? ''}
              onChange={(e) => handleCompare(e.target.value)}
              aria-label={t.navCompare}
              data-testid="compare-select"
            >
              <option value="">{compareName ? t.endComparison : `— ${t.navCompare} —`}</option>
              {savedNames.map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          {compareName && compareResult ? (
            <>
              <div className="compare-head">
                <strong>⚖ {t.comparedWith}: {compareName}</strong>
                <Button variant="default" size="xs" onClick={() => setCompareName(null)}>
                  ✕ {t.endComparison}
                </Button>
              </div>
              <Results nominal={compareResult} mc={null} sens={null} inflationPct={num(state, 'inflation')} />
            </>
          ) : (
            <div className="card"><p className="muted">{t.compareEmptyHint}</p></div>
          )}
        </div>
        <div className="section" hidden={section !== 'scenarios'} data-testid="section-scenarios">
          <h2>{t.navScenarios}</h2>
          <div className="card">
            <label className="toolbar-select-label">
              <span>📋</span>
              <select value={preset} onChange={(e) => onPreset(e.target.value)} aria-label={t.navScenarios} data-testid="scenario-preset">
                <option value="">—</option>
                {PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>{presetName(p, lang)}</option>
                ))}
              </select>
            </label>
            <div className="wizard-actions" style={{ justifyContent: 'flex-start' }}>
              <Button size="xs" onClick={openSaveModal} data-testid="scenarios-save">💾 {t.save}</Button>
              <Button size="xs" variant="default" onClick={share} data-testid="scenarios-share">🔗 {t.shareTitle}</Button>
            </div>
            {savedNames.length > 0 && (
              <ul className="drivers-list">
                {savedNames.map((n) => (
                  <li key={n} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span style={{ flex: 1 }}>{n}</span>
                    <Button size="xs" variant="default" onClick={() => loadScenario(n)}>{t.loadScenario}</Button>
                    <Button size="xs" variant="subtle" color="red" onClick={() => deleteSavedOne(n)} aria-label={t.deleteAria(n)}>✕</Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        </main>
        <nav className="bottom-nav" aria-label={t.mainAreaAria}>
          {NAV_ITEMS.map((n) => (
            <button
              key={n.key}
              type="button"
              data-testid={`nav-${n.key}-mobile`}
              className={`nav-item${section === n.key ? ' on' : ''}`}
              onClick={() => setSection(n.key)}
            >
              {n.icon} <span>{t[n.labelKey]}</span>
            </button>
          ))}
        </nav>
      </div>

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
        onShowFullForm={() => { closeWizard(); setFormView('full'); setSection('inputs'); }}
      />
    </div>
    </MantineProvider>
  );
}

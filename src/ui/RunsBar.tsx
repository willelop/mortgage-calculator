import React, { useState } from 'react';
import { Button, NumberInput } from '@mantine/core';

interface Props {
  lang: 'de' | 'en';
  running: 'nominal' | 'mc' | null;
  mcRuns: number;
  seed: number;
  mcProgress: number | null;
  enrolledCount: number;
  onRunNominal: () => void;
  onRunMc: () => void;
  onCancelMc: () => void;
  onMcRunsChange: (v: number) => void;
  onSeedChange: (v: number) => void;
}

const STR = {
  de: {
    runs: 'Läufe',
    seed: 'Seed',
    runsAriaMobile: 'Anzahl der Monte-Carlo-Läufe (mobil)',
    seedAriaMobile: 'Zufalls-Seed (mobil)',
    runsAria: 'Anzahl der Monte-Carlo-Läufe',
    seedAria: 'Zufalls-Seed',
    enrolled: 'enrolliert',
    detGroup: 'Deterministisches Szenario',
    running: 'Läuft…',
    run: 'Starten',
    scenarioTag: 'Szenario',
    hint: 'ein Durchlauf mit exakt deinen Eingaben',
    paramEnrolled: 'Parameter enrolliert',
    mcSettingsAria: 'Monte-Carlo-Einstellungen (Läufe & Seed)',
    mcSettingsTitle: 'Läufe & Seed anpassen',
    simulating: (pct: string) => `Simuliere… ${pct}`,
    cancel: 'Abbrechen',
  },
  en: {
    runs: 'Runs',
    seed: 'Seed',
    runsAriaMobile: 'Number of Monte Carlo runs (mobile)',
    seedAriaMobile: 'Random seed (mobile)',
    runsAria: 'Number of Monte Carlo runs',
    seedAria: 'Random seed',
    enrolled: 'enrolled',
    detGroup: 'Deterministic scenario',
    running: 'Running…',
    run: 'Run',
    scenarioTag: 'Scenario',
    hint: 'one pass with your exact inputs',
    paramEnrolled: 'parameter(s) enrolled',
    mcSettingsAria: 'Monte Carlo settings (runs & seed)',
    mcSettingsTitle: 'Adjust runs & seed',
    simulating: (pct: string) => `Simulating… ${pct}`,
    cancel: 'Cancel',
  },
} as const;

/** Docked bottom bar on phones / sticky top action bar on desktop (roadmap 5a). */
export function RunsBar({
  lang, running, mcRuns, seed, mcProgress, enrolledCount,
  onRunNominal, onRunMc, onCancelMc, onMcRunsChange, onSeedChange,
}: Props): JSX.Element {
  const t = STR[lang];
  const [showMcOpts, setShowMcOpts] = useState(false);

  return (
    <div className="runs-bar">
      {showMcOpts && (
        <div className="mc-drawer">
          <label className="mc-field">
            <span>{t.runs}</span>
            <NumberInput
              w={105}
              size="xs"
              min={100}
              max={10000}
              step={100}
              value={mcRuns}
              aria-label={t.runsAriaMobile}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) {
                  onMcRunsChange(Math.max(100, Math.min(10000, Math.round(v))));
                }
              }}
            />
          </label>
          <label className="mc-field">
            <span>{t.seed}</span>
            <NumberInput
              w={95}
              size="xs"
              value={seed}
              aria-label={t.seedAriaMobile}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) onSeedChange(Math.round(v));
              }}
            />
          </label>
          <span className="mc-enrolled-note">{enrolledCount} {t.enrolled}</span>
        </div>
      )}
      <div className="run-actions-row">
        <div className="run-group">
          <span className="run-group-label">{t.detGroup}</span>
          <Button variant="filled" color="brand" onClick={onRunNominal} disabled={running !== null}>
            {running === 'nominal'
              ? t.running
              : (
                <>
                  <span>▶ {t.run}</span>
                  <span className="mobile-run-tag">{t.scenarioTag}</span>
                </>
              )}
          </Button>
          <span className="hint">{t.hint}</span>
        </div>
        <div className="run-group">
          <span className="run-group-label">🎲 Monte Carlo</span>
          <label className="mc-field desktop-mc-field">
            <span className="mc-field-lbl">{t.runs}</span>
            <NumberInput
              w={92}
              size="xs"
              min={100}
              max={10000}
              step={100}
              value={mcRuns}
              aria-label={t.runsAria}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) {
                  onMcRunsChange(Math.max(100, Math.min(10000, Math.round(v))));
                }
              }}
            />
          </label>
          <label className="mc-field desktop-mc-field">
            <span className="mc-field-lbl">{t.seed}</span>
            <NumberInput
              w={80}
              size="xs"
              value={seed}
              aria-label={t.seedAria}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) onSeedChange(Math.round(v));
              }}
            />
          </label>
          <span className="hint">{enrolledCount} {t.paramEnrolled}</span>
          <Button
            variant="default"
            className="mc-opts-toggle"
            onClick={() => setShowMcOpts((s) => !s)}
            aria-expanded={showMcOpts}
            aria-label={t.mcSettingsAria}
            title={t.mcSettingsTitle}
          >
            ⚙ {mcRuns}
          </Button>
          <Button variant="filled" color="brand" onClick={onRunMc} disabled={running !== null}>
            {running === 'mc'
              ? t.simulating(mcProgress !== null ? Math.round(mcProgress * 100) + ' %' : '')
              : (
                <>
                  <span>▶ {t.run}</span>
                  <span className="mobile-run-tag">🎲 MC</span>
                </>
              )}
          </Button>
          {running === 'mc' && (
            <Button variant="light" color="red" onClick={onCancelMc}>
              ✕ {t.cancel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

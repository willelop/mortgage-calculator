import React, { useState } from 'react';
import { Button, NumberInput } from '@mantine/core';

interface Props {
  lang: 'de' | 'en' | 'es' | 'it';
  running: 'nominal' | 'mc' | null;
  mcRuns: number;
  seed: number;
  mcProgress: number | null;
  enrolledCount: number;
  /** roadmap v9 C4: the bar is MC-only now — the nominal scenario recomputes
   *  live on every edit, so ▶ Run always runs the Monte Carlo */
  onRun: () => void;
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
    enrolled: 'enrolliert',
    running: 'Läuft…',
    run: 'Starten',
    mcToggle: '± Unsicherheit (MC)',
    mcToggleAria: 'Monte-Carlo-Unsicherheit beim Starten einbeziehen',
    mcDisabled: 'Erst mindestens einen Parameter mit 🎲 MC enrollieren (im Formular).',
    advanced: 'Erweitert',
    mcSettingsAria: 'Erweiterte Monte-Carlo-Einstellungen (Läufe & Seed)',
    mcSettingsTitle: 'Läufe & Seed anpassen',
    simulating: (pct: string) => `Simuliere… ${pct}`,
    cancel: 'Abbrechen',
  },
  en: {
    runs: 'Runs',
    seed: 'Seed',
    runsAriaMobile: 'Number of Monte Carlo runs (mobile)',
    seedAriaMobile: 'Random seed (mobile)',
    enrolled: 'enrolled',
    running: 'Running…',
    run: 'Run',
    mcToggle: '± Randomness (MC)',
    mcToggleAria: 'Include Monte-Carlo randomness when running',
    mcDisabled: 'Enroll at least one parameter with 🎲 MC first (in the form).',
    advanced: 'Advanced',
    mcSettingsAria: 'Advanced Monte Carlo settings (runs & seed)',
    mcSettingsTitle: 'Adjust runs & seed',
    simulating: (pct: string) => `Simulating… ${pct}`,
    cancel: 'Cancel',
  },
  es: {
    runs: 'Ejecuciones',
    seed: 'Semilla',
    runsAriaMobile: 'Número de ejecuciones de Monte Carlo (móvil)',
    seedAriaMobile: 'Semilla aleatoria (móvil)',
    enrolled: 'enrolados',
    running: 'Ejecutando…',
    run: 'Ejecutar',
    mcToggle: '± Aleatoriedad (MC)',
    mcToggleAria: 'Incluir la aleatoriedad de Monte Carlo al ejecutar',
    mcDisabled: 'Enrola primero al menos un parámetro con 🎲 MC (en el formulario).',
    advanced: 'Avanzado',
    mcSettingsAria: 'Ajustes avanzados de Monte Carlo (ejecuciones y semilla)',
    mcSettingsTitle: 'Ajustar ejecuciones y semilla',
    simulating: (pct: string) => `Simulando… ${pct}`,
    cancel: 'Cancelar',
  },
  it: {
    runs: 'Esecuzioni',
    seed: 'Seed',
    runsAriaMobile: 'Numero di esecuzioni di Monte Carlo (mobile)',
    seedAriaMobile: 'Seed casuale (mobile)',
    enrolled: 'enrolati',
    running: 'In esecuzione…',
    run: 'Esegui',
    mcToggle: '± Casualità (MC)',
    mcToggleAria: 'Includere la casualità di Monte Carlo all’esecuzione',
    mcDisabled: 'Includi prima almeno un parametro con 🎲 MC (nel modulo).',
    advanced: 'Avanzate',
    mcSettingsAria: 'Impostazioni avanzate di Monte Carlo (esecuzioni e seed)',
    mcSettingsTitle: 'Regola esecuzioni e seed',
    simulating: (pct: string) => `Simulazione… ${pct}`,
    cancel: 'Annulla',
  },
} as const;

/** Docked bottom bar on phones / sticky top action bar on desktop (roadmap 5a).
 *  One run flow (roadmap 2e): ▶ Run plus a ± Randomness (MC) toggle; runs &
 *  seed live in the Advanced drawer. */
export function RunsBar({
  lang, running, mcRuns, seed, mcProgress, enrolledCount,
  onRun, onCancelMc, onMcRunsChange, onSeedChange,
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
          <Button variant="filled" color="brand" onClick={onRun} disabled={running !== null}>
            {running === 'mc'
              ? t.simulating(mcProgress !== null ? Math.round(mcProgress * 100) + ' %' : '')
              : running === 'nominal'
                ? t.running
                : (
                  <>
                    <span>▶ {t.run}</span>
                    <span className="mobile-run-tag">🎲</span>
                  </>
                )}
          </Button>
          <Button
            variant="default"
            className="mc-opts-toggle"
            onClick={() => setShowMcOpts((s) => !s)}
            disabled={running !== null}
            aria-expanded={showMcOpts}
            aria-label={t.mcSettingsAria}
            title={t.mcSettingsTitle}
          >
            ⚙ {t.advanced}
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

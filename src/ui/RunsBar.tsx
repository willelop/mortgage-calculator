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

/** Docked bottom bar on phones / sticky top action bar on desktop (roadmap 5a). */
export function RunsBar({
  lang, running, mcRuns, seed, mcProgress, enrolledCount,
  onRunNominal, onRunMc, onCancelMc, onMcRunsChange, onSeedChange,
}: Props): JSX.Element {
  const de = lang === 'de';
  const [showMcOpts, setShowMcOpts] = useState(false);

  return (
    <div className="runs-bar">
      {showMcOpts && (
        <div className="mc-drawer">
          <label className="mc-field">
            <span>{de ? 'Läufe' : 'Runs'}</span>
            <NumberInput
              w={105}
              size="xs"
              min={100}
              max={10000}
              step={100}
              value={mcRuns}
              aria-label={de ? 'Anzahl der Monte-Carlo-Läufe (mobil)' : 'Number of Monte Carlo runs (mobile)'}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) {
                  onMcRunsChange(Math.max(100, Math.min(10000, Math.round(v))));
                }
              }}
            />
          </label>
          <label className="mc-field">
            <span>Seed</span>
            <NumberInput
              w={95}
              size="xs"
              value={seed}
              aria-label={de ? 'Zufalls-Seed (mobil)' : 'Random seed (mobile)'}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) onSeedChange(Math.round(v));
              }}
            />
          </label>
          <span className="mc-enrolled-note">{enrolledCount} {de ? 'enrolliert' : 'enrolled'}</span>
        </div>
      )}
      <div className="run-actions-row">
        <div className="run-group">
          <span className="run-group-label">{de ? 'Deterministisches Szenario' : 'Deterministic scenario'}</span>
          <Button variant="filled" color="brand" onClick={onRunNominal} disabled={running !== null}>
            {running === 'nominal'
              ? (de ? 'Läuft…' : 'Running…')
              : (
                <>
                  <span>▶ {de ? 'Starten' : 'Run'}</span>
                  <span className="mobile-run-tag">{de ? 'Szenario' : 'Scenario'}</span>
                </>
              )}
          </Button>
          <span className="hint">{de ? 'ein Durchlauf mit exakt deinen Eingaben' : 'one pass with your exact inputs'}</span>
        </div>
        <div className="run-group">
          <span className="run-group-label">🎲 Monte Carlo</span>
          <label className="mc-field desktop-mc-field">
            <span className="mc-field-lbl">{de ? 'Läufe' : 'Runs'}</span>
            <NumberInput
              w={92}
              size="xs"
              min={100}
              max={10000}
              step={100}
              value={mcRuns}
              aria-label={de ? 'Anzahl der Monte-Carlo-Läufe' : 'Number of Monte Carlo runs'}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) {
                  onMcRunsChange(Math.max(100, Math.min(10000, Math.round(v))));
                }
              }}
            />
          </label>
          <label className="mc-field desktop-mc-field">
            <span className="mc-field-lbl">Seed</span>
            <NumberInput
              w={80}
              size="xs"
              value={seed}
              aria-label={de ? 'Zufalls-Seed' : 'Random seed'}
              onChange={(v) => {
                if (typeof v === 'number' && Number.isFinite(v)) onSeedChange(Math.round(v));
              }}
            />
          </label>
          <span className="hint">{enrolledCount} {de ? 'Parameter enrolliert' : 'parameter(s) enrolled'}</span>
          <Button
            variant="default"
            className="mc-opts-toggle"
            onClick={() => setShowMcOpts((s) => !s)}
            aria-expanded={showMcOpts}
            aria-label={de ? 'Monte-Carlo-Einstellungen (Läufe & Seed)' : 'Monte Carlo settings (runs & seed)'}
            title={de ? 'Läufe & Seed anpassen' : 'Adjust runs & seed'}
          >
            ⚙ {mcRuns}
          </Button>
          <Button variant="filled" color="brand" onClick={onRunMc} disabled={running !== null}>
            {running === 'mc'
              ? (de ? `Simuliere… ${mcProgress !== null ? Math.round(mcProgress * 100) + ' %' : ''}` : `Simulating… ${mcProgress !== null ? Math.round(mcProgress * 100) + ' %' : ''}`)
              : (
                <>
                  <span>▶ {de ? 'Starten' : 'Run'}</span>
                  <span className="mobile-run-tag">🎲 MC</span>
                </>
              )}
          </Button>
          {running === 'mc' && (
            <Button variant="light" color="red" onClick={onCancelMc}>
              ✕ {de ? 'Abbrechen' : 'Cancel'}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

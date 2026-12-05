import React, { useState } from 'react';
import { Slider } from '@mantine/core';
import {
  ParamDef, ParamState, McSpec, Dist, labelOf, helpOf, selectOptionLabel,
} from '../engine/params';
import { useLang } from '../i18n';
import { ParamLabelBits, ParamRow, unitOf } from './ParamRow';

/** Shape of the per-key patch applied by the shared setter. */
export type Setter = (key: string, patch: Partial<{ value: number; on: boolean; mc: McSpec }>) => void;

const DIST_LABELS: Record<Dist, string> = {
  lognormal: 'Lognormal',
  normal: 'Normal',
  uniform: 'Uniform',
  triangular: 'Triangular',
};

const DIST_LABELS_DE: Record<Dist, string> = {
  lognormal: 'Lognormal',
  normal: 'Normal',
  uniform: 'Gleichverteilt',
  triangular: 'Dreieck',
};

/** Immutable setter factory shared by ParamForm and EssentialsForm. */
export function makeSetter(state: ParamState, onChange: (next: ParamState) => void): Setter {
  return (key, patch) => {
    const next: ParamState = {
      values: { ...state.values },
      on: { ...state.on },
      mc: { ...state.mc },
    };
    if (patch.value !== undefined) next.values[key] = patch.value;
    if (patch.on !== undefined) next.on[key] = patch.on;
    if (patch.mc !== undefined) next.mc[key] = patch.mc;
    onChange(next);
  };
}

/** Headline inputs that also get a slider (roadmap 4b): value input stays the
 *  source of truth; the slider mirrors and drives it (linked both ways). */
const SLIDER_PARAMS = new Set(['property_price', 'equity', 'fixed_rate', 'fixed_years']);

/** Controlled numeric input that keeps an editable string draft while focused so
 *  clearing/retyping on phone keypads never injects NaN into ParamState. */
export function NumericInput({
  value,
  min,
  max,
  step,
  ariaLabel,
  onValue,
}: {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  ariaLabel?: string;
  onValue: (next: number) => void;
}): JSX.Element {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);

  return (
    <input
      type="number"
      inputMode="decimal"
      value={focused && draft !== null ? draft : String(value)}
      min={min}
      max={max}
      step={step}
      aria-label={ariaLabel}
      onFocus={(e) => {
        setFocused(true);
        setDraft(e.currentTarget.value);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        if (focused) setDraft(raw);
        if (raw.trim() === '') return;
        const parsed = parseFloat(raw);
        if (Number.isFinite(parsed)) onValue(parsed);
      }}
      onBlur={() => {
        setFocused(false);
        setDraft(null);
      }}
    />
  );
}

/** 🎲 pill that enrolls a parameter into the Monte Carlo (roadmap 2d). */
export function McChip({
  def, state, set,
}: {
  def: ParamDef; state: ParamState; set: Setter;
}): JSX.Element {
  const lang = useLang();
  const label = labelOf(def, lang);
  const spec = state.mc[def.key];
  const mcOn = spec?.enabled ?? false;
  return (
    <label className="mc-toggle" title={lang === 'de' ? 'In der Monte-Carlo-Simulation zufällig variieren' : 'Vary randomly in the Monte Carlo simulation'}>
      <input
        type="checkbox"
        checked={mcOn}
        onChange={(e) => spec && set(def.key, { mc: { ...spec, enabled: e.target.checked } })}
        aria-label={lang === 'de' ? `${label} in die Monte-Carlo-Simulation aufnehmen` : `Enroll ${label} in Monte Carlo`}
      />
      🎲 MC
    </label>
  );
}

/** The distribution/min/max editor shown below an enrolled row. */
export function McEditor({
  def, state, set,
}: {
  def: ParamDef; state: ParamState; set: Setter;
}): JSX.Element {
  const lang = useLang();
  const label = labelOf(def, lang);
  const spec = state.mc[def.key];
  if (!spec) return <></>;
  return (
    <div className="param-mc">
      <select
        value={spec.dist}
        onChange={(e) => set(def.key, { mc: { ...spec, dist: e.target.value as Dist } })}
        aria-label={lang === 'de' ? `Verteilung für ${label}` : `Distribution for ${label}`}
      >
        {(Object.keys(DIST_LABELS) as Dist[]).map((dist) => (
          <option key={dist} value={dist}>
            {(lang === 'de' ? DIST_LABELS_DE : DIST_LABELS)[dist]}
          </option>
        ))}
      </select>
      <label>
        <span className="unit">min</span>
        <NumericInput
          value={spec.min}
          step={def.step ?? 1}
          onValue={(v) => set(def.key, { mc: { ...spec, min: v } })}
        />
      </label>
      <label>
        <span className="unit">max</span>
        <NumericInput
          value={spec.max}
          step={def.step ?? 1}
          onValue={(v) => set(def.key, { mc: { ...spec, max: v } })}
        />
      </label>
    </div>
  );
}

/** Parameter box: just the value (dimmed while its feature is disabled).
 *  With `withMc`, mcable rows get the 🎲 enrollment chip and expand the
 *  distribution editor below when enrolled (roadmap 2d). `neededDot` renders
 *  the subtle "not yet touched" marker of the essentials card (roadmap 2f). */
export function ValueBox({
  def, state, set, isOn, compact, withMc, neededDot,
}: {
  def: ParamDef; state: ParamState; set: Setter; isOn: boolean; compact: boolean;
  withMc?: boolean; neededDot?: boolean;
}): JSX.Element {
  const lang = useLang();
  const label = labelOf(def, lang);
  const help = helpOf(def, lang);
  const showMc = Boolean(withMc) && Boolean(def.mcable);
  const mcOn = state.mc[def.key]?.enabled ?? false;
  const cls = ['param-box', !isOn ? 'off' : '', showMc && mcOn ? 'mc-on' : ''].join(' ');
  return (
    <ParamRow
      className={cls}
      below={showMc && mcOn ? <McEditor def={def} state={state} set={set} /> : null}
    >
      <div className="param-label">
        {neededDot && <span className="needed-dot" aria-hidden />}
        <ParamLabelBits
          def={def}
          lang={lang}
          leading={showMc ? <McChip def={def} state={state} set={set} /> : undefined}
        />
      </div>
      <div className="param-input">
        {def.kind === 'select' ? (
            <select
              value={state.values[def.key]}
              onChange={(e) => set(def.key, { value: parseFloat(e.target.value) })}
              aria-label={label}
              title={help}
            >
              {(def.options ?? []).map((o) => (
                <option key={o.value} value={o.value}>{selectOptionLabel(def.key, o, lang)}</option>
              ))}
            </select>
          ) : (
            <>
              <NumericInput
                value={state.values[def.key]}
                min={def.min}
                max={def.max}
                step={def.step ?? 1}
                ariaLabel={label}
                onValue={(v) => set(def.key, { value: v })}
              />
              <span className="unit">{unitOf(def.kind, lang)}</span>
              {SLIDER_PARAMS.has(def.key) && (
                <Slider
                  className="param-slider"
                  size={compact ? 'md' : 'xs'}
                  radius="sm"
                  min={def.min ?? 0}
                  max={def.max ?? 100}
                  step={def.step ?? 1}
                  value={Math.min(Math.max(state.values[def.key], def.min ?? 0), def.max ?? 100)}
                  onChange={(v) => set(def.key, { value: v })}
                  aria-label={label}
                  label={undefined}
                />
              )}
            </>
          )}
        </div>
    </ParamRow>
  );
}

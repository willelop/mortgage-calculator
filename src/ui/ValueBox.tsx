import React, { useState } from 'react';
import { Slider } from '@mantine/core';
import {
  ParamDef, ParamState, McSpec, Dist, labelOf, helpOf, selectOptionLabel,
} from '../engine/params';
import { Lang, useLang } from '../i18n';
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

const DIST_LABELS_ES: Record<Dist, string> = {
  lognormal: 'Lognormal',
  normal: 'Normal',
  uniform: 'Uniforme',
  triangular: 'Triangular',
};

const DIST_LABELS_IT: Record<Dist, string> = {
  lognormal: 'Lognormale',
  normal: 'Normale',
  uniform: 'Uniforme',
  triangular: 'Triangolare',
};

const MC_STR: Record<Lang, { toggleTitle: string; enrollAria: (l: string) => string; distAria: (l: string) => string }> = {
  de: {
    toggleTitle: 'In der Monte-Carlo-Simulation zufällig variieren',
    enrollAria: (l) => `${l} in die Monte-Carlo-Simulation aufnehmen`,
    distAria: (l) => `Verteilung für ${l}`,
  },
  en: {
    toggleTitle: 'Vary randomly in the Monte Carlo simulation',
    enrollAria: (l) => `Enroll ${l} in Monte Carlo`,
    distAria: (l) => `Distribution for ${l}`,
  },
  es: {
    toggleTitle: 'Variar aleatoriamente en la simulación de Monte Carlo',
    enrollAria: (l) => `Incluir ${l} en Monte Carlo`,
    distAria: (l) => `Distribución de ${l}`,
  },
  it: {
    toggleTitle: 'Variare casualmente nella simulazione di Monte Carlo',
    enrollAria: (l) => `Includi ${l} nel Monte Carlo`,
    distAria: (l) => `Distribuzione di ${l}`,
  },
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
  const mcT = MC_STR[lang];
  return (
    <label className="mc-toggle" title={mcT.toggleTitle}>
      <input
        type="checkbox"
        checked={mcOn}
        onChange={(e) => spec && set(def.key, { mc: { ...spec, enabled: e.target.checked } })}
        aria-label={mcT.enrollAria(label)}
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
  const distLabels: Record<Dist, string> =
    lang === 'de' ? DIST_LABELS_DE : lang === 'es' ? DIST_LABELS_ES : lang === 'it' ? DIST_LABELS_IT : DIST_LABELS;
  return (
    <div className="param-mc">
      <select
        value={spec.dist}
        onChange={(e) => set(def.key, { mc: { ...spec, dist: e.target.value as Dist } })}
        aria-label={MC_STR[lang].distAria(label)}
      >
        {(Object.keys(DIST_LABELS) as Dist[]).map((dist) => (
          <option key={dist} value={dist}>
            {distLabels[dist]}
          </option>
        ))}
      </select>
      {(['min', 'max'] as const).map((bound) => (
        <label key={bound}>
          <span className="unit">{bound}</span>
          <NumericInput
            value={spec[bound]}
            step={def.step ?? 1}
            onValue={(v) => set(def.key, { mc: { ...spec, [bound]: v } })}
          />
        </label>
      ))}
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

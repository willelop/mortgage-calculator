import React, { useState } from 'react';
import { Slider } from '@mantine/core';
import {
  ParamDef, ParamState, McSpec, labelOf, helpOf, selectOptionLabel,
} from '../engine/params';
import { useLang } from '../i18n';
import { ParamLabelBits, ParamRow, unitOf } from './ParamRow';

/** Shape of the per-key patch applied by the shared setter. */
export type Setter = (key: string, patch: Partial<{ value: number; on: boolean; mc: McSpec }>) => void;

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

/** Parameter box: just the value (dimmed while its feature is disabled). */
export function ValueBox({
  def, state, set, isOn, compact,
}: {
  def: ParamDef; state: ParamState; set: Setter; isOn: boolean; compact: boolean;
}): JSX.Element {
  const lang = useLang();
  const label = labelOf(def, lang);
  const help = helpOf(def, lang);
  const cls = ['param-box', !isOn ? 'off' : ''].join(' ');
  return (
    <ParamRow
      className={cls}
      below={null}
    >
      <div className="param-label">
        <ParamLabelBits def={def} lang={lang} />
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

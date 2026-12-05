import React, { useEffect, useState } from 'react';
import { Tabs } from '@mantine/core';
import {
  PARAM_DEFS, MAIN_GROUPS, FORM_GROUPS, defVisible, paramIsOn,
  Group, FormTab, ParamDef, ParamState, McSpec, Dist, formGroupLabel, labelOf,
} from '../engine/params';
import { useLang } from '../i18n';
import { ParamLabelBits, ParamRow, unitOf } from './ParamRow';
import { ValueBox, NumericInput, makeSetter, type Setter } from './ValueBox';

interface Props {
  state: ParamState;
  onChange: (next: ParamState) => void;
}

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

/** A tab is a consolidated FORM_GROUPS entry; the Monte-Carlo section is
 *  appended until roadmap 2d moves enrollment inline. */
type Section = FormTab | 'mc';
const SECTIONS: Section[] = [...FORM_GROUPS.map((f) => f.key), 'mc'];

export function ParamForm({ state, onChange }: Props): JSX.Element {
  const lang = useLang();
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const onChangeMq = (e: MediaQueryListEvent) => setCompact(e.matches);
    mq.addEventListener('change', onChangeMq);
    return () => mq.removeEventListener('change', onChangeMq);
  }, []);

  const set: Setter = makeSetter(state, onChange);

  const [tab, setTab] = useState<Section>(SECTIONS[0]);

  const visible = (d: ParamDef) => defVisible(d, state.values);
  const isOn = (d: ParamDef) => paramIsOn(state, d);

  const groupDefs = (g: Group) =>
    PARAM_DEFS.filter((d) => d.group === g && d.kind !== 'switch' && visible(d));
  const tabDefs = (s: Section): ParamDef[] =>
    s === 'mc'
      ? []
      : (FORM_GROUPS.find((f) => f.key === s)?.groups ?? []).flatMap((g) => groupDefs(g));
  const mcDefs = () =>
    MAIN_GROUPS.flatMap((g) =>
      PARAM_DEFS.filter((d) => d.group === g && d.mcable && visible(d)),
    );
  const enrolled = () => mcDefs().filter((d) => state.mc[d.key]?.enabled ?? false).length;

  /** Tab titles: the MC section is not a FormTab, so title it here. */
  const tabTitle = (s: Section) => (s === 'mc' ? 'Monte Carlo' : formGroupLabel(s, lang));

  const sectionBody = (s: Section): JSX.Element =>
    s === 'mc' ? (
      <>
        <p className="muted tab-hint">
          {lang === 'de'
            ? 'Wähle, welche Werte zufällig simuliert werden. Jede aktivierte Zeile übernimmt ihren nominalen (medianen) Wert aus den Gruppen-Tabs; darunter stehen die Korrelationen zwischen den Zufallsschocks.'
            : 'Choose which values are simulated randomly. Each enrolled row takes its nominal (median) value from the group tabs; below are the correlations between the random shocks.'}
        </p>
        {PARAM_DEFS.filter((d) => d.group === 'correlations' && visible(d)).map((d) => (
          <ValueBox key={d.key} def={d} state={state} set={set} isOn={true} compact={compact} />
        ))}
        {mcDefs().map((d) => (
          <McRow key={d.key} def={d} state={state} set={set} />
        ))}
      </>
    ) : (
      <>
        {tabDefs(s).map((d) => (
          <ValueBox key={d.key} def={d} state={state} set={set} isOn={isOn(d)} compact={compact} />
        ))}
      </>
    );

  return (
    <div className="param-form">
      <Tabs
        className="param-tabs"
        value={tab}
        onChange={(v) => setTab((v ?? SECTIONS[0]) as Section)}
        keepMounted
      >
        <Tabs.List
          aria-label={lang === 'de' ? 'Parameterbereiche' : 'Parameter sections'}
        >
          {SECTIONS.map((s) => (
            <Tabs.Tab key={s} value={s} leftSection={s === 'mc' ? '🎲' : FORM_GROUPS.find((f) => f.key === s)?.icon}>
              {tabTitle(s)}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>

      <p className="muted tab-hint">
        {lang === 'de' ? (
          <>Die Tabs enthalten die <strong>Werte</strong> — ein deaktiviertes Merkmal wird gedimmt, und du schaltest Merkmale im <strong>⚙️ Optionen</strong>-Menü in der Kopfzeile ein oder aus.</>
        ) : (
          <>The tabs hold the <strong>values</strong> — a disabled feature is dimmed, and you
          switch features on or off in the <strong>⚙️ Options</strong> menu in the top bar.</>
        )}
      </p>

      {/* every panel stays mounted; inactive ones are display:none so state is never lost */}
      {SECTIONS.map((s) => (
        <div
          key={s}
          role="tabpanel"
          aria-label={tabTitle(s)}
          data-testid={`tab-panel-${s}`}
          style={{ display: tab === s ? undefined : 'none' }}
        >
          {sectionBody(s)}
        </div>
      ))}
    </div>
  );
}

/** Monte-Carlo row: enroll checkbox; the nominal value comes from its group tab. */
function McRow({ def, state, set }: { def: ParamDef; state: ParamState; set: Setter }): JSX.Element {
  const lang = useLang();
  const label = labelOf(def, lang);
  const spec = state.mc[def.key];
  const mcOn = spec?.enabled ?? false;
  const cls = ['param-box', mcOn ? 'mc-on' : ''].join(' ');
  return (
    <ParamRow
      className={cls}
      below={mcOn && spec && (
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
      )}
    >
      <div className="param-label">
        <ParamLabelBits
          def={def}
          lang={lang}
          leading={
            <input
              type="checkbox"
              className="toggle"
              checked={mcOn}
              onChange={(e) => spec && set(def.key, { mc: { ...spec, enabled: e.target.checked } })}
              aria-label={lang === 'de' ? `${label} in die Monte-Carlo-Simulation aufnehmen` : `Enroll ${label} in Monte Carlo`}
            />
          }
        />
      </div>
      <div className="param-input">
        <span className="unit">nominal: {state.values[def.key]} {unitOf(def.kind, lang)}</span>
      </div>
    </ParamRow>
  );
}


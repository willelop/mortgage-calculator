import React, { useEffect, useState } from 'react';
import { Tabs } from '@mantine/core';
import {
  PARAM_DEFS, MAIN_GROUPS, FORM_GROUPS, defVisible, paramIsOn,
  Group, FormTab, ParamDef, ParamState, formGroupLabel,
} from '../engine/params';
import { useLang } from '../i18n';
import { ValueBox, makeSetter, type Setter } from './ValueBox';

interface Props {
  state: ParamState;
  onChange: (next: ParamState) => void;
}

/** One tab per FORM_GROUPS entry (roadmap 2c); Monte-Carlo enrollment lives
 *  inline on every mcable row (roadmap 2d). */
const SECTIONS: FormTab[] = FORM_GROUPS.map((f) => f.key);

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

  const [tab, setTab] = useState<FormTab>(SECTIONS[0]);

  const visible = (d: ParamDef) => defVisible(d, state.values);
  const isOn = (d: ParamDef) => paramIsOn(state, d);

  const groupDefs = (g: Group) =>
    PARAM_DEFS.filter((d) => d.group === g && d.kind !== 'switch' && visible(d));
  const tabDefs = (s: FormTab): ParamDef[] =>
    (FORM_GROUPS.find((f) => f.key === s)?.groups ?? []).flatMap((g) => groupDefs(g));
  const mcDefs = () =>
    MAIN_GROUPS.flatMap((g) =>
      PARAM_DEFS.filter((d) => d.group === g && d.mcable && visible(d)),
    );
  const enrolledCount = mcDefs().filter((d) => state.mc[d.key]?.enabled ?? false).length;

  const tabTitle = (s: FormTab) => formGroupLabel(s, lang);

  // randomness card: auto-open when the first row is enrolled, never
  // force-closed over the user's manual collapse
  const [detailsOpen, setDetailsOpen] = useState(enrolledCount > 0);
  useEffect(() => {
    if (enrolledCount > 0) setDetailsOpen(true);
  }, [enrolledCount]);

  return (
    <div className="param-form">
      <Tabs
        className="param-tabs"
        value={tab}
        onChange={(v) => setTab((v ?? SECTIONS[0]) as FormTab)}
        keepMounted
      >
        <Tabs.List
          aria-label={lang === 'de' ? 'Parameterbereiche' : 'Parameter sections'}
        >
          {SECTIONS.map((s) => (
            <Tabs.Tab key={s} value={s} leftSection={FORM_GROUPS.find((f) => f.key === s)?.icon}>
              {tabTitle(s)}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs>

      <p className="muted tab-hint">
        {lang === 'de' ? (
          <>Die Tabs enthalten die <strong>Werte</strong> — ein deaktiviertes Merkmal wird gedimmt, und du schaltest Merkmale im <strong>⚙️ Optionen</strong>-Menü in der Kopfzeile ein oder aus. Mit dem <strong>🎲 MC</strong>-Knöpfchen variiert ein Wert in der Monte-Carlo-Simulation.</>
        ) : (
          <>The tabs hold the <strong>values</strong> — a disabled feature is dimmed, and you
          switch features on or off in the <strong>⚙️ Options</strong> menu in the top bar.
          The <strong>🎲 MC</strong> chip makes a value vary randomly in the Monte Carlo.</>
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
          {tabDefs(s).map((d) => (
            <ValueBox key={d.key} def={d} state={state} set={set} isOn={isOn(d)} compact={compact} withMc />
          ))}
        </div>
      ))}

      {/* correlations between the random shocks (roadmap 2d) */}
      <details
        className="mc-details"
        data-testid="mc-details"
        open={detailsOpen}
        onToggle={(e) => setDetailsOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary>
          🎲 {lang === 'de'
            ? `Zufallsannahmen: ${enrolledCount} von ${mcDefs().length} Parametern variiert`
            : `Randomness: ${enrolledCount} of ${mcDefs().length} parameters enrolled`}
        </summary>
        <div className="mc-details-body">
          {PARAM_DEFS.filter((d) => d.group === 'correlations' && visible(d)).map((d) => (
            <ValueBox key={d.key} def={d} state={state} set={set} isOn={true} compact={compact} />
          ))}
        </div>
      </details>
    </div>
  );
}

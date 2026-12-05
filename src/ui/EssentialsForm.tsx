import React, { useEffect, useState } from 'react';
import { Button } from '@mantine/core';
import {
  PARAM_DEFS, PARAM_MAP, defVisible, paramIsOn, ParamDef, ParamState,
} from '../engine/params';
import { useLang } from '../i18n';
import { ValueBox, makeSetter } from './ValueBox';

/** The essential rows of the "Your situation" card (roadmap 2b): the 9 params
 *  marked `tier: 'essential'` plus `initial_tilgung`, which the visibleWhen
 *  machinery swaps in whenever repayment is defined via Anfangstilgung
 *  (mode 0) — exactly the same swap the full form performs. Order follows the
 *  registry. */
export const ESSENTIALS_ORDER: string[] = [
  ...PARAM_DEFS.filter((d) => d.tier === 'essential').map((d) => d.key),
  'initial_tilgung',
];

interface Props {
  state: ParamState;
  onChange: (next: ParamState) => void;
  /** false => the card is hidden (full form shown); stays mounted either way */
  hidden?: boolean;
  onShowAll: () => void;
  /** keys the user has edited at least once (roadmap 2f): rows without one
   *  show the subtle "needed" dot */
  touched?: Set<string>;
  /** first-run hint under the card; hidden once any run has happened */
  showFirstRunHint?: boolean;
}

export function EssentialsForm({
  state, onChange, hidden, onShowAll, touched, showFirstRunHint,
}: Props): JSX.Element {
  const lang = useLang();
  const set = makeSetter(state, onChange);
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 720px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 720px)');
    const onMq = (e: MediaQueryListEvent) => setCompact(e.matches);
    mq.addEventListener('change', onMq);
    return () => mq.removeEventListener('change', onMq);
  }, []);

  const defs = ESSENTIALS_ORDER.map((k) => PARAM_MAP[k]).filter(
    (d): d is ParamDef => Boolean(d) && defVisible(d, state.values),
  );

  return (
    <div className="card essentials" hidden={hidden} data-testid="essentials-card">
      <h2>{lang === 'de' ? 'Deine Situation' : 'Your situation'}</h2>
      <p className="muted essentials-hint">
        {lang === 'de'
          ? 'Diese 9 Werte reichen für ein erstes Ergebnis — drücke ▶ Los.'
          : 'These 9 values are enough for a first result — press ▶ Run.'}
      </p>
      {defs.map((d) => (
        <ValueBox
          key={d.key}
          def={d}
          state={state}
          set={set}
          isOn={paramIsOn(state, d)}
          compact={compact}
          neededDot={touched ? !touched.has(d.key) : undefined}
        />
      ))}
      {showFirstRunHint && (
        <p className="muted essentials-first-hint" data-testid="first-run-hint">
          {lang === 'de'
            ? 'Fülle die 9 Werte aus und drücke ▶ Starten. Alles andere hat sinnvolle Standardwerte.'
            : 'Fill the 9 values, then press ▶ Run. Everything else has sensible defaults.'}
        </p>
      )}
      <Button
        className="essentials-show-all"
        variant="subtle"
        size="xs"
        onClick={onShowAll}
        data-testid="show-all-inputs"
      >
        {lang === 'de' ? 'Alle Eingaben zeigen →' : 'Show all inputs →'}
      </Button>
    </div>
  );
}

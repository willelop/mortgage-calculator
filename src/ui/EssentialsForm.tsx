import React from 'react';
import { Button } from '@mantine/core';
import {
  PARAM_DEFS, PARAM_MAP, defVisible, paramIsOn, ParamDef, ParamState,
} from '../engine/params';
import { Lang, useLang } from '../i18n';
import { ValueBox, makeSetter } from './ValueBox';
import { useIsCompact } from './use-media-query';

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

const STR: Record<Lang, { title: string; hint: string; firstRunHint: string; showAll: string }> = {
  de: {
    title: 'Deine Situation',
    hint: 'Diese 9 Werte reichen für ein erstes Ergebnis — drücke ▶ Los.',
    firstRunHint: 'Fülle die 9 Werte aus und drücke ▶ Starten. Alles andere hat sinnvolle Standardwerte.',
    showAll: 'Alle Eingaben zeigen →',
  },
  en: {
    title: 'Your situation',
    hint: 'These 9 values are enough for a first result — press ▶ Run.',
    firstRunHint: 'Fill the 9 values, then press ▶ Run. Everything else has sensible defaults.',
    showAll: 'Show all inputs →',
  },
  es: {
    title: 'Tu situación',
    hint: 'Estos 9 valores bastan para un primer resultado — pulsa ▶ Ejecutar.',
    firstRunHint: 'Rellena los 9 valores y pulsa ▶ Ejecutar. Todo lo demás tiene valores predeterminados razonables.',
    showAll: 'Mostrar todos los datos →',
  },
};

export function EssentialsForm({
  state, onChange, hidden, onShowAll, touched, showFirstRunHint,
}: Props): JSX.Element {
  const lang = useLang();
  const set = makeSetter(state, onChange);
  const compact = useIsCompact();

  const defs = ESSENTIALS_ORDER.map((k) => PARAM_MAP[k]).filter(
    (d): d is ParamDef => Boolean(d) && defVisible(d, state.values),
  );
  const t = STR[lang];

  return (
    <div className="card essentials" hidden={hidden} data-testid="essentials-card">
      <h2>{t.title}</h2>
      <p className="muted essentials-hint">{t.hint}</p>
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
        <p className="muted essentials-first-hint" data-testid="first-run-hint">{t.firstRunHint}</p>
      )}
      <Button
        className="essentials-show-all"
        variant="subtle"
        size="xs"
        onClick={onShowAll}
        data-testid="show-all-inputs"
      >
        {t.showAll}
      </Button>
    </div>
  );
}

import React, { useState } from 'react';
import { Button, Modal, Stepper } from '@mantine/core';
import {
  PARAM_MAP, defVisible, paramIsOn, num, labelOf, ParamDef, ParamState,
} from '../engine/params';
import { Lang, useLang } from '../i18n';
import { fmtEur, fmtPct } from '../format';
import { ValueBox, makeSetter } from './ValueBox';
import { useIsCompact } from './use-media-query';

/** All wizard strings, DE/EN/ES (roadmap v8). English is the test language.
 *  Exported so the Toolbar can reuse the open-button label. */
export const WIZARD_STR: Record<Lang, {
  open: string; title: string; next: string; back: string; finish: string;
  stepTitles: [string, string, string, string, string]; reviewHint: string;
  summaryLabel: string;
}> = {
  de: {
    open: 'Assistent',
    title: '🧭 Assistent — in 5 Schritten zum Ergebnis',
    next: 'Weiter →',
    back: '← Zurück',
    finish: '▶ Los — Ergebnis anzeigen',
    stepTitles: ['Immobilie', 'Finanzierung', 'Mieten', 'Anlegen', 'Prüfen & starten'],
    reviewHint: 'Ein letzter Blick auf die Eckwerte — dann rechnet der Rechner dein Szenario.',
    summaryLabel: 'Zusammenfassung',
  },
  en: {
    open: 'Wizard',
    title: '🧭 Wizard — your result in 5 steps',
    next: 'Next →',
    back: '← Back',
    finish: '▶ Run — show result',
    stepTitles: ['Property', 'Financing', 'Renting', 'Investing', 'Review & run'],
    reviewHint: 'A last look at the key figures — then the calculator runs your scenario.',
    summaryLabel: 'Summary',
  },
  es: {
    open: 'Asistente',
    title: '🧭 Asistente — tu resultado en 5 pasos',
    next: 'Siguiente →',
    back: '← Atrás',
    finish: '▶ Ejecutar — ver resultado',
    stepTitles: ['Inmueble', 'Financiación', 'Alquiler', 'Inversión', 'Revisar y ejecutar'],
    reviewHint: 'Un último vistazo a las cifras clave — la calculadora ejecuta tu escenario.',
    summaryLabel: 'Resumen',
  },
};

/** Param keys per step (roadmap v8). Step 5 is the review/run step.
 *  `initial_tilgung` / `monthly_payment` swap in via defVisible, exactly
 *  like the full form and the essentials card. */
const STEP_KEYS: string[][] = [
  ['property_price', 'horizon_years'],
  ['equity', 'fixed_rate', 'fixed_years', 'tilgung_mode', 'initial_tilgung', 'monthly_payment'],
  ['rent_cold', 'rent_increase'],
  ['expected_return_stocks', 'capital_stocks', 'capital_bonds'],
];

const REVIEW_STEP = STEP_KEYS.length; // index of the review step
const SUMMARY_KEYS = ['property_price', 'equity', 'fixed_rate', 'rent_cold', 'expected_return_stocks', 'horizon_years'];

interface Props {
  opened: boolean;
  onClose: () => void;
  state: ParamState;
  /** App's handleParamChange — keeps touched-dots and autosave working */
  onChange: (next: ParamState) => void;
  /** finish: close, run the nominal scenario, switch to the results tab */
  onFinish: () => void;
}

function fmtValue(def: ParamDef, state: ParamState): string {
  const v = num(state, def.key);
  if (def.kind === 'pct') return fmtPct(v / 100);
  if (def.kind === 'count') return String(Math.round(v));
  return fmtEur(v); // eur + mrate
}

/** Guided 5-step wizard over the essential parameters (roadmap v8).
 *  Reuses ValueBox rows so every input behaves like the full form. */
export function Wizard({ opened, onClose, state, onChange, onFinish }: Props): JSX.Element {
  const lang = useLang();
  const t = WIZARD_STR[lang];
  const [step, setStep] = useState(0);
  const compact = useIsCompact();
  const set = makeSetter(state, onChange);

  const close = () => {
    setStep(0);
    onClose();
  };
  const finish = () => {
    setStep(0);
    onFinish();
  };

  const stepDefs = (STEP_KEYS[step] ?? [])
    .map((k) => PARAM_MAP[k])
    .filter((d): d is ParamDef => Boolean(d) && defVisible(d, state.values));

  const summaryDefs = SUMMARY_KEYS
    .map((k) => PARAM_MAP[k])
    .filter((d): d is ParamDef => Boolean(d) && defVisible(d, state.values));

  return (
    <Modal
      opened={opened}
      onClose={close}
      title={t.title}
      size="lg"
      centered
      transitionProps={{ duration: 0 }}
    >
      <div className="wizard-steps">
        <Stepper
          active={step}
          onStepClick={setStep}
          size="sm"
          aria-label={t.title}
        >
          {t.stepTitles.map((s) => <Stepper.Step key={s} label={compact ? undefined : s} />)}
        </Stepper>
      </div>
      <div className="wizard-body" data-testid={`wizard-step-${step + 1}`}>
        {step < REVIEW_STEP ? (
          stepDefs.map((d) => (
            <ValueBox
              key={d.key}
              def={d}
              state={state}
              set={set}
              isOn={paramIsOn(state, d)}
              compact={compact}
            />
          ))
        ) : (
          <div className="wizard-summary" data-testid="wizard-summary">
            <p className="muted">{t.reviewHint}</p>
            <h3>{t.summaryLabel}</h3>
            <ul>
              {summaryDefs.map((d) => (
                <li key={d.key}>
                  <strong>{labelOf(d, lang)}</strong>: {fmtValue(d, state)}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="wizard-actions">
        {step > 0 && (
          <Button variant="default" onClick={() => setStep(step - 1)} data-testid="wizard-back">
            {t.back}
          </Button>
        )}
        {step < REVIEW_STEP ? (
          <Button onClick={() => setStep(step + 1)} data-testid="wizard-next">
            {t.next}
          </Button>
        ) : (
          <Button onClick={finish} data-testid="wizard-finish">
            {t.finish}
          </Button>
        )}
      </div>
    </Modal>
  );
}

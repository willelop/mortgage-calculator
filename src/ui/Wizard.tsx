import React, { useState } from 'react';
import { Button, Modal, Stepper } from '@mantine/core';
import {
  PARAM_MAP, defVisible, paramIsOn, num, labelOf, currentProfile, ParamDef, ParamState,
} from '../engine/params';
import { Lang, useLang } from '../i18n';
import { fmtEur, fmtPct } from '../format';
import { ValueBox, makeSetter } from './ValueBox';
import { useIsCompact } from './use-media-query';
import { WIZARD_STEPS, WIZARD_STEP_LABELS } from './wizard-steps';

/** All wizard strings, DE/EN/ES (roadmap v8/v9). English is the test language.
 *  Exported so the Toolbar can reuse the open-button label. */
export const WIZARD_STR: Record<Lang, {
  open: string; title: string; next: string; back: string; finish: string;
  reviewHint: string; summaryLabel: string;
  expertHint: string; expertButton: string;
}> = {
  de: {
    open: 'Assistent',
    title: '🧭 Assistent — Schritt für Schritt zum Ergebnis',
    next: 'Weiter →',
    back: '← Zurück',
    finish: '▶ Los — Ergebnis anzeigen',
    reviewHint: 'Ein letzter Blick auf die Eckwerte — dann rechnet der Rechner dein Szenario.',
    summaryLabel: 'Zusammenfassung',
    expertHint: 'Im Experten-Modus (🧩 Alle Merkmale) führst du alle Eingaben im vollständigen Formular durch.',
    expertButton: 'Vollständiges Formular öffnen →',
  },
  en: {
    open: 'Wizard',
    title: '🧭 Wizard — your result step by step',
    next: 'Next →',
    back: '← Back',
    finish: '▶ Run — show result',
    reviewHint: 'A last look at the key figures — then the calculator runs your scenario.',
    summaryLabel: 'Summary',
    expertHint: 'In Expert mode (🧩 Full detail) you enter everything in the full tabbed form.',
    expertButton: 'Open the full form →',
  },
  es: {
    open: 'Asistente',
    title: '🧭 Asistente — tu resultado paso a paso',
    next: 'Siguiente →',
    back: '← Atrás',
    finish: '▶ Ejecutar — ver resultado',
    reviewHint: 'Un último vistazo a las cifras clave — la calculadora ejecuta tu escenario.',
    summaryLabel: 'Resumen',
    expertHint: 'En modo Experto (🧩 Todos los detalles) introduces todo en el formulario completo.',
    expertButton: 'Abrir el formulario completo →',
  },
  it: {
    open: 'Procedura guidata',
    title: '🧭 Procedura guidata — il tuo risultato passo per passo',
    next: 'Avanti →',
    back: '← Indietro',
    finish: '▶ Esegui — mostra il risultato',
    reviewHint: 'Un ultimo sguardo ai valori chiave — poi il calcolatore esegue il tuo scenario.',
    summaryLabel: 'Riepilogo',
    expertHint: 'In modalità Esperto (🧩 Tutti i dettagli) inserisci tutto nel modulo completo a schede.',
    expertButton: 'Apri il modulo completo →',
  },
};

const SUMMARY_KEYS = ['property_price', 'equity', 'fixed_rate', 'rent_cold', 'expected_return_stocks', 'horizon_years'];

interface Props {
  opened: boolean;
  onClose: () => void;
  state: ParamState;
  /** App's handleParamChange — keeps touched-dots and autosave working */
  onChange: (next: ParamState) => void;
  /** finish: close, run the nominal scenario, switch to the results tab */
  onFinish: () => void;
  /** expert mode: open the full tabbed form instead of stepping */
  onShowFullForm?: () => void;
}

function fmtValue(def: ParamDef, state: ParamState): string {
  const v = num(state, def.key);
  if (def.kind === 'pct') return fmtPct(v / 100);
  if (def.kind === 'count') return String(Math.round(v));
  return fmtEur(v); // eur + mrate
}

/** Guided wizard over the essential parameters (roadmap v8), reactive to the
 *  active feature profile (roadmap v9 C2b): Simple/Standard render their step
 *  set from wizard-steps.ts; Expert (full) shows a hint + full-form button.
 *  Reuses ValueBox rows so every input behaves like the full form. */
export function Wizard({ opened, onClose, state, onChange, onFinish, onShowFullForm }: Props): JSX.Element {
  const lang = useLang();
  const t = WIZARD_STR[lang];
  const [step, setStep] = useState(0);
  const compact = useIsCompact();
  const set = makeSetter(state, onChange);

  // profile-reactive step set (roadmap v9 C2b); 'custom' falls back to the
  // standard set (a hand-toggled state gets the middle-complexity steps)
  const profile = currentProfile(state);
  const steps = WIZARD_STEPS[profile === 'full' ? 'full' : profile === 'simple' ? 'simple' : 'standard'];
  const labels = WIZARD_STEP_LABELS[lang];
  const isExpert = steps.length === 0;
  const reviewIdx = steps.length - 1; // last step is always the review step

  const close = () => {
    setStep(0);
    onClose();
  };
  const finish = () => {
    setStep(0);
    onFinish();
  };

  const stepDefs = (steps[step]?.keys ?? [])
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
      {isExpert ? (
        <div className="wizard-body" data-testid="wizard-expert">
          <p className="muted">{t.expertHint}</p>
          <div className="wizard-actions">
            <Button onClick={() => { setStep(0); onShowFullForm?.(); }} data-testid="wizard-full-form">
              {t.expertButton}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="wizard-steps">
            <Stepper
              active={step}
              onStepClick={setStep}
              size="sm"
              aria-label={t.title}
            >
              {steps.map((s) => (
                <Stepper.Step key={s.labelKey} label={compact ? undefined : labels[s.labelKey]} />
              ))}
            </Stepper>
          </div>
          <div className="wizard-body" data-testid={`wizard-step-${step + 1}`}>
            {step < reviewIdx ? (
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
            {step < reviewIdx ? (
              <Button onClick={() => setStep(step + 1)} data-testid="wizard-next">
                {t.next}
              </Button>
            ) : (
              <Button onClick={finish} data-testid="wizard-finish">
                {t.finish}
              </Button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}

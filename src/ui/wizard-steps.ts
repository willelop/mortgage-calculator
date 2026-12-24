// Roadmap v9 C2a: wizard step sets per feature profile (pure data).
// Wizard.tsx reads currentProfile(state) and renders the matching set.
// 'full' (Expert) has no steps: the wizard button opens the full form instead.
import { ProfileKey } from '../engine/params';
import { Lang } from '../i18n';

export interface WizardStepDef {
  /** param keys rendered in this step (visibleWhen still applies) */
  keys: string[];
  /** key into WIZARD_STEP_LABELS */
  labelKey: string;
}

export const WIZARD_STEPS: Record<ProfileKey, WizardStepDef[]> = {
  simple: [
    { keys: ['property_price', 'horizon_years'], labelKey: 'property' },
    { keys: ['equity', 'fixed_rate', 'fixed_years', 'tilgung_mode', 'initial_tilgung', 'monthly_payment'], labelKey: 'financing' },
    { keys: ['rent_cold', 'rent_increase'], labelKey: 'renting' },
    { keys: ['expected_return_stocks', 'capital_stocks', 'capital_bonds'], labelKey: 'investing' },
    { keys: [], labelKey: 'review' },
  ],
  standard: [
    { keys: ['property_price', 'horizon_years'], labelKey: 'property' },
    { keys: ['grunderwerbsteuer_rate', 'notary_rate', 'grundbuch_rate', 'makler_rate', 'renovation_budget'], labelKey: 'purchase' },
    { keys: ['equity', 'fixed_rate', 'fixed_years', 'followup_rate', 'loan_term_years', 'tilgung_mode', 'initial_tilgung', 'monthly_payment'], labelKey: 'financing' },
    { keys: ['rent_cold', 'nebenkosten_monthly', 'rent_increase'], labelKey: 'renting' },
    { keys: ['expected_return_stocks', 'expected_return_bonds', 'capital_stocks', 'capital_bonds'], labelKey: 'investing' },
    { keys: [], labelKey: 'review' },
  ],
  full: [],
};

export const WIZARD_STEP_LABELS: Record<Lang, Record<string, string>> = {
  de: {
    property: 'Immobilie',
    purchase: 'Kaufnebenkosten',
    financing: 'Finanzierung',
    renting: 'Mieten',
    investing: 'Anlegen',
    review: 'Prüfen & starten',
  },
  en: {
    property: 'Property',
    purchase: 'Purchase costs',
    financing: 'Financing',
    renting: 'Renting',
    investing: 'Investing',
    review: 'Review & run',
  },
  es: {
    property: 'Inmueble',
    purchase: 'Costes de compra',
    financing: 'Financiación',
    renting: 'Alquiler',
    investing: 'Inversión',
    review: 'Revisar y ejecutar',
  },
  it: {
    property: 'Immobile',
    purchase: 'Costi di acquisto',
    financing: 'Finanziamento',
    renting: 'Affitto',
    investing: 'Investimento',
    review: 'Verifica ed esegui',
  },
};

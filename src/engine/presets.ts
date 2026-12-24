/**
 * Named scenario presets (defaults, typical purchases, city/region examples).
 * Split out of state-io.ts (roadmap v6 2b) — state-io keeps only
 * encode/decode/localStorage concerns.
 */

import { ParamState, PARAM_MAP } from './params';

export interface Preset {
  name: string;
  description: string;
  /** German display name / description (`name`/`description` stay canonical, used as keys). */
  nameDe?: string;
  descriptionDe?: string;
  /** Spanish (Spain) display name / description. */
  nameEs?: string;
  descriptionEs?: string;
  values: Record<string, number>;
  on?: Record<string, boolean>;
}

/** Localized display name (fallback: canonical `name`). */
export function presetName(p: Preset, lang: 'de' | 'en' | 'es' | 'it'): string {
  if (lang === 'de') return p.nameDe ?? p.name;
  if (lang === 'es') return p.nameEs ?? p.name;
  return p.name;
}

/** Localized display description (fallback: canonical `description`). */
export function presetDescription(p: Preset, lang: 'de' | 'en' | 'es' | 'it'): string {
  if (lang === 'de') return p.descriptionDe ?? p.description;
  if (lang === 'es') return p.descriptionEs ?? p.description;
  return p.description;
}

export function applyPreset(s: ParamState, p: Preset): ParamState {
  const next: ParamState = {
    values: { ...s.values },
    on: { ...s.on },
    mc: { ...s.mc },
  };
  for (const [k, val] of Object.entries(p.values)) {
    if (PARAM_MAP[k]) next.values[k] = val;
  }
  for (const [k, val] of Object.entries(p.on ?? {})) {
    next.on[k] = val;
  }
  return next;
}

export const PRESETS: Preset[] = [
  {
    name: 'German default — 500 k€ house',
    nameDe: 'Deutscher Standard — 500-k€-Haus',
    nameEs: 'Estándar alemán — casa de 500 k€',
    description: '500 k€, 150 k€ equity, 10 y fixation, 25 y horizon.',
    descriptionDe: '500 k€, 150 k€ Eigenkapital, 10 J. Zinsbindung, 25 J. Horizont.',
    descriptionEs: '500 k€, 150 k€ de capital propio, tipo fijo 10 años, horizonte 25 años.',
    values: {},
  },
  {
    name: 'Starter flat — 350 k€ condo',
    nameDe: 'Starterwohnung — 350-k€-Eigentumswohnung',
    nameEs: 'Primer piso — vivienda de 350 k€',
    description: 'Smaller purchase, condo fees, lower rent.',
    descriptionDe: 'Kleinerer Kauf, Hausgeld, niedrigere Miete.',
    descriptionEs: 'Compra más pequeña, gastos de comunidad, alquiler más bajo.',
    values: {
      property_price: 350_000,
      equity: 105_000,
      hausgeld_annual: 2_400,
      rent_cold: 1_150,
      nebenkosten_monthly: 220,
      grunderwerbsteuer_rate: 6.0,
      renovation_budget: 5_000,
      capital_stocks: 25_000,
      capital_bonds: 10_000,
    },
    // Hausgeld is default-off; the preset promises condo fees, so enable it (roadmap v6 1b)
    on: { hausgeld_annual: true },
  },
  {
    name: 'Family house — 650 k€',
    nameDe: 'Einfamilienhaus — 650 k€',
    nameEs: 'Casa familiar — 650 k€',
    description: 'Bigger property, higher rent baseline, 30 y horizon.',
    descriptionDe: 'Größere Immobilie, höhere Mietbasis, 30 J. Horizont.',
    descriptionEs: 'Vivienda mayor, alquiler base más alto, horizonte de 30 años.',
    values: {
      property_price: 650_000,
      equity: 195_000,
      horizon_years: 30,
      rent_cold: 2_150,
      nebenkosten_monthly: 320,
      maintenance_rate: 1.2,
      renovation_budget: 20_000,
      capital_stocks: 60_000,
      capital_bonds: 25_000,
    },
  },
  // --- City / region presets (roadmap #21): the Grunderwerbsteuer rate is
  // Bundesland-specific (3.5 % … 6.5 %), and price/rent economics differ a lot
  // between cities. Each carries a short "why" in its description.
  {
    name: 'Munich — 850 k€ (Bavaria)',
    nameDe: 'München — 850 k€ (Bayern)',
    nameEs: 'Múnich — 850 k€ (Baviera)',
    description: 'Why: Bavaria has the lowest transfer tax (3.5 %), but extreme price-to-rent — cold rent of 2 900 € against an 850 k€ price makes renting mathematically strong.',
    descriptionDe: 'Warum: Bayern hat die niedrigste Grunderwerbsteuer (3,5 %), aber ein extremes Preis-Miet-Verhältnis — 2 900 € Kaltmiete bei 850 k€ Preis macht das Mieten mathematisch stark.',
    descriptionEs: 'Por qué: Baviera tiene el impuesto de transmisión más bajo (3,5 %), pero una relación precio-alquiler extrema — un alquiler de 2 900 € frente a un precio de 850 k€ hace que alquilar sea matemáticamente muy ventajoso.',
    values: {
      property_price: 850_000,
      equity: 255_000,
      grunderwerbsteuer_rate: 3.5,
      makler_rate: 3.57,
      grundsteuer_annual: 900,
      rent_cold: 2_900,
      nebenkosten_monthly: 350,
      rent_increase: 2.5,
      capital_stocks: 80_000,
      capital_bonds: 30_000,
    },
  },
  {
    name: 'Berlin — 590 k€',
    nameDe: 'Berlin — 590 k€',
    nameEs: 'Berlín — 590 k€',
    description: 'Why: 6.0 % transfer tax (Berlin), historically strong property appreciation and comparably moderate rents — good case for buying if growth holds.',
    descriptionDe: 'Warum: 6,0 % Grunderwerbsteuer (Berlin), historisch starke Wertsteigerungen und vergleichsweise moderate Mieten — gutes Kauf-Argument, solange die Wachstumsraten halten.',
    descriptionEs: 'Por qué: 6,0 % de impuesto de transmisión (Berlín), revalorización históricamente fuerte y alquileres comparativamente moderados — buen caso para comprar si el crecimiento se mantiene.',
    values: {
      property_price: 590_000,
      equity: 175_000,
      grunderwerbsteuer_rate: 6.0,
      makler_rate: 3.57,
      grundsteuer_annual: 800,
      rent_cold: 1_550,
      nebenkosten_monthly: 280,
      capital_stocks: 55_000,
      capital_bonds: 20_000,
    },
  },
  {
    name: 'Leipzig — 320 k€ (Saxony)',
    nameDe: 'Leipzig — 320 k€ (Sachsen)',
    nameEs: 'Leipzig — 320 k€ (Sajonia)',
    description: 'Why: affordable purchase with moderate rents — the freed monthly cash flow is small, so the decision is close and highly sensitive to appreciation.',
    descriptionDe: 'Warum: günstiger Kauf bei moderaten Mieten — die monatlich freie Differenz ist klein, damit ist die Entscheidung knapp und stark abhängig von der Wertentwicklung.',
    descriptionEs: 'Por qué: compra asequible con alquileres moderados — la diferencia mensual liberada es pequeña, así que la decisión es ajustada y muy sensible a la revalorización.',
    values: {
      property_price: 320_000,
      equity: 95_000,
      grunderwerbsteuer_rate: 5.5,
      makler_rate: 3.57,
      grundsteuer_annual: 500,
      rent_cold: 950,
      nebenkosten_monthly: 200,
      capital_stocks: 30_000,
      capital_bonds: 12_000,
    },
  },
  {
    name: 'Hamburg — 620 k€',
    nameDe: 'Hamburg — 620 k€',
    nameEs: 'Hamburgo — 620 k€',
    description: 'Why: 4.5 % transfer tax (Hamburg), high rents but also high prices — close to the national default, slightly friendlier taxes.',
    descriptionDe: 'Warum: 4,5 % Grunderwerbsteuer (Hamburg), hohe Mieten, aber auch hohe Preise — nah am Bundesdurchschnitt, steuerlich etwas freundlicher.',
    descriptionEs: 'Por qué: 4,5 % de impuesto de transmisión (Hamburgo), alquileres altos pero también precios altos — cerca de la media nacional, fiscalmente algo más amable.',
    values: {
      property_price: 620_000,
      equity: 185_000,
      grunderwerbsteuer_rate: 4.5,
      makler_rate: 3.57,
      grundsteuer_annual: 750,
      rent_cold: 1_750,
      nebenkosten_monthly: 300,
      capital_stocks: 60_000,
      capital_bonds: 22_000,
    },
  },
  {
    name: 'Pessimistic markets',
    nameDe: 'Pessimistische Märkte',
    nameEs: 'Mercados pesimistas',
    description: 'Low stock returns, property stagnation, high rent growth.',
    descriptionDe: 'Niedrige Aktienrenditen, stagnierende Immobilien, hohe Mietsteigerung.',
    descriptionEs: 'Rentabilidades bajas en bolsa, vivienda estancada, fuerte subida del alquiler.',
    values: {
      expected_return_stocks: 4.0,
      property_appreciation: 0.5,
      rent_increase: 3.0,
      rent_increase_linked_to_inflation: 1,
    },
  },
];

import React from 'react';
import { ScenarioResult } from '../engine/simulate';
import { SensitivityResult } from '../engine/sensitivity';
import { fmtEur, fmtSignedEur, fmtPct } from '../format';
import { Lang, useLang } from '../i18n';

const LOCALE: Record<Lang, string> = { de: 'de-DE', en: 'en-GB', es: 'es-ES', it: 'it-IT' };

interface Props {
  nominal: ScenarioResult;
  sens: SensitivityResult | null;
  inflationPct: number;
}

const STR = {
  de: {
    title: 'Entscheidungsvorlage — Kaufen oder mieten?',
    asOf: 'Stand',
    nominalNote: 'nominales Szenario, heutige €',
    inflation: 'Inflation',
    metric: 'Kennzahl',
    value: 'Wert',
    nwBuy: 'Nettovermögen Kaufen (Ende Horizont)',
    nwRent: 'Nettovermögen Mieten (Ende Horizont)',
    diff: 'Differenz (Kaufen − Mieten)',
    breakEven: 'Break-even-Jahr',
    notWithin: 'nicht im Horizont',
    monthly: 'Monatliche Rate an die Bank',
    totalInterest: 'Gesamte Zinslast',
    transactionCosts: 'Kaufnebenkosten (einmalig)',
    restschuld: (year: number) => `Restschuld nach Zinsbindung (Jahr ${year})`,
    levers: 'Die drei größten Hebel',
    parameter: 'Parameter',
    swing: 'Schwankung des Ergebnisses',
    foot: 'Erstellt mit dem Buy-vs-Rent-Rechner (Open Source). Alle Werte sind Modellannahmen, keine Beratung.',
  },
  en: {
    title: 'Decision sheet — buy or rent?',
    asOf: 'As of',
    nominalNote: 'nominal scenario, today’s €',
    inflation: 'inflation',
    metric: 'Metric',
    value: 'Value',
    nwBuy: 'Net worth — buy (end of horizon)',
    nwRent: 'Net worth — rent (end of horizon)',
    diff: 'Difference (buy − rent)',
    breakEven: 'Break-even year',
    notWithin: 'not within horizon',
    monthly: 'Monthly payment to the bank',
    totalInterest: 'Total mortgage interest',
    transactionCosts: 'Transaction costs (one-off)',
    restschuld: (year: number) => `Restschuld after fixed period (year ${year})`,
    levers: 'The three biggest levers',
    parameter: 'Parameter',
    swing: 'Outcome swing',
    foot: 'Created with the buy-vs-rent calculator (open source). All values are model assumptions, not advice.',
  },
  es: {
    title: 'Hoja de decisión — ¿comprar o alquilar?',
    asOf: 'Fecha',
    nominalNote: 'escenario nominal, € actuales',
    inflation: 'inflación',
    metric: 'Indicador',
    value: 'Valor',
    nwBuy: 'Patrimonio neto — comprar (fin del horizonte)',
    nwRent: 'Patrimonio neto — alquilar (fin del horizonte)',
    diff: 'Diferencia (comprar − alquilar)',
    breakEven: 'Año de equilibrio',
    notWithin: 'fuera del horizonte',
    monthly: 'Cuota mensual al banco',
    totalInterest: 'Intereses totales de la hipoteca',
    transactionCosts: 'Gastos de compraventa (pago único)',
    restschuld: (year: number) => `Deuda pendiente tras el tipo fijo (año ${year})`,
    levers: 'Las tres palancas más importantes',
    parameter: 'Parámetro',
    swing: 'Oscilación del resultado',
    foot: 'Creado con la calculadora buy-vs-rent (código abierto). Todos los valores son supuestos del modelo, no asesoramiento.',
  },
  it: {
    title: 'Scheda decisionale — comprare o affittare?',
    asOf: 'Al',
    nominalNote: 'scenario nominale, € attuali',
    inflation: 'inflazione',
    metric: 'Indicatore',
    value: 'Valore',
    nwBuy: 'Patrimonio netto — comprare (fine orizzonte)',
    nwRent: 'Patrimonio netto — affittare (fine orizzonte)',
    diff: 'Differenza (comprare − affittare)',
    breakEven: 'Anno di pareggio',
    notWithin: 'fuori dall’orizzonte',
    monthly: 'Rata mensile alla banca',
    totalInterest: 'Interessi totali del mutuo',
    transactionCosts: 'Costi di compravendita (una tantum)',
    restschuld: (year: number) => `Debito residuo dopo il tasso fisso (anno ${year})`,
    levers: 'Le tre leve più importanti',
    parameter: 'Parametro',
    swing: 'Oscillazione del risultato',
    foot: 'Creato con il calcolatore buy-vs-rent (open source). Tutti i valori sono ipotesi del modello, non una consulenza.',
  },
} as const;

/**
 * Entscheidungsvorlage (roadmap 4a): a print-only one-pager. Hidden on
 * screen; under `@media print` it is prepended to the printed output so a
 * "Print / PDF" produces a shareable decision sheet with the headline
 * numbers, the deltas that matter, and the strongest sensitivities.
 */
export function PrintOnePager({ nominal, sens, inflationPct }: Props): JSX.Element | null {
  const lang = useLang();
  const t = STR[lang];

  const last = nominal.nwBuy.length - 1;
  const buy = nominal.nwBuy[last];
  const rent = nominal.nwRent[last];
  const top3 = sens
    ? [...sens.rows].sort((a, b) => b.impact - a.impact).slice(0, 3)
    : [];

  const Row = ({ label, value }: { label: string; value: string }) => (
    <tr className="pop-row">
      <td>{label}</td>
      <td><strong>{value}</strong></td>
    </tr>
  );

  return (
    <section className="print-onepager" aria-hidden="true">
      {/* styled paragraph, not an <h1>: the page already has one and this block is print-only */}
      <p className="pop-title">{t.title}</p>
      <p className="pop-date">
        {t.asOf} {new Date().toLocaleDateString(LOCALE[lang])}
        {' · '}
        {t.nominalNote}
        {' · '}
        {fmtPct(inflationPct / 100)} {t.inflation}
      </p>

      <table>
        <thead>
          <tr>
            <th>{t.metric}</th>
            <th>{t.value}</th>
          </tr>
        </thead>
        <tbody>
          <Row label={t.nwBuy} value={fmtEur(buy)} />
          <Row label={t.nwRent} value={fmtEur(rent)} />
          <Row label={t.diff} value={fmtSignedEur(nominal.terminalDiff)} />
          <Row
            label={t.breakEven}
            value={nominal.breakEvenYear !== null ? `${nominal.breakEvenYear}` : t.notWithin}
          />
          <Row label={t.monthly} value={fmtEur(nominal.effectiveMonthlyPayment)} />
          <Row label={t.totalInterest} value={fmtEur(nominal.totalInterest)} />
          <Row label={t.transactionCosts} value={fmtEur(nominal.transactionCosts)} />
          {nominal.loanAmount > 0 && (
            <Row
              label={t.restschuld(nominal.fixationYear)}
              value={fmtEur(nominal.restschuldAtFixation)}
            />
          )}
        </tbody>
      </table>

      {top3.length > 0 && (
        <>
          <h2>{t.levers}</h2>
          <table>
            <thead>
              <tr>
                <th>{t.parameter}</th>
                <th>{t.swing}</th>
              </tr>
            </thead>
            <tbody>
              {top3.map((r) => (
                <tr className="pop-row" key={r.key}>
                  <td>{r.label}</td>
                  <td><strong>{fmtEur(r.impact)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <p className="pop-foot">{t.foot}</p>
    </section>
  );
}

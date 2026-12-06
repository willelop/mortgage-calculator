import React from 'react';
import { ScenarioResult, ScenarioDrivers } from '../engine/simulate';
import { AmortYear } from '../engine/mortgage';
import { McResult } from '../engine/monte-carlo';
import { SensitivityResult } from '../engine/sensitivity';
import { fmtEur, fmtSignedEur, fmtPct } from '../format';
import { PARAM_MAP, labelOf } from '../engine/params';
import { useLang } from '../i18n';
import { Plot } from './Plot';
import { chartLayout, yearAxisTitle } from './chart-layout';
import { downloadCsv } from './csv';

interface Props {
  nominal: ScenarioResult | null;
  mc: McResult | null;
  sens: SensitivityResult | null;
  inflationPct: number;
}

const COLORS = {
  buy: '#1a7f4b',
  rent: '#c05621',
};

/** All user-facing strings of this file, keyed by language. Entries that
 *  interpolate runtime values are small functions taking those values. */
const STR = {
  de: {
    realNote: (p: string) => `real (heutige €, ${p} p. a.)`,
    nominalNote: 'nominal',
    netWorthTitle: 'Nominales Szenario — Nettovermögen',
    realToggleTitle: 'Alle Beträge durch die Inflation seit heute teilen',
    showRealTerms: 'in realen Preisen zeigen (heutige €)',
    statBuyTotal: (n: string) => `Immobilie + Anlagen (Kaufen, ${n})`,
    statRentTotal: (n: string) => `Portfolio + Kaution (Mieten, ${n})`,
    statDiff: (n: string) => `Differenz (Kaufen − Mieten, ${n})`,
    breakEvenYear: 'Break-even-Jahr (Kaufen ≥ Mieten)',
    totalInterest: 'Gesamte Zinslast des Darlehens',
    restschuldAtFixation: (y: number) => `Restschuld nach Zinsbindung (Jahr ${y})`,
    impliedTilgung: 'Implizite Anfangstilgung (aus der Rate)',
    anfangstilgung: 'Anfangstilgung',
    perMonth: '/Mon.',
    transactionCosts: 'Kaufnebenkosten',
    effectiveRate: 'Effektiver Sollzins (inkl. Disagio)',
    effectiveRateVs: (n: string) => ` statt ${n} nominal`,
    chartNetWorthLabel: 'Liniendiagramm: Nettovermögen Kaufen vs. Mieten',
    chartNetWorthDesc: (h: number, d: string) => `Vergleich der Nettovermögen über ${h} Jahre; Enddifferenz ${d}.`,
    buy: 'Kaufen',
    rent: 'Mieten',
    netWorthYTitle: (s: string) => `Nettovermögen (€${s})`,
    netWorthYTitleReal: ', heutige Kaufkraft',
    year: (y: number) => `Jahr ${y}`,
    notInHorizon: 'nicht im Horizont',
    cumCostTitle: 'Kumulierte Kosten des Wohnens',
    cumCostLabel: 'Liniendiagramm: kumulierte Kosten des Wohnens',
    cumCostDesc: 'Kumulierte Ausgaben für Kaufen und Mieten über die Jahre — die Kurven laufen auseinander, je höher die laufenden Kosten sind.',
    buyAllCosts: 'Kaufen (alle Kosten)',
    rentAllCosts: 'Mieten (alle Kosten)',
    cumCostYTitle: 'Kumulierte Kosten (€)',
    sensTitle: 'Sensitivität — was das Kaufen−-Mieten-Ergebnis am meisten bewegt',
    sensDesc: 'Einzeln nacheinander: jeder Parameter an sein niedriges / hohes Ende gesetzt (MC-Bereich, falls enrolliert, sonst ± 10 %), alles andere nominal. Baseline-Differenz: ',
    sensLabel: 'Balkendiagramm: Sensitivität',
    sensAriaDesc: 'Balken zeigen, wie stark sich das Kaufen−Mieten-Ergebnis ändert, wenn jeder Parameter zwischen Minimum und Maximum variiert.',
    lowEnd: 'am unteren Ende',
    highEnd: 'am oberen Ende',
    sensXTitle: 'Endvermögensdifferenz, Kaufen − Mieten (€)',
    mcTitle: (runs: string) => `Monte Carlo — ${runs} simulierte Zukünfte`,
    mcBuyRicher: 'Immobilie: Kaufen endet reicher',
    mcOvertakes: 'Kaufen überholt Mieten im Horizont',
    mcMedianBreakEven: 'Medianes Break-even-Jahr',
    mcMedianDelta: 'Medianes Endvermögens-Delta (Kaufen − Mieten)',
    mcPctlDelta: '10.–90. Perzentil des Endvermögens-Deltas',
    mcHistTitle: 'Endvermögensdifferenz (Kaufen − Mieten)',
    mcHistLabel: 'Histogramm: Endvermögensdifferenz',
    mcHistDesc: 'Verteilung der simulierten Enddifferenzen; Balken rechts von null bedeuten Kaufen gewinnt.',
    mcHistXTitle: 'Differenz am Horizont (€)',
    runs: 'Läufe',
    fanLabel: 'Bänderdiagramm: Monte-Carlo-Nettovermögen',
    fanDesc: '10–90- und 25–75-Perzentilbänder für Kaufen und Mieten über die Jahre.',
    buyBand10: 'kaufen 10–90',
    buyBand25: 'kaufen 25–75',
    buyBandMedian: 'kaufen median',
    rentBand10: 'mieten 10–90',
    rentBand25: 'mieten 25–75',
    rentBandMedian: 'mieten median',
    buyMedian: 'Kaufen (Median)',
    rentMedian: 'Mieten (Median)',
    amortTitle: 'Tilgungsplan — Zins vs. Tilgung',
    csvAmortBtn: '⬇ CSV: Tilgungsplan',
    csvAllBtn: '⬇ CSV: alle Jahresdaten',
    amortDesc: 'Jahreszahlung in Euro, aufgeteilt nach Zinsen vs. Tilgung (reguläre Annuitätentilgung und Sondertilgung). Die Gesamthöhe der Balken ist die jeweilige Jahreszahlung: bei der Annuität konstant, bei linearer Tilgung oder nach Tilgungsfreijahren sinkt sie — der Rückgang ist direkt in Euro sichtbar.',
    amortLabel: 'Balkendiagramm: Tilgungsplan',
    amortAriaDesc: 'Jährliche Zahlung in Euro, aufgeteilt in Zins- und Tilgungsanteil — die Gesamthöhe der Balken zeigt, ob die Zahlung konstant bleibt (Annuität) oder sinkt (lineare Tilgung).',
    interest: 'Zins',
    amortizationAnnuity: 'Tilgung (Annuität)',
    amortYTitle: 'Jahreszahlung (€/Jahr)',
    amortSummary: (n: number) => `📅 Monatsraten & Jahrestabelle zeigen (${n} Zeilen)`,
    colYear: 'Jahr',
    colMonthlyRate: 'Monatsrate',
    colMonthlyRateTitle: 'Monatsrate ≈ Jahreszahlung / 12',
    colPayment: 'Zahlung',
    colInterest: 'Zins',
    colAmortization: 'Tilgung',
    colBalance: 'Restschuld (Jahresende)',
    driversTitle: 'Was dieses Szenario treibt',
    driversVerdictBuy: (d: string, y: number) => `Kaufen liegt am Horizont (Jahr ${y}) um ${d} vorn.`,
    driversVerdictRent: (d: string, y: number) => `Mieten liegt am Horizont (Jahr ${y}) um ${d} vorn.`,
    driversNoBreakEven: ' (kein Break-even im Horizont)',
    driversBreakEven: (y: number) => ` Break-even im Jahr ${y}.`,
    driversWealthStart: (w: string, f: string) =>
      `Beide Zweige starten mit demselben Vermögen (${w}); der anfängliche Rückstand beim Kaufen entspricht exakt den Kaufnebenkosten (${f}).`,
    driversAppreciation: (a: string, pct: string) => `Wertsteigerung der Immobilie: +${a} (${pct} p. a. auf den Kaufpreis).`,
    driversFriction: (f: string, s: string, tx: string) =>
      `Reibungsverluste: ${f} insgesamt (Kaufnebenkosten ${tx}, Verkaufskosten ${s}).`,
    driversRateVsReturn: (r: string, s: string) =>
      r < s
        ? `Der Sollzins (${r} p. a.) liegt unter der erwarteten Aktienrendite (${s} p. a.): Jede € Differenz mietend anzulegen ist produktiver, als den Kredit schneller zu tilgen — das begünstigt das Mieten (mit Kursschwankungsrisiko).`
        : `Der Sollzins (${r} p. a.) liegt über der erwarteten Aktienrendite (${s} p. a.): Schulden schneller abzubauen zahlt sich hier mehr aus als das Aktien-Portfolio — das begünstigt das Kaufen.`,
    driversRunningCosts: (o: string, r: string) =>
      `Laufende Kosten: Eigentümer ${o} (Grundsteuer, Hausgeld, Instandhaltung, Versicherung) vs. Miete ${r} über den Horizont.`,
    driversFreedCash: (f: string) => `Die monatliche Kostendifferenz wurde im Miet-Zweig mit ${f} Netto investiert (Zins­es­zins­effekt im Portfolio).`,
    driversPortfolioGrowth: (a: string, b: string) => `Miet-Portfolio: von ${a} auf ${b}.`,
    driversSaleNote: (s: string, t: string) =>
      `Hinweis: Der letzte Datenpunkt enthält den property sale — Verkaufs­kosten ${s}${t}. Deshalb wirkt die Kaufen-Linie am Ende gedrückt/flat.`,
    rawTitle: 'Rohdaten der Simulation (zum Debuggen)',
    rawSummary: (n: number) => `Jahresdaten zeigen (${n} Zeilen)`,
    colNwBuy: 'NW Kaufen',
    colNwRent: 'NW Mieten',
    colDiff: 'Differenz',
    colProperty: 'Immobilie',
    colLoan: 'Darlehen',
    colBuyPf: 'Portfolio Kaufen',
    colRentPf: 'Portfolio Mieten',
    colKaution: 'Kaution',
    colCumBuy: 'Kosten Kaufen (kum.)',
    colCumRent: 'Kosten Mieten (kum.)',
  },
  en: {
    realNote: (p: string) => `real terms (today's €, ${p} p.a.)`,
    nominalNote: 'nominal terms',
    netWorthTitle: 'Nominal scenario — net worth',
    realToggleTitle: 'Divide all amounts by inflation since today',
    showRealTerms: "show in real terms (today's €)",
    statBuyTotal: (n: string) => `Property + investments (buy, ${n})`,
    statRentTotal: (n: string) => `Portfolio + kaution (rent, ${n})`,
    statDiff: (n: string) => `Difference (buy − rent, ${n})`,
    breakEvenYear: 'Break-even year (buy ≥ rent)',
    totalInterest: 'Total mortgage interest',
    restschuldAtFixation: (y: number) => `Restschuld after fixed period (year ${y})`,
    impliedTilgung: 'Implied Anfangstilgung (from payment)',
    anfangstilgung: 'Anfangstilgung',
    perMonth: '/mo',
    transactionCosts: 'Transaction costs',
    effectiveRate: 'Effective fixed rate (incl. Disagio)',
    effectiveRateVs: (n: string) => ` vs ${n} nominal`,
    chartNetWorthLabel: 'Line chart: net worth, buy vs. rent',
    chartNetWorthDesc: (h: number, d: string) => `Net worth comparison over ${h} years; terminal difference ${d}.`,
    buy: 'Buy',
    rent: 'Rent',
    netWorthYTitle: (s: string) => `Net worth (€${s})`,
    netWorthYTitleReal: ", today's purchasing power",
    year: (y: number) => `year ${y}`,
    notInHorizon: 'not within horizon',
    cumCostTitle: 'Cumulative cost of staying',
    cumCostLabel: 'Line chart: cumulative cost of staying',
    cumCostDesc: 'Cumulative spending for buying and renting over the years — the curves diverge with running costs.',
    buyAllCosts: 'Buy (all costs)',
    rentAllCosts: 'Rent (all costs)',
    cumCostYTitle: 'Cumulative cost (€)',
    sensTitle: 'Sensitivity — what moves the buy−rent outcome most',
    sensDesc: 'One-at-a-time: each parameter set to its low / high end (MC range if enrolled, otherwise ± 10 %), everything else nominal. Baseline difference: ',
    sensLabel: 'Bar chart: sensitivity',
    sensAriaDesc: 'Bars show how much the buy−rent outcome shifts as each parameter varies between its minimum and maximum.',
    lowEnd: 'at low end',
    highEnd: 'at high end',
    sensXTitle: 'Terminal net worth difference, buy − rent (€)',
    mcTitle: (runs: string) => `Monte Carlo — ${runs} simulated futures`,
    mcBuyRicher: 'Property: buy ends richer',
    mcOvertakes: 'Buy overtakes rent within horizon',
    mcMedianBreakEven: 'Median break-even year',
    mcMedianDelta: 'Median terminal diff (buy − rent)',
    mcPctlDelta: '10th–90th pctl terminal diff',
    mcHistTitle: 'Terminal wealth difference (buy − rent)',
    mcHistLabel: 'Histogram: terminal wealth difference',
    mcHistDesc: 'Distribution of simulated terminal differences; bars right of zero mean buying wins.',
    mcHistXTitle: 'Difference at horizon (€)',
    runs: 'Runs',
    fanLabel: 'Band chart: Monte Carlo net worth',
    fanDesc: '10–90 and 25–75 percentile bands for buying and renting over the years.',
    buyBand10: 'buy 10–90',
    buyBand25: 'buy 25–75',
    buyBandMedian: 'buy median',
    rentBand10: 'rent 10–90',
    rentBand25: 'rent 25–75',
    rentBandMedian: 'rent median',
    buyMedian: 'Buy (median)',
    rentMedian: 'Rent (median)',
    amortTitle: 'Amortization — interest vs principal',
    csvAmortBtn: '⬇ CSV: amortization',
    csvAllBtn: '⬇ CSV: all yearly data',
    amortDesc: "Yearly payment in euros, split into interest vs. amortization (regular annuity repayment and Sondertilgung). The total bar height is the year's payment: constant for the annuity shape, declining for linear repayment or after grace years — the reduction is directly visible in euros.",
    amortLabel: 'Bar chart: amortization',
    amortAriaDesc: 'Yearly payment in euros split into interest and principal — the total bar height shows whether the payment stays constant (annuity) or declines (linear repayment).',
    interest: 'Interest',
    amortizationAnnuity: 'Amortization (annuity)',
    amortYTitle: 'Yearly payment (€/yr)',
    amortSummary: (n: number) => `📅 Show monthly rates & yearly detail table (${n} rows)`,
    colYear: 'Year',
    colMonthlyRate: 'Monthly rate',
    colMonthlyRateTitle: 'Monthly mortgage rate ≈ annual payment / 12',
    colPayment: 'Payment',
    colInterest: 'Interest',
    colAmortization: 'Amortization',
    colBalance: 'Balance (end of year)',
    driversTitle: 'What drives this scenario',
    driversVerdictBuy: (d: string, y: number) => `Buying ends ahead by ${d} at the horizon (year ${y}).`,
    driversVerdictRent: (d: string, y: number) => `Renting ends ahead by ${d} at the horizon (year ${y}).`,
    driversNoBreakEven: ' (no break-even within the horizon)',
    driversBreakEven: (y: number) => ` Break-even in year ${y}.`,
    driversWealthStart: (w: string, f: string) =>
      `Both branches start from the same wealth (${w}); buying is initially behind by exactly the transaction costs (${f}).`,
    driversAppreciation: (a: string, pct: string) => `Property appreciation: +${a} (${pct} p.a. on the purchase price).`,
    driversFriction: (f: string, s: string, tx: string) =>
      `Friction: ${f} in total (transaction costs ${tx}, selling costs ${s}).`,
    driversRateVsReturn: (r: string, s: string) =>
      r < s
        ? `The mortgage rate (${r} p.a.) is below the expected stock return (${s} p.a.): investing each freed euro beats paying down the loan faster — this favors renting (with market risk).`
        : `The mortgage rate (${r} p.a.) is above the expected stock return (${s} p.a.): paying down debt pays off more than the stock portfolio here — this favors buying.`,
    driversRunningCosts: (o: string, r: string) =>
      `Running costs: owner ${o} (property tax, Hausgeld, maintenance, insurance) vs. rent ${r} over the horizon.`,
    driversFreedCash: (f: string) => `The monthly cost difference was invested net ${f} in the renting branch (compounding in the portfolio).`,
    driversPortfolioGrowth: (a: string, b: string) => `Rent portfolio: from ${a} to ${b}.`,
    driversSaleNote: (s: string, t: string) =>
      `Note: the last data point includes the property sale — selling costs ${s}${t}. That is why the buy line dips/goes flat at the horizon.`,
    rawTitle: 'Raw simulation data (for debugging)',
    rawSummary: (n: number) => `Show yearly data (${n} rows)`,
    colNwBuy: 'NW buy',
    colNwRent: 'NW rent',
    colDiff: 'Difference',
    colProperty: 'Property',
    colLoan: 'Loan',
    colBuyPf: 'Portfolio buy',
    colRentPf: 'Portfolio rent',
    colKaution: 'Kaution',
    colCumBuy: 'Buy costs (cum.)',
    colCumRent: 'Rent costs (cum.)',
  },
} as const;

export function Results({ nominal, mc, sens, inflationPct }: Props): JSX.Element | null {
  const lang = useLang();
  const t = STR[lang];
  const de = lang === 'de';
  const [realTerms, setRealTerms] = React.useState(false);

  /** deflate a value at year index i when real terms are selected */
  const deflate = React.useCallback(
    (v: number, i: number) => (realTerms ? v / Math.pow(1 + inflationPct / 100, i) : v),
    [realTerms, inflationPct],
  );

  if (!nominal) return null;
  const H = nominal.horizon;
  const inf = inflationPct / 100;

  const termsNote = realTerms ? t.realNote(fmtPct(inf)) : t.nominalNote;

  const nwBuyShown = nominal.nwBuy.map(deflate);
  const nwRentShown = nominal.nwRent.map(deflate);

  const yearOf = (y: number | null) =>
    y !== null ? t.year(y) : t.notInHorizon;

  return (
    <div className="results">
      <section className="card">
        <div className="card-head">
          <h2>{t.netWorthTitle} ({termsNote})</h2>
          <label className="terms-toggle" title={t.realToggleTitle}>
            <input
              type="checkbox"
              checked={realTerms}
              onChange={(e) => setRealTerms(e.target.checked)}
            />
            {t.showRealTerms}
          </label>
        </div>
        <div className="keynumbers">
          <Stat label={t.statBuyTotal(termsNote)} value={fmtEur(nominal.nwBuy[nominal.nwBuy.length - 1] / Math.pow(1 + inf, realTerms ? H : 0))} />
          <Stat label={t.statRentTotal(termsNote)} value={fmtEur(nominal.nwRent[nominal.nwRent.length - 1] / Math.pow(1 + inf, realTerms ? H : 0))} />
          <Stat
            label={t.statDiff(termsNote)}
            value={fmtSignedEur(nominal.terminalDiff / Math.pow(1 + inf, realTerms ? H : 0))}
            highlight={nominal.terminalDiff >= 0 ? 'good' : 'bad'}
          />
          <Stat label={t.breakEvenYear} value={yearOf(nominal.breakEvenYear)} />
          <Stat label={t.totalInterest} value={fmtEur(nominal.totalInterest)} />
          {nominal.loanAmount > 0 && (
            <Stat
              label={t.restschuldAtFixation(nominal.fixationYear)}
              value={fmtEur(nominal.restschuldAtFixation)}
            />
          )}
          {nominal.loanAmount > 0 && (
            <Stat
              label={nominal.paymentMode
                ? t.impliedTilgung
                : t.anfangstilgung}
              value={` ${fmtPct(nominal.effectiveTilgungPct / 100)} · ${fmtEur(nominal.effectiveMonthlyPayment)}${t.perMonth}`}
            />
          )}
          <Stat label={t.transactionCosts} value={fmtEur(nominal.transactionCosts)} />
          {nominal.effectiveFixedRatePct !== nominal.nominalFixedRatePct && (
            <Stat
              label={t.effectiveRate}
              value={`${fmtPct(nominal.effectiveFixedRatePct / 100)}${t.effectiveRateVs(fmtPct(nominal.nominalFixedRatePct / 100))}`}
            />
          )}
        </div>
        <Plot
          ariaLabel={t.chartNetWorthLabel}
          ariaDescription={t.chartNetWorthDesc(H, fmtSignedEur(nominal.terminalDiff))}
          data={[
            {
              x: nominal.years,
              y: nwBuyShown,
              name: t.buy,
              mode: 'lines',
              line: { color: COLORS.buy, width: 3 },
            },
            {
              x: nominal.years,
              y: nwRentShown,
              name: t.rent,
              mode: 'lines',
              line: { color: COLORS.rent, width: 3 },
            },
          ]}
          layout={chartLayout({
            xTitle: yearAxisTitle(lang),
            yTitle: t.netWorthYTitle(realTerms ? t.netWorthYTitleReal : ''),
            yTickFormat: ',.0f',
          })}
        />
        <RawDataTable nominal={nominal} />
      </section>

      {nominal.loanAmount > 0 && <AmortizationSection amort={nominal.amortization} nominal={nominal} />}

      <DriversCard drivers={nominal.drivers} nominal={nominal} />

      <section className="card">
        <h2>{t.cumCostTitle}</h2>
        <Plot
          ariaLabel={t.cumCostLabel}
          ariaDescription={t.cumCostDesc}
          data={[
            {
              x: nominal.years,
              y: nominal.buyCumCost,
              name: t.buyAllCosts,
              mode: 'lines',
              stackgroup: undefined,
              line: { color: COLORS.buy },
              fill: 'tozeroy',
            },
            {
              x: nominal.years,
              y: nominal.rentCumCost,
              name: t.rentAllCosts,
              mode: 'lines',
              line: { color: COLORS.rent },
              fill: 'tozeroy',
            },
          ]}
          layout={chartLayout({
            xTitle: yearAxisTitle(lang),
            yTitle: t.cumCostYTitle,
            yTickFormat: ',.0f',
          })}
        />
      </section>

      {mc && <MonteCarloResults mc={mc} deflate={deflate} realTerms={realTerms} inflationPct={inflationPct} />}

      {sens && sens.rows.length > 0 && (
        <section className="card">
          <h2>{t.sensTitle}</h2>
          <p className="muted">
            {t.sensDesc}
            {fmtSignedEur(sens.baseDiff)}.
          </p>
          <Plot
            ariaLabel={t.sensLabel}
            ariaDescription={t.sensAriaDesc}
            height={Math.max(240, Math.min(sens.rows.length, 14) * 34)}
            data={[
              {
                type: 'bar',
                orientation: 'h',
                y: sens.rows.map((r) => sensRowLabel(r, de)),
                x: sens.rows.map((r) => r.diffAtLow),
                name: t.lowEnd,
                marker: { color: '#c05621' },
              },
              {
                type: 'bar',
                orientation: 'h',
                y: sens.rows.map((r) => sensRowLabel(r, de)),
                x: sens.rows.map((r) => r.diffAtHigh),
                name: t.highEnd,
                marker: { color: '#1a7f4b' },
              },
            ]}
            layout={chartLayout({
              xTitle: t.sensXTitle,
              xTickFormat: ',.0f',
              margin: { l: 260 },
              hoverX: false,
              extra: { barmode: 'overlay', opacity: 0.85, yaxis: { automargin: true } },
            })}
          />
        </section>
      )}
    </div>
  );
}

/** Sensitivity rows carry the English label from the engine; localize via the param key. */
function sensRowLabel(r: { key: string; label: string }, de: boolean): string {
  const def = PARAM_MAP[r.key];
  if (!def) return r.label;
  return labelOf(def, de ? 'de' : 'en');
}

function MonteCarloResults({
  mc,
  deflate,
  realTerms,
  inflationPct,
}: {
  mc: McResult;
  deflate: (v: number, i: number) => number;
  realTerms: boolean;
  inflationPct: number;
}): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const years = mc.years;
  const H = years.length - 1;
  const termsNote = realTerms ? t.realNote(fmtPct(inflationPct / 100)) : t.nominalNote;
  return (
    <>
      <section className="card">
        <h2>{t.mcTitle(mc.runs.toLocaleString('de-DE'))} ({termsNote})</h2>
        <div className="keynumbers">
          <Stat label={t.mcBuyRicher} value={fmtPct(mc.probBuyBeats)} highlight={mc.probBuyBeats >= 0.5 ? 'good' : 'bad'} />
          <Stat label={t.mcOvertakes} value={fmtPct(mc.probBreakeven)} />
          <Stat label={t.mcMedianBreakEven} value={mc.medianBreakEven !== null ? t.year(mc.medianBreakEven) : '—'} />
          <Stat label={t.mcMedianDelta} value={fmtSignedEur(deflate(mc.diffBands.p50[years.length - 1], H))} />
          <Stat label={t.mcPctlDelta} value={`${fmtEur(deflate(mc.diffBands.p10[years.length - 1], H))} … ${fmtEur(deflate(mc.diffBands.p90[years.length - 1], H))}`} />
        </div>
        <FanChart mc={mc} deflate={deflate} realTerms={realTerms} />
      </section>

      <section className="card">
        <h2>{t.mcHistTitle}</h2>
        <Plot
          ariaLabel={t.mcHistLabel}
          ariaDescription={t.mcHistDesc}
          data={[
            {
              x: mc.terminalDiff.map((v) => deflate(v, H)),
              type: 'histogram',
              nbinsx: 60,
              marker: { color: '#4a6fa5' },
            },
          ]}
          layout={chartLayout({
            xTitle: t.mcHistXTitle,
            xTickFormat: ',.0f',
            yTitle: t.runs,
            bargap: 0.05,
          })}
        />
      </section>

    </>
  );
}

function FanChart({
  mc,
  deflate,
  realTerms,
}: {
  mc: McResult;
  deflate: (v: number, i: number) => number;
  realTerms: boolean;
}): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const years = mc.years;
  const def = (arr: number[]) => arr.map(deflate);

  const bandFill = (upper: number[], lower: number[], name: string, color: string) => ({
    x: years,
    y: upper.map(deflate),
    name,
    type: 'scatter',
    mode: 'lines',
    line: { width: 0 },
    fill: 'tonexty' as const,
    fillcolor: color,
    showlegend: false,
    hoverinfo: 'skip' as const,
  });
  const bandStart = (lower: number[], name: string, color: string) => ({
    x: years,
    y: lower.map(deflate),
    name,
    type: 'scatter',
    mode: 'lines',
    line: { width: 0 },
    fill: 'tozeroy' as const,
    fillcolor: color,
    showlegend: false,
    hoverinfo: 'skip' as const,
  });

  return (
    <Plot
      ariaLabel={t.fanLabel}
      ariaDescription={t.fanDesc}
      height={340}
      data={[
        // buy bands
        bandStart(mc.buyBands.p10, t.buyBand10, 'rgba(26,127,75,0.15)'),
        bandFill(mc.buyBands.p90, mc.buyBands.p10, t.buyBand10, 'rgba(26,127,75,0.15)'),
        bandFill(mc.buyBands.p75, mc.buyBands.p25, t.buyBand25, 'rgba(26,127,75,0.3)'),
        bandFill(mc.buyBands.p50, mc.buyBands.p25, t.buyBandMedian, 'rgba(26,127,75,0.3)'),
        // rent bands
        bandStart(mc.rentBands.p10, t.rentBand10, 'rgba(192,86,33,0.12)'),
        bandFill(mc.rentBands.p90, mc.rentBands.p10, t.rentBand10, 'rgba(192,86,33,0.12)'),
        bandFill(mc.rentBands.p75, mc.rentBands.p25, t.rentBand25, 'rgba(192,86,33,0.25)'),
        bandFill(mc.rentBands.p50, mc.rentBands.p25, t.rentBandMedian, 'rgba(192,86,33,0.25)'),
        // medians on top
        {
          x: years,
          y: def(mc.buyBands.p50),
          name: t.buyMedian,
          type: 'scatter',
          mode: 'lines',
          line: { color: COLORS.buy, width: 2 },
        },
        {
          x: years,
          y: def(mc.rentBands.p50),
          name: t.rentMedian,
          type: 'scatter',
          mode: 'lines',
          line: { color: COLORS.rent, width: 2 },
        },
      ]}
      layout={chartLayout({
        xTitle: yearAxisTitle(lang),
        yTitle: t.netWorthYTitle(realTerms ? t.netWorthYTitleReal : ''),
        yTickFormat: ',.0f',
      })}
    />
  );
}

const AMORT_COLORS = {
  interest: '#c05621',
  principal: '#1a7f4b',
  sonder: '#4a6fa5',
};

type Str = (typeof STR)[keyof typeof STR];

/** One column of a data table: the single source for the on-screen header,
 *  the cells and the CSV export (header + values) of that column. */
interface TableCol<T> {
  label: string;
  title?: string;
  /** Append " EUR" to the header on screen and in the CSV export. */
  csvEur?: boolean;
  className?: (v: T) => string | undefined;
  text: (v: T) => React.ReactNode;
  csv: (v: T) => string;
}

function csvFromCols<T>(cols: TableCol<T>[], rows: T[]): { header: string[]; rows: string[][] } {
  return {
    header: cols.map((c) => (c.csvEur ? `${c.label} EUR` : c.label)),
    rows: rows.map((r) => cols.map((c) => c.csv(r))),
  };
}

/** Generic table rendering driven entirely by a TableCol spec. */
function DataTable<T>({
  cols,
  rows,
  rowKey,
}: {
  cols: TableCol<T>[];
  rows: T[];
  rowKey: (v: T) => string | number;
}): JSX.Element {
  return (
    <div className="amort-table-wrap">
      <table className="amort-table">
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c.label} title={c.title}>
                {c.label}
                {c.csvEur ? ' (EUR)' : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)}>
              {cols.map((c) => (
                <td key={c.label} className={c.className?.(r)}>
                  {c.text(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Amortization table: defined once, used for the on-screen table and its CSV. */
const AMORT_COLS = (t: Str): TableCol<AmortYear>[] => [
  { label: t.colYear, text: (r) => r.year, csv: (r) => String(r.year) },
  {
    label: t.colMonthlyRate,
    title: t.colMonthlyRateTitle,
    text: (r) => (r.payment > 0.005 ? `${fmtEur(r.payment / 12)}${t.perMonth}` : '—'),
    csv: (r) => (r.payment / 12).toFixed(2),
  },
  { label: t.colPayment, csvEur: true, text: (r) => fmtEur(r.payment), csv: (r) => r.payment.toFixed(2) },
  { label: t.colInterest, csvEur: true, className: () => 'amort-neg', text: (r) => fmtEur(r.interest), csv: (r) => r.interest.toFixed(2) },
  { label: t.colAmortization, csvEur: true, className: () => 'amort-pos', text: (r) => fmtEur(r.principal), csv: (r) => r.principal.toFixed(2) },
  { label: 'Sondertilgung', csvEur: true, className: () => 'amort-sonder', text: (r) => fmtEur(r.sondertilgung), csv: (r) => r.sondertilgung.toFixed(2) },
  { label: t.colBalance, csvEur: true, text: (r) => fmtEur(r.balanceEnd), csv: (r) => r.balanceEnd.toFixed(2) },
];

/** Yearly buy-vs-rent table: defined once, used for the on-screen table and its CSV. */
const RAW_COLS = (t: Str): TableCol<{ nominal: ScenarioResult; i: number }>[] => [
  { label: t.colYear, text: ({ nominal, i }) => nominal.years[i], csv: ({ nominal, i }) => String(nominal.years[i]) },
  { label: t.colNwBuy, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.nwBuy[i]), csv: ({ nominal, i }) => nominal.nwBuy[i].toFixed(2) },
  { label: t.colNwRent, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.nwRent[i]), csv: ({ nominal, i }) => nominal.nwRent[i].toFixed(2) },
  {
    label: t.colDiff,
    csvEur: true,
    className: ({ nominal, i }) => (nominal.nwBuy[i] >= nominal.nwRent[i] ? 'amort-pos' : 'amort-neg'),
    text: ({ nominal, i }) => fmtSignedEur(nominal.nwBuy[i] - nominal.nwRent[i]),
    csv: ({ nominal, i }) => (nominal.nwBuy[i] - nominal.nwRent[i]).toFixed(2),
  },
  { label: t.colProperty, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.propertyValue[i]), csv: ({ nominal, i }) => nominal.propertyValue[i].toFixed(2) },
  { label: t.colLoan, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.loanBalance[i]), csv: ({ nominal, i }) => nominal.loanBalance[i].toFixed(2) },
  { label: t.colBuyPf, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.buyPortfolio[i]), csv: ({ nominal, i }) => nominal.buyPortfolio[i].toFixed(2) },
  { label: t.colRentPf, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.rentPortfolio[i]), csv: ({ nominal, i }) => nominal.rentPortfolio[i].toFixed(2) },
  { label: t.colKaution, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.kautionValue[i]), csv: ({ nominal, i }) => nominal.kautionValue[i].toFixed(2) },
  { label: t.colCumBuy, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.buyCumCost[i]), csv: ({ nominal, i }) => nominal.buyCumCost[i].toFixed(2) },
  { label: t.colCumRent, csvEur: true, text: ({ nominal, i }) => fmtEur(nominal.rentCumCost[i]), csv: ({ nominal, i }) => nominal.rentCumCost[i].toFixed(2) },
];

/** Yearly amortization: % of each year's payment going to interest vs principal,
 *  plus the full yearly table (payments, interest, regular amortization,
 *  Sondertilgung, remaining balance). Rows stop when the loan is repaid. */
function AmortizationSection({ amort, nominal }: { amort: AmortYear[]; nominal: ScenarioResult }): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const rows = React.useMemo(() => {
    const active = amort.filter((r) => r.payment > 0.005 || r.balanceEnd > 0.005);
    return active.length > 0 ? active : amort;
  }, [amort]);

  const exportAmortCsv = () => {
    const { header, rows: csvRows } = csvFromCols(AMORT_COLS(t), rows);
    downloadCsv('amortization.csv', header, csvRows);
  };

  const exportAllCsv = () => {
    const { header, rows: csvRows } = csvFromCols(
      RAW_COLS(t),
      nominal.years.map((_, i) => ({ nominal, i })),
    );
    downloadCsv('buy-vs-rent-yearly.csv', header, csvRows);
  };

  const x = rows.map((r) => r.year);

  return (
    <section className="card">
      <div className="card-head">
        <h2>{t.amortTitle}</h2>
        <div className="csv-actions">
          <button onClick={exportAmortCsv}>{t.csvAmortBtn}</button>
          <button onClick={exportAllCsv}>{t.csvAllBtn}</button>
        </div>
      </div>
      <p className="muted">
        {t.amortDesc}
      </p>
      <Plot
        ariaLabel={t.amortLabel}
        ariaDescription={t.amortAriaDesc}
        data={[
          {
            x,
            y: rows.map((r) => r.interest),
            name: t.interest,
            type: 'bar',
            marker: { color: AMORT_COLORS.interest },
          },
          {
            x,
            y: rows.map((r) => r.principal), // yearlyAmortization already excludes sondertilgung
            name: t.amortizationAnnuity,
            type: 'bar',
            marker: { color: AMORT_COLORS.principal },
          },
          {
            x,
            y: rows.map((r) => r.sondertilgung),
            name: 'Sondertilgung',
            type: 'bar',
            marker: { color: AMORT_COLORS.sonder },
          },
        ]}
        layout={chartLayout({
          xTitle: yearAxisTitle(lang),
          yTitle: t.amortYTitle,
          yTickSuffix: ' €',
          yTickFormat: ',.0f',
          margin: { l: 60 },
          bargap: 0.2,
          extra: { barmode: 'stack' },
        })}
      />
      <details className="amort-details">
        <summary>{t.amortSummary(rows.length)}</summary>
        <DataTable cols={AMORT_COLS(t)} rows={rows} rowKey={(r) => r.year} />
      </details>
    </section>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: 'good' | 'bad';
}): JSX.Element {
  return (
    <div className={`stat ${highlight ?? ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

/** "What drives this scenario": exact factor numbers from the simulation,
 *  rendered as short verdict-style messages (i18n'd here, numbers from engine). */
function DriversCard({ drivers, nominal }: { drivers: ScenarioDrivers; nominal: ScenarioResult }): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const H = nominal.horizon;
  const diff = nominal.terminalDiff;
  const friction = drivers.transactionCosts + drivers.sellingCosts + drivers.saleTax;
  const saleTaxNote = drivers.saleTax > 0 ? ` + sale tax ${fmtEur(drivers.saleTax)}` : '';

  return (
    <section className="card drivers-card">
      <h2>{t.driversTitle}</h2>
      <ul className="drivers-list">
        <li>
          {diff >= 0
            ? t.driversVerdictBuy(fmtSignedEur(diff), H)
            : t.driversVerdictRent(fmtSignedEur(-diff), H)}
          {nominal.breakEvenYear !== null
            ? t.driversBreakEven(nominal.breakEvenYear)
            : t.driversNoBreakEven}
        </li>
        <li>{t.driversWealthStart(fmtEur(drivers.wealthStart), fmtEur(drivers.transactionCosts))}</li>
        <li>
          {t.driversAppreciation(
            fmtSignedEur(drivers.appreciationGain),
            fmtPct(drivers.propertyAppreciationPct / 100),
          )}
        </li>
        <li>
          {t.driversFriction(
            fmtEur(friction),
            fmtEur(drivers.sellingCosts + drivers.saleTax),
            fmtEur(drivers.transactionCosts),
          )}
        </li>
        <li>
          {t.driversRateVsReturn(
            fmtPct(drivers.fixedRatePct / 100),
            fmtPct(drivers.expectedReturnStocksPct / 100),
          )}
        </li>
        <li>
          {t.driversRunningCosts(fmtEur(drivers.ownerRecurringTotal), fmtEur(drivers.rentPaidTotal))}
        </li>
        <li>
          {t.driversFreedCash(fmtSignedEur(drivers.freedCashNet))}
          {' '}
          {t.driversPortfolioGrowth(fmtEur(drivers.rentPortfolioStart), fmtEur(drivers.rentPortfolioEnd))}
        </li>
        {(drivers.sellingCosts > 0 || drivers.saleTax > 0) && (
          <li className="muted">
            {t.driversSaleNote(fmtEur(drivers.sellingCosts), saleTaxNote)}
          </li>
        )}
      </ul>
    </section>
  );
}

/** On-screen yearly table behind the net-worth chart — the debugging view. */
function RawDataTable({ nominal }: { nominal: ScenarioResult }): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  return (
    <details className="amort-details raw-details">
      <summary>{t.rawSummary(nominal.years.length)}</summary>
      <DataTable
        cols={RAW_COLS(t)}
        rows={nominal.years.map((_, i) => ({ nominal, i }))}
        rowKey={({ nominal, i }) => nominal.years[i]}
      />
    </details>
  );
}

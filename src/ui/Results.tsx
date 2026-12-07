import React from 'react';
import { ScenarioResult } from '../engine/simulate';
import { McResult } from '../engine/monte-carlo';
import { SensitivityResult } from '../engine/sensitivity';
import { fmtEur, fmtSignedEur, fmtPct } from '../format';
import { useLang } from '../i18n';
import { STR } from './results-strings';
import { Stat } from './charts/shared';
import { ChartCard, ChartSpec } from './charts/ChartCard';
import { NetWorthChart } from './charts/NetWorthChart';
import { cumCostChartSpec } from './charts/CumCostChart';
import { sensitivityChartSpec } from './charts/SensitivityChart';
import { MonteCarloResults } from './charts/MonteCarloResults';
import { AmortizationSection } from './charts/AmortizationSection';
import { DriversCard } from './charts/DriversCard';
import { RawDataTable } from './charts/RawDataTable';

interface Props {
  nominal: ScenarioResult | null;
  mc: McResult | null;
  sens: SensitivityResult | null;
  inflationPct: number;
}

/** Results column: a composition shell. The cards and charts live in
 *  src/ui/charts/ (roadmap v4 2b/2c); hooks stay above the early return
 *  (the guarded invariant — see .agents/instructions/ui.md). */
export function Results({ nominal, mc, sens, inflationPct }: Props): JSX.Element | null {
  const lang = useLang();
  const t = STR[lang];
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

  const yearOf = (y: number | null) =>
    y !== null ? t.year(y) : t.notInHorizon;

  // the plain chart cards, data-driven (roadmap v4 2c): each spec is built by
  // its own module under charts/ and rendered by the generic ChartCard
  const plainCharts: ChartSpec[] = [
    cumCostChartSpec(nominal, lang),
    ...(sens && sens.rows.length > 0 ? [sensitivityChartSpec(sens, lang)] : []),
  ];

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
          {nominal.totalCommitment > 0.005 && (
            <Stat label={t.totalCommitment} value={fmtEur(nominal.totalCommitment)} />
          )}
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
        <NetWorthChart nominal={nominal} deflate={deflate} realTerms={realTerms} />
        <RawDataTable nominal={nominal} />
      </section>

      {nominal.loanAmount > 0 && <AmortizationSection amort={nominal.amortization} nominal={nominal} />}

      <DriversCard drivers={nominal.drivers} nominal={nominal} />

      {plainCharts.map((spec) => (
        <ChartCard key={spec.title} {...spec} />
      ))}

      {mc && <MonteCarloResults mc={mc} deflate={deflate} realTerms={realTerms} inflationPct={inflationPct} />}
    </div>
  );
}

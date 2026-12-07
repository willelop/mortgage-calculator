import React from 'react';
import { ScenarioResult } from '../engine/simulate';
import { McResult } from '../engine/monte-carlo';
import { SensitivityResult } from '../engine/sensitivity';
import { fmtEur, fmtSignedEur, fmtPct } from '../format';
import { PARAM_MAP, labelOf } from '../engine/params';
import { useLang } from '../i18n';
import { STR } from './results-strings';
import { Plot } from './Plot';
import { chartLayout, yearAxisTitle } from './chart-layout';
import { COLORS, Stat } from './charts/shared';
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
 *  src/ui/charts/ (roadmap v4 2b); hooks stay above the early return
 *  (the guarded invariant — see .agents/instructions/ui.md). */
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

import React from 'react';
import { ScenarioResult } from '../../engine/simulate';
import { AmortYear } from '../../engine/mortgage';
import { fmtEur, fmtPct } from '../../format';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { Plot } from '../Plot';
import { chartLayout, yearAxisTitle } from '../chart-layout';
import { downloadCsv } from '../csv';
import { AMORT_COLORS, AMORT_COLS, RAW_COLS, DataTable, csvFromCols, Stat } from './shared';

/** Yearly amortization: % of each year's payment going to interest vs principal,
 *  plus the full yearly table (payments, interest, regular amortization,
 *  Sondertilgung, commitment, remaining balance). Rows run to the full loan
 *  term (when it outlasts the horizon, the payoff to zero is included);
 *  a dotted marker marks the end of the fixed-rate period. Also hosts the raw
 *  buy-vs-rent CSV export (roadmap v4 2b). */
export function AmortizationSection({ amort, nominal }: { amort: AmortYear[]; nominal: ScenarioResult }): JSX.Element {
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
  // dotted marker at the end of the fixed-rate period (roadmap v5.1): only
  // when a follow-up phase actually exists inside the shown rows
  const showFixationMarker =
    nominal.followupPayment !== null && rows.length > 0 && nominal.fixationYear < rows[rows.length - 1].year;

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
      {nominal.followupPayment !== null && (
        <div className="keynumbers">
          <Stat label={t.followupPayment(nominal.fixationYear)} value={`${fmtEur(nominal.followupPayment)}${t.perMonth}`} />
          {nominal.followupTilgungPct !== null && (
            <Stat label={t.followupTilgung} value={fmtPct(nominal.followupTilgungPct / 100)} />
          )}
        </div>
      )}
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
          extra: {
            barmode: 'stack',
            ...(showFixationMarker
              ? {
                  shapes: [
                    {
                      type: 'line',
                      x0: nominal.fixationYear,
                      x1: nominal.fixationYear,
                      yref: 'paper',
                      y0: 0,
                      y1: 1,
                      line: { color: '#8a8f98', width: 1.5, dash: 'dot' },
                    },
                  ],
                }
              : {}),
          },
        })}
      />
      <details className="amort-details">
        <summary>{t.amortSummary(rows.length)}</summary>
        <DataTable cols={AMORT_COLS(t)} rows={rows} rowKey={(r) => r.year} />
      </details>
    </section>
  );
}

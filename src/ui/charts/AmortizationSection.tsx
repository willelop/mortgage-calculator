import React from 'react';
import { ScenarioResult } from '../../engine/simulate';
import { AmortYear } from '../../engine/mortgage';
import { fmtEur } from '../../format';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { Plot } from '../Plot';
import { chartLayout, yearAxisTitle } from '../chart-layout';
import { downloadCsv } from '../csv';
import { AMORT_COLORS, AMORT_COLS, RAW_COLS, DataTable, csvFromCols } from './shared';

/** Yearly amortization: % of each year's payment going to interest vs principal,
 *  plus the full yearly table (payments, interest, regular amortization,
 *  Sondertilgung, remaining balance). Rows stop when the loan is repaid.
 *  Also hosts the raw buy-vs-rent CSV export (roadmap v4 2b). */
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

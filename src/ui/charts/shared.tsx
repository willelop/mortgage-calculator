import React from 'react';
import { ScenarioResult } from '../../engine/simulate';
import { AmortYear } from '../../engine/mortgage';
import { fmtEur, fmtSignedEur } from '../../format';
import { STR } from '../results-strings';

/** Palette + table plumbing shared by the chart components (roadmap v4 2b). */

export const COLORS = {
  buy: '#1a7f4b',
  rent: '#c05621',
};

export const AMORT_COLORS = {
  interest: '#c05621',
  principal: '#1a7f4b',
  sonder: '#4a6fa5',
};

export type Str = (typeof STR)[keyof typeof STR];

/** One column of a data table: the single source for the on-screen header,
 *  the cells and the CSV export (header + values) of that column. */
export interface TableCol<T> {
  label: string;
  title?: string;
  /** Append " EUR" to the header on screen and in the CSV export. */
  csvEur?: boolean;
  className?: (v: T) => string | undefined;
  text: (v: T) => React.ReactNode;
  csv: (v: T) => string;
}

export function csvFromCols<T>(cols: TableCol<T>[], rows: T[]): { header: string[]; rows: string[][] } {
  return {
    header: cols.map((c) => (c.csvEur ? `${c.label} EUR` : c.label)),
    rows: rows.map((r) => cols.map((c) => c.csv(r))),
  };
}

/** Generic table rendering driven entirely by a TableCol spec. */
export function DataTable<T>({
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
export const AMORT_COLS = (t: Str): TableCol<AmortYear>[] => [
  { label: t.colYear, text: (r) => r.year, csv: (r) => String(r.year) },
  {
    label: t.colMonthlyRate,
    title: t.colMonthlyRateTitle,
    text: (r) => (r.payment > 0.005 ? `${fmtEur(r.payment / 12)}${t.perMonth}` : '—'),
    csv: (r) => (r.payment / 12).toFixed(2),
  },
  { label: t.colPayment, csvEur: true, text: (r) => fmtEur(r.payment), csv: (r) => r.payment.toFixed(2) },
  { label: t.colInterest, csvEur: true, className: () => 'amort-neg', text: (r) => fmtEur(r.interest), csv: (r) => r.interest.toFixed(2) },
  {
    label: t.colCommitment,
    title: t.colCommitmentTitle,
    csvEur: true,
    className: (r) => (r.commitment > 0.005 ? 'amort-neg' : undefined),
    text: (r) => (r.commitment > 0.005 ? fmtEur(r.commitment) : '—'),
    csv: (r) => r.commitment.toFixed(2),
  },
  { label: t.colAmortization, csvEur: true, className: () => 'amort-pos', text: (r) => fmtEur(r.principal), csv: (r) => r.principal.toFixed(2) },
  { label: 'Sondertilgung', csvEur: true, className: () => 'amort-sonder', text: (r) => fmtEur(r.sondertilgung), csv: (r) => r.sondertilgung.toFixed(2) },
  { label: t.colBalance, csvEur: true, text: (r) => fmtEur(r.balanceEnd), csv: (r) => r.balanceEnd.toFixed(2) },
];

/** Yearly buy-vs-rent table: defined once, used for the on-screen table and its CSV. */
export const RAW_COLS = (t: Str): TableCol<{ nominal: ScenarioResult; i: number }>[] => [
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

export function Stat({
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

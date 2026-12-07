import { ScenarioResult } from '../../engine/simulate';
import { fmtSignedEur } from '../../format';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { Plot } from '../Plot';
import { chartLayout, yearAxisTitle } from '../chart-layout';
import { COLORS } from './shared';

/** The buy-vs-rent net-worth lines (roadmap v4 2c). */
export function NetWorthChart({
  nominal,
  deflate,
  realTerms,
}: {
  nominal: ScenarioResult;
  deflate: (v: number, i: number) => number;
  realTerms: boolean;
}): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const H = nominal.horizon;
  return (
    <Plot
      ariaLabel={t.chartNetWorthLabel}
      ariaDescription={t.chartNetWorthDesc(H, fmtSignedEur(nominal.terminalDiff))}
      data={[
        {
          x: nominal.years,
          y: nominal.nwBuy.map(deflate),
          name: t.buy,
          mode: 'lines',
          line: { color: COLORS.buy, width: 3 },
        },
        {
          x: nominal.years,
          y: nominal.nwRent.map(deflate),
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
  );
}

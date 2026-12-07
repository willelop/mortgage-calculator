import type { Lang } from '../../i18n';
import { ScenarioResult } from '../../engine/simulate';
import { STR } from '../results-strings';
import { chartLayout, yearAxisTitle } from '../chart-layout';
import { COLORS } from './shared';
import { ChartSpec } from './ChartCard';

/** Spec for the cumulative-cost-of-staying card (roadmap v4 2c).
 *  Pure function — the caller supplies the language. */
export function cumCostChartSpec(nominal: ScenarioResult, lang: Lang): ChartSpec {
  const t = STR[lang];
  return {
    title: t.cumCostTitle,
    ariaLabel: t.cumCostLabel,
    ariaDescription: t.cumCostDesc,
    data: [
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
    ],
    layout: chartLayout({
      xTitle: yearAxisTitle(lang),
      yTitle: t.cumCostYTitle,
      yTickFormat: ',.0f',
    }),
  };
}

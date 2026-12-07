import { McResult } from '../../engine/monte-carlo';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { Plot } from '../Plot';
import { chartLayout, yearAxisTitle } from '../chart-layout';
import { COLORS } from './shared';

/** The net-worth fan chart: 10–90 / 25–75 percentile bands + medians (roadmap v4 2b). */
export function FanChart({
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

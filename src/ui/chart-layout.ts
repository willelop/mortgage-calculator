
import type { Lang } from '../i18n';

/** Shared Plotly layout factory (roadmap 1b): one place for the hairline chart
 *  defaults so the six Results charts cannot drift apart. Plot.tsx still merges
 *  its theme colors / compact-mode overrides on top of whatever this returns. */

export interface Margin {
  l?: number;
  r?: number;
  t?: number;
  b?: number;
}

export interface ChartLayoutOpts {
  /** axis titles, already localized by the caller */
  xTitle?: string;
  yTitle?: string;
  /** Plotly tick formats, e.g. ',.0f' */
  xTickFormat?: string;
  yTickFormat?: string;
  yTickSuffix?: string;
  /** override single margins (default: { l: 70, r: 20, t: 10, b: 50 }) */
  margin?: Margin;
  bargap?: number;
  /** horizontal hover (default true; off for the horizontal sensitivity bars) */
  hoverX?: boolean;
  /** any other layout keys, merged last (barmode, opacity, …) */
  extra?: Record<string, unknown>;
}

const BASE_MARGIN: Required<Margin> = { l: 70, r: 20, t: 10, b: 50 };

export function chartLayout(opts: ChartLayoutOpts = {}): Record<string, unknown> {
  const { hoverX = true } = opts;
  return {
    margin: { ...BASE_MARGIN, ...opts.margin },
    xaxis: {
      ...(opts.xTitle !== undefined ? { title: opts.xTitle } : {}),
      ...(opts.xTickFormat ? { tickformat: opts.xTickFormat } : {}),
    },
    yaxis: {
      ...(opts.yTitle !== undefined ? { title: opts.yTitle } : {}),
      ...(opts.yTickFormat ? { tickformat: opts.yTickFormat } : {}),
      ...(opts.yTickSuffix ? { ticksuffix: opts.yTickSuffix } : {}),
    },
    legend: { orientation: 'h' },
    ...(hoverX ? { hovermode: 'x' } : {}),
    ...(opts.bargap !== undefined ? { bargap: opts.bargap } : {}),
    ...opts.extra,
  };
}

/** localized axis title helpers (the year axis appears on 4 charts) */
export const yearAxisTitle = (lang: Lang): string =>
  (lang === 'de' ? 'Jahr' : lang === 'es' ? 'Año' : lang === 'it' ? 'Anno' : 'Year');

import type { ReactNode } from 'react';
import type { Lang } from '../../i18n';
import { SensitivityResult } from '../../engine/sensitivity';
import { PARAM_MAP, labelOf } from '../../engine/params';
import { fmtSignedEur } from '../../format';
import { STR } from '../results-strings';
import { chartLayout } from '../chart-layout';
import { ChartSpec } from './ChartCard';

/** Sensitivity rows carry the English label from the engine; localize via the param key. */
function sensRowLabel(r: { key: string; label: string }, de: boolean): string {
  const def = PARAM_MAP[r.key];
  if (!def) return r.label;
  return labelOf(def, de ? 'de' : 'en');
}

/** Spec for the one-at-a-time sensitivity card (roadmap v4 2c).
 *  Pure function — the caller supplies the language. */
export function sensitivityChartSpec(sens: SensitivityResult, lang: Lang): ChartSpec {
  const t = STR[lang];
  const de = lang === 'de';
  return {
    title: t.sensTitle,
    note: (
      <p className="muted">
        {t.sensDesc}
        {fmtSignedEur(sens.baseDiff)}.
      </p>
    ) as ReactNode,
    ariaLabel: t.sensLabel,
    ariaDescription: t.sensAriaDesc,
    height: Math.max(240, Math.min(sens.rows.length, 14) * 34),
    data: [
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
    ],
    layout: chartLayout({
      xTitle: t.sensXTitle,
      xTickFormat: ',.0f',
      margin: { l: 260 },
      hoverX: false,
      extra: { barmode: 'overlay', opacity: 0.85, yaxis: { automargin: true } },
    }),
  };
}

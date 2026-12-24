import type { ReactNode } from 'react';
import type { Lang } from '../../i18n';
import { SensitivityResult, SensitivityRow } from '../../engine/sensitivity';
import { PARAM_MAP, labelOf } from '../../engine/params';
import { fmtSignedEur } from '../../format';
import { STR } from '../results-strings';
import { chartLayout } from '../chart-layout';
import { ChartSpec } from './ChartCard';

const LOW_COLOR = '#c05621';
const HIGH_COLOR = '#1a7f4b';
/** muted color for feature-switch rows (roadmap v5 2b) */
const SWITCH_COLOR = '#8a8f98';

/** Sensitivity rows carry the English label from the engine; localize via the
 *  param key. Switch rows (feature on → off flips) get a localized suffix. */
function sensRowLabel(r: SensitivityRow, lang: Lang): string {
  const def = PARAM_MAP[r.key];
  const base = def ? labelOf(def, lang) : r.label;
  const suffix =
    lang === 'de' ? '(an → aus)' : lang === 'es' || lang === 'it' ? '(sí → no)' : '(on → off)';
  return r.kind === 'switch' ? `${base} ${suffix}` : base;
}

/** Spec for the one-at-a-time sensitivity card (roadmap v4 2c).
 *  Pure function — the caller supplies the language. */
export function sensitivityChartSpec(sens: SensitivityResult, lang: Lang): ChartSpec {
  const t = STR[lang];
  const muted = (kind: SensitivityRow['kind'], normal: string): string =>
    kind === 'switch' ? SWITCH_COLOR : normal;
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
        y: sens.rows.map((r) => sensRowLabel(r, lang)),
        x: sens.rows.map((r) => r.diffAtLow),
        name: t.lowEnd,
        marker: { color: sens.rows.map((r) => muted(r.kind, LOW_COLOR)) },
      },
      {
        type: 'bar',
        orientation: 'h',
        y: sens.rows.map((r) => sensRowLabel(r, lang)),
        x: sens.rows.map((r) => r.diffAtHigh),
        name: t.highEnd,
        marker: { color: sens.rows.map((r) => muted(r.kind, HIGH_COLOR)) },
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

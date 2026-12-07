import { McResult } from '../../engine/monte-carlo';
import { fmtEur, fmtPct, fmtSignedEur } from '../../format';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { Plot } from '../Plot';
import { chartLayout } from '../chart-layout';
import { Stat } from './shared';
import { FanChart } from './FanChart';

/** The Monte-Carlo cards: key numbers, fan chart and terminal-diff histogram (roadmap v4 2b). */
export function MonteCarloResults({
  mc,
  deflate,
  realTerms,
  inflationPct,
}: {
  mc: McResult;
  deflate: (v: number, i: number) => number;
  realTerms: boolean;
  inflationPct: number;
}): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const years = mc.years;
  const H = years.length - 1;
  const termsNote = realTerms ? t.realNote(fmtPct(inflationPct / 100)) : t.nominalNote;
  return (
    <>
      <section className="card">
        <h2>{t.mcTitle(mc.runs.toLocaleString('de-DE'))} ({termsNote})</h2>
        <div className="keynumbers">
          <Stat label={t.mcBuyRicher} value={fmtPct(mc.probBuyBeats)} highlight={mc.probBuyBeats >= 0.5 ? 'good' : 'bad'} />
          <Stat label={t.mcOvertakes} value={fmtPct(mc.probBreakeven)} />
          <Stat label={t.mcMedianBreakEven} value={mc.medianBreakEven !== null ? t.year(mc.medianBreakEven) : '—'} />
          <Stat label={t.mcMedianDelta} value={fmtSignedEur(deflate(mc.diffBands.p50[years.length - 1], H))} />
          <Stat label={t.mcPctlDelta} value={`${fmtEur(deflate(mc.diffBands.p10[years.length - 1], H))} … ${fmtEur(deflate(mc.diffBands.p90[years.length - 1], H))}`} />
        </div>
        <FanChart mc={mc} deflate={deflate} realTerms={realTerms} />
      </section>

      <section className="card">
        <h2>{t.mcHistTitle}</h2>
        <Plot
          ariaLabel={t.mcHistLabel}
          ariaDescription={t.mcHistDesc}
          data={[
            {
              x: mc.terminalDiff.map((v) => deflate(v, H)),
              type: 'histogram',
              nbinsx: 60,
              marker: { color: '#4a6fa5' },
            },
          ]}
          layout={chartLayout({
            xTitle: t.mcHistXTitle,
            xTickFormat: ',.0f',
            yTitle: t.runs,
            bargap: 0.05,
          })}
        />
      </section>

    </>
  );
}

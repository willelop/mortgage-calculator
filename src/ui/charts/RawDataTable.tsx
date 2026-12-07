import { ScenarioResult } from '../../engine/simulate';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';
import { DataTable, RAW_COLS } from './shared';

/** On-screen yearly table behind the net-worth chart — the debugging view (roadmap v4 2b). */
export function RawDataTable({ nominal }: { nominal: ScenarioResult }): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  return (
    <details className="amort-details raw-details">
      <summary>{t.rawSummary(nominal.years.length)}</summary>
      <DataTable
        cols={RAW_COLS(t)}
        rows={nominal.years.map((_, i) => ({ nominal, i }))}
        rowKey={({ nominal, i }) => nominal.years[i]}
      />
    </details>
  );
}

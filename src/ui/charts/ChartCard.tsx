import type { ReactNode } from 'react';
import { Plot } from '../Plot';

/** A typed chart spec: one entry of the data-driven chart list (roadmap v4 2c). */
export interface ChartSpec {
  title: string;
  /** optional muted paragraph between the heading and the plot */
  note?: ReactNode;
  ariaLabel: string;
  ariaDescription?: string;
  height?: number;
  data: unknown[];
  layout: Record<string, unknown>;
}

/** Generic card that renders one ChartSpec with a Plot. */
export function ChartCard(spec: ChartSpec): JSX.Element {
  return (
    <section className="card">
      <h2>{spec.title}</h2>
      {spec.note}
      <Plot
        ariaLabel={spec.ariaLabel}
        ariaDescription={spec.ariaDescription}
        height={spec.height}
        data={spec.data}
        layout={spec.layout}
      />
    </section>
  );
}

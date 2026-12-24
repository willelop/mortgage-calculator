import React from 'react';
import { iconOf, ParamDef, labelOf, helpOf } from '../engine/params';
import type { Lang } from '../i18n';
import { HelpTip } from './HelpTip';

/** Icon + localized label + help tooltip — the left half of every param row.
 *  Renders a fragment so each caller keeps its own contractual wrapper
 *  (.param-label div in the form, .opt-item label in the Options menu). */
export function ParamLabelBits({
  def,
  lang,
  leading,
}: {
  def: ParamDef;
  lang: Lang;
  /** optional control rendered before the icon (e.g. the MC enroll checkbox) */
  leading?: React.ReactNode;
}): JSX.Element {
  const help = helpOf(def, lang);
  return (
    <>
      {leading}
      <span className="icon" aria-hidden>{iconOf(def.key)}</span>
      <span className="text">{labelOf(def, lang)}</span>
      {help && <HelpTip text={help} />}
    </>
  );
}

/** The .param-box shell (contractual class — never add overflow:hidden, the
 *  help tooltips extend outside). `below` renders the optional sub-block
 *  (e.g. the .param-mc distribution editor) inside the box. */
export function ParamRow({
  className,
  children,
  below,
}: {
  className: string;
  children: React.ReactNode;
  below?: React.ReactNode;
}): JSX.Element {
  return (
    <div className={className}>
      <div className="param-main">{children}</div>
      {below}
    </div>
  );
}

/** Localized unit suffix for a param kind (form rows only). */
export function unitOf(kind: string, lang: Lang): string {
  switch (kind) {
    case 'eur':
      return '€';
    case 'mrate':
      return lang === 'de' ? '€/Mon.' : lang === 'es' ? '€/mes' : lang === 'it' ? '€/mese' : '€/mo';
    case 'pct':
      return '% p. a.';
    case 'count':
      return lang === 'de' ? 'J.' : lang === 'es' ? 'años' : lang === 'it' ? 'anni' : 'yrs';
    case 'ratio':
      return 'ρ';
    default:
      return '';
  }
}

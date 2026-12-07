import React from 'react';
import { fmtEur } from '../format';

export interface SonderWarning { extra: number; cap: number; capPct: number }
export interface PaymentWarning { interestOnly: number; mp: number }
export interface RenterDepletedWarning { year: number }

interface Props {
  lang: 'de' | 'en';
  freedCashOn: boolean;
  sonderWarning: SonderWarning | null;
  paymentWarning: PaymentWarning | null;
  renterDepleted: RenterDepletedWarning | null;
}

const STR = {
  de: {
    freedTitle: 'Gesparte Differenz mietend anlegen',
    freedOff: 'ist ausgeschaltet.',
    freedBody: 'Der Mietzweig legt die gesparte Differenz gegenüber dem Kaufen nicht mehr an — die Ergebnisse fallen stark kaufsfreundlich verzerrt aus.',
    sonderTitle: 'Sondertilgung über der üblichen Konditionsobergrenze.',
    youSet: 'Du setzt',
    perYear: 'Jahr',
    sonderCap: (capPct: number) => `aber deine Sondertilgungs-Klausel erlaubt höchstens ${capPct} % des ursprünglichen Darlehens ≈`,
    sonderTail: 'Werte über der Grenze werden Banken kaum genehmigen.',
    paymentTitle: 'Die Monatsrate deckt die anfänglichen Zinsen nicht.',
    interestAlone: 'Bei deinem aktuellen Darlehen betragen die Zinsen allein ≈',
    perMonth: '/Monat',
    butYouSet: 'aber du setzt',
    paymentTail: '/Monat — das Darlehen würde nie getilgt (und die Bank würde es nicht vergeben). Erhöhe Rate oder Eigenkapital.',
    depletedTitle: (y: number) => `Ab Jahr ${y} sind die Ersparnisse des Mieters aufgebraucht.`,
    depletedTail: 'Das Modell nimmt dann anderes Einkommen an, das die Mietdifferenz zahlt — bewerte die Miet-Zahlen danach mit Vorsicht.',
  },
  en: {
    freedTitle: 'Invest freed cash flow while renting',
    freedOff: 'is switched off.',
    freedBody: 'The renting branch no longer invests the money it saves compared to owning — results will be strongly biased towards buying.',
    sonderTitle: 'Sondertilgung above the usual contract cap.',
    youSet: 'You set',
    perYear: 'year',
    sonderCap: (capPct: number) => `but your Sondertilgung clause allows at most ${capPct} % of the original loan ≈`,
    sonderTail: 'Runs above the cap are unlikely to be granted.',
    paymentTitle: "The monthly payment does not cover the initial interest.",
    interestAlone: 'At your current loan the interest alone is ≈',
    perMonth: '/month',
    butYouSet: 'but you set',
    paymentTail: "/month — the loan would never amortize (and the bank wouldn't grant it). Raise the payment or the equity.",
    depletedTitle: (y: number) => `From year ${y} the renter's invested savings are used up.`,
    depletedTail: 'The model then assumes other income covers the rent difference — treat the rent numbers beyond that point with care.',
  },
} as const;

/** The model-guardrail warnings between header and runs bar (roadmap 5a). */
export function Warnings({ lang, freedCashOn, sonderWarning, paymentWarning, renterDepleted }: Props): JSX.Element {
  const t = STR[lang];
  return (
    <>
      {!freedCashOn && (
        <div className="warning">
          ⚠️ <strong>“{t.freedTitle}” {t.freedOff}</strong>{' '}
          {t.freedBody}
        </div>
      )}

      {sonderWarning && (
        <div className="warning">
          ⚠️ <strong>{t.sonderTitle}</strong>{' '}
          {t.youSet} {fmtEur(sonderWarning.extra)}/{t.perYear}, {t.sonderCap(sonderWarning.capPct)} {fmtEur(sonderWarning.cap)}/{t.perYear}.{' '}
          {t.sonderTail}
        </div>
      )}

      {paymentWarning && (
        <div className="warning">
          ⚠️ <strong>{t.paymentTitle}</strong>{' '}
          {t.interestAlone} {fmtEur(paymentWarning.interestOnly)}{t.perMonth}, {t.butYouSet} {fmtEur(paymentWarning.mp)}{t.paymentTail}
        </div>
      )}

      {renterDepleted && (
        <div className="warning">
          ⚠️ <strong>{t.depletedTitle(renterDepleted.year)}</strong>{' '}
          {t.depletedTail}
        </div>
      )}
    </>
  );
}

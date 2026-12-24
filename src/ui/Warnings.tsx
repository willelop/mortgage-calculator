import React from 'react';
import { fmtEur } from '../format';

export interface SonderWarning { extra: number; cap: number; capPct: number }
export interface PaymentWarning { interestOnly: number; mp: number }
export interface RenterDepletedWarning { year: number }

interface Props {
  lang: 'de' | 'en' | 'es' | 'it';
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
  es: {
    freedTitle: 'Invertir el ahorro mientras se alquila',
    freedOff: 'está desactivado.',
    freedBody: 'La rama de alquiler ya no invierte el dinero que ahorra frente a comprar — los resultados quedan fuertemente sesgados a favor de comprar.',
    sonderTitle: 'Amortización anticipada por encima del límite contractual habitual.',
    youSet: 'Has fijado',
    perYear: 'año',
    sonderCap: (capPct: number) => `pero tu cláusula de amortización anticipada permite como máximo ${capPct} % del préstamo original ≈`,
    sonderTail: 'Los importes por encima del límite rara vez serán aprobados por el banco.',
    paymentTitle: 'La cuota mensual no cubre los intereses iniciales.',
    interestAlone: 'Con tu hipoteca actual, solo los intereses son ≈',
    perMonth: '/mes',
    butYouSet: 'pero has fijado',
    paymentTail: '/mes — la hipoteca nunca se amortizaría (y el banco no la concedería). Sube la cuota o el capital propio.',
    depletedTitle: (y: number) => `A partir del año ${y} se agotan los ahorros invertidos del inquilino.`,
    depletedTail: 'El modelo asume entonces otros ingresos que cubren la diferencia de alquiler — valora las cifras del alquiler a partir de ese punto con cautela.',
  },
  it: {
    freedTitle: 'Investire il risparmio durante l’affitto',
    freedOff: 'è disattivato.',
    freedBody: 'Il ramo dell’affitto non investe più il denaro risparmiato rispetto all’acquisto — i risultati risulteranno fortemente distorti a favore dell’acquisto.',
    sonderTitle: 'Ammortamento anticipato sopra il limite contrattuale consueto.',
    youSet: 'Hai impostato',
    perYear: 'anno',
    sonderCap: (capPct: number) => `ma la tua clausola di ammortamento anticipato permette al massimo ${capPct} % del mutuo originario ≈`,
    sonderTail: 'Importi sopra il limite difficilmente verranno concessi dalla banca.',
    paymentTitle: 'La rata mensile non copre gli interessi iniziali.',
    interestAlone: 'Con il tuo mutuo attuale, i soli interessi sono ≈',
    perMonth: '/mese',
    butYouSet: 'ma hai impostato',
    paymentTail: '/mese — il mutuo non si ammortizzerebbe mai (e la banca non lo concederebbe). Aumenta la rata o il capitale proprio.',
    depletedTitle: (y: number) => `A partire dall’anno ${y} i risparmi investiti dell’inquilino si esauriscono.`,
    depletedTail: 'Il modello assume poi altri redditi che coprono la differenza d’affitto — valuta con cautela le cifre dell’affitto oltre quel punto.',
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

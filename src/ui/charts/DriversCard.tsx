import { ScenarioResult, ScenarioDrivers } from '../../engine/simulate';
import { fmtEur, fmtSignedEur, fmtPct } from '../../format';
import { useLang } from '../../i18n';
import { STR } from '../results-strings';

/** "What drives this scenario": exact factor numbers from the simulation,
 *  rendered as short verdict-style messages (i18n'd here, numbers from engine)
 *  (roadmap v4 2b). */
export function DriversCard({ drivers, nominal }: { drivers: ScenarioDrivers; nominal: ScenarioResult }): JSX.Element {
  const lang = useLang();
  const t = STR[lang];
  const H = nominal.horizon;
  const diff = nominal.terminalDiff;
  const friction = drivers.transactionCosts + drivers.sellingCosts + drivers.saleTax;
  const saleTaxNote = drivers.saleTax > 0 ? ` + sale tax ${fmtEur(drivers.saleTax)}` : '';

  return (
    <section className="card drivers-card">
      <h2>{t.driversTitle}</h2>
      <ul className="drivers-list">
        <li>
          {diff >= 0
            ? t.driversVerdictBuy(fmtSignedEur(diff), H)
            : t.driversVerdictRent(fmtSignedEur(-diff), H)}
          {nominal.breakEvenYear !== null
            ? t.driversBreakEven(nominal.breakEvenYear)
            : t.driversNoBreakEven}
        </li>
        <li>{t.driversWealthStart(fmtEur(drivers.wealthStart), fmtEur(drivers.transactionCosts))}</li>
        <li>
          {t.driversAppreciation(
            fmtSignedEur(drivers.appreciationGain),
            fmtPct(drivers.propertyAppreciationPct / 100),
          )}
        </li>
        <li>
          {t.driversFriction(
            fmtEur(friction),
            fmtEur(drivers.sellingCosts + drivers.saleTax),
            fmtEur(drivers.transactionCosts),
          )}
        </li>
        <li>
          {t.driversRateVsReturn(
            fmtPct(drivers.fixedRatePct / 100),
            fmtPct(drivers.expectedReturnStocksPct / 100),
          )}
        </li>
        <li>
          {t.driversRunningCosts(fmtEur(drivers.ownerRecurringTotal), fmtEur(drivers.rentPaidTotal))}
        </li>
        <li>
          {t.driversFreedCash(fmtSignedEur(drivers.freedCashNet))}
          {' '}
          {t.driversPortfolioGrowth(fmtEur(drivers.rentPortfolioStart), fmtEur(drivers.rentPortfolioEnd))}
        </li>
        {(drivers.sellingCosts > 0 || drivers.saleTax > 0) && (
          <li className="muted">
            {t.driversSaleNote(fmtEur(drivers.sellingCosts), saleTaxNote)}
          </li>
        )}
      </ul>
    </section>
  );
}

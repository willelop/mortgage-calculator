/**
 * Spanish (Spain) localization tables for the parameter registry.
 *
 * Mirrors `params-de.ts`: the parameter definitions and their English strings
 * live in `params.ts`; the language switch itself lives in `src/i18n.ts`.
 */

const GROUP_LABELS_ES: Record<string, string> = {
  global: 'Global',
  purchase: 'Gastos de compra (Alemania)',
  mortgage: 'Financiación / hipoteca',
  rent: 'Alquiler',
  invest: 'Capital y inversión alternativa',
  appreciation: 'Valor de la vivienda y venta',
  correlations: 'Correlaciones de Monte Carlo',
};

/** Spanish variants for parameter labels and help texts, keyed by param key. */
const ES_LABELS: Record<string, { label?: string; help?: string }> = {
  // global
  horizon_years: {
    label: 'Horizonte temporal',
    help: 'Número de años a simular.',
  },
  inflation: {
    label: 'Tasa de inflación',
    help: 'Se usa para indexar los costes recurrentes y (cuando está activado) el alquiler y los precios.',
  },
  vol_inflation: {
    label: 'Volatilidad — inflación (σ)',
    help: 'Desviación estándar anual de la inflación en la simulación de Monte Carlo.',
  },
  // purchase
  property_price: {
    label: 'Precio de compra',
    help: 'Precio de compra acordado de la vivienda (sin gastos de compraventa).',
  },
  grunderwerbsteuer_rate: {
    label: 'Impuesto de transmisión',
    help: 'Según el Bundesland (3,5 %–6,5 %). % del precio de compra, pago único.',
  },
  notary_rate: {
    label: 'Notaría y contratos',
    help: '% del precio de compra, pago único.',
  },
  grundbuch_rate: {
    label: 'Registro de la propiedad',
    help: '% del precio de compra, pago único.',
  },
  makler_rate: {
    label: 'Comisión de la agencia',
    help: '% del precio de compra, parte del comprador — desde finales de 2020 comprador y vendedor comparten la comisión al 50/50, por lo que 3,57 % es la mitad del 7,14 % habitual. Varía según el Bundesland.',
  },
  renovation_budget: {
    label: 'Presupuesto de reforma/modernización',
    help: 'Gasto único justo después de la compra (cocina, baño…).',
  },
  grundsteuer_annual: {
    label: 'Impuesto sobre bienes inmuebles (Grundsteuer)',
    help: 'EUR/año, ajustado a la inflación.',
  },
  building_insurance_annual: {
    label: 'Seguro del edificio',
    help: 'EUR/año, ajustado a la inflación.',
  },
  maintenance_rate: {
    label: 'Fondo de mantenimiento',
    help: '% del precio de compra al año, ajustado a la inflación.',
  },
  maintenance_lump_year: {
    label: 'Mantenimiento (pago único) — año',
    help: 'Año en que se produce el gasto único de mantenimiento indicado abajo (p. ej., tejado nuevo ~año 25, calefacción ~año 20). Solo visible cuando el pago único está activado.',
  },
  maintenance_lump_amount: {
    label: 'Mantenimiento (pago único)',
    help: 'Gasto único en el año elegido arriba (tejado, calefacción, fachada…). Se paga de la cartera del comprador; adicional a la provisión anual en %.',
  },
  hausgeld_annual: {
    label: 'Gastos de comunidad (Hausgeld)',
    help: 'EUR/año en una vivienda en propiedad horizontal; desactivado por defecto (se asume casa). Actívalo aquí e introduce el importe.',
  },
  hausgeld_indexation: {
    label: 'Evolución de los gastos de comunidad',
    help: 'Cómo evolucionan los gastos de comunidad a lo largo de los años: con la inflación (predeterminado — las administraciones suelen ajustarlos con regularidad), totalmente fijo o con una tasa anual propia.',
  },
  hausgeld_index_rate: {
    label: 'Tasa de subida de los gastos de comunidad',
    help: 'Subida anual de los gastos de comunidad en % (solo en el modo «Tasa propia»).',
  },
  // mortgage
  equity: {
    label: 'Capital propio',
    help: 'Todo el capital líquido disponible para la compra (cubre gastos + parte del precio). El sobrante no gastado queda invertido.',
  },
  fixed_rate: {
    label: 'Tipo de interés (fijo)',
    help: 'Tipo nominal anual durante el periodo de tipo fijo.',
  },
  disagio_pct: {
    label: 'Desagio (pago anticipado)',
    help: 'Comisión única al banco por conseguir un tipo más bajo, % del nominal de la hipoteca (0 = ninguna). El banco entrega solo (1 − desagio) del préstamo; la diferencia se financia también. El tipo efectivo (en los resultados) queda por encima del nominal. Regla práctica: 1 % de desagio ≈ 0,15–0,25 pp menos de tipo nominal — comprueba si compensa.',
  },
  energy_class: {
    label: 'Clase de eficiencia energética',
    help: 'Del certificado energético. Determina el recargo de mantenimiento de abajo (calefacción/fachada antiguas = más mantenimiento) y debería guiar el presupuesto de reforma.',
  },
  couple_mode: {
    label: 'Modo pareja (tributación conjunta)',
    help: 'Cambia explícitamente a dos personas con tributación conjunta: el mínimo de ahorro fiscal se duplica (ver abajo) y hay un segundo colchón de capital propio. El modelo sigue siendo un colchón común con un flujo de ingresos — simplificación deliberada.',
  },
  equity_second: {
    label: 'Segunda persona — capital propio',
    help: 'Capital líquido adicional de la segunda persona. Aumenta el capital propio; el sobrante no gastado queda invertido.',
  },
  // KEEP IN SYNC with ENERGY_SURCHARGE_PP in simulate.ts
  energy_upkeep: {
    label: 'Recargo de mantenimiento por clase energética',
    help: 'Aumenta el fondo de mantenimiento según la clase: A/B +0 pp, C +0,1, D +0,2, E +0,3, F +0,4, G +0,5, H +0,6 pp del precio de compra al año — las clases malas cuestan notablemente más.',
  },
  draw_months: {
    label: 'Fase de disposición (escalonada, meses)',
    help: 'Disposición escalonada en obra nueva (solo cuota de anulación): la mitad de la hipoteca en notaría y la otra mitad tras estos meses. 0 = todo de inmediato. Durante la fase de disposición no se amortiza y la parte no dispuesta genera intereses de compromiso (ver abajo).',
  },
  bereitstellung_pct: {
    label: 'Intereses de compromiso',
    help: 'Tipo anual que el banco cobra sobre la parte de hipoteca aún no dispuesta durante la fase de disposición (habitual 2–3 %, a menudo los 3 primeros meses gratis — no modelado). Se paga mensualmente además de la cuota.',
  },
  fixed_years: {
    label: 'Periodo de tipo fijo',
    help: 'Años durante los que el tipo está garantizado.',
  },
  followup_rate: {
    label: 'Tipo de continuación tras el fijo',
    help: 'Tipo supuesto al renovar la hipoteca (o tipo variable) tras el periodo de tipo fijo.',
  },
  initial_tilgung: {
    label: 'Amortización inicial',
    help: '% del préstamo original amortizado al año al principio.',
  },
  tilgung_mode: {
    label: 'Definir amortización mediante',
    help: 'Determina cómo se indica la amortización inicial: como tasa anual de amortización (convención alemana, % del préstamo original) o directamente como cuota mensual deseada al banco. En el modo cuota, la amortización inicial implícita se deduce automáticamente (se muestra en los resultados).',
  },
  monthly_payment: {
    label: 'Cuota mensual deseada',
    help: 'Cuota mensual total al banco durante el periodo de tipo fijo (interés + amortización). De ahí se deduce la amortización inicial implícita — si la cuota no cubre los intereses iniciales, no hay amortización y el préstamo nunca se reduce.',
  },
  loan_term_years: {
    label: 'Plazo total',
    help: 'Vida completa de la hipoteca; la cuota de continuación amortiza en el plazo restante.',
  },
  tilgung_shape: {
    label: 'Forma de amortización',
    help: 'Cómo amortiza el préstamo: cuota constante = cuota fija (estándar alemán), lineal = amortización constante con cuota decreciente, años de carencia = al principio solo intereses y después cuota constante en el plazo restante, de vencimiento único = solo intereses, todo el principal al final (encaja con combinaciones de Bauspar/KfW). El modo cuota de arriba solo aplica a la cuota constante.',
  },
  grace_years: {
    label: 'Años de carencia',
    help: 'Número de años al principio del préstamo en los que solo se pagan intereses y la deuda no se reduce. Después, la cuota se recalcula como cuota constante en el plazo restante. Habitual en obra nueva durante la fase de construcción o alquiler.',
  },
  sondertilgung_pct: {
    label: 'Amortización anticipada — % del préstamo/año',
    help: 'Amortización adicional en % del préstamo original al año. En el modelo se aplica una vez al año en diciembre. Los contratos reales suelen limitarla (a menudo 5 %) y a veces la excluyen los primeros años — los importes por encima de tu límite generan una advertencia. Por defecto 0 = sin amortización anticipada; actívala en Opciones.',
  },
  sondertilgung_eur: {
    label: 'Amortización anticipada — importe fijo/año',
    help: 'Amortización adicional en EUR al año. Por defecto 0 = sin amortización anticipada; actívala en Opciones.',
  },
  sondertilgung_cap_pct: {
    label: 'Amortización anticipada — límite contractual (para la advertencia)',
    help: 'La mayoría de las cláusulas permiten como máximo 5 % del préstamo original al año — tu contrato puede diferir. La advertencia sobre la barra de acciones aparece si tu amortización supera ese porcentaje; introduce aquí el valor de tu contrato.',
  },
  // KEEP IN SYNC with ltvSurchargePct() in mortgage.ts
  ltv_rate_surcharge: {
    label: 'Recargo por endeudamiento (LTV)',
    help: 'Los bancos encarecen los niveles de endeudamiento altos: +0,25 pp por encima del 60 % de financiación, +0,6 % por encima del 80 % — sobre el tipo fijo y el de continuación. Actívalo para un precio realista con poco capital propio.',
  },
  // rent
  rent_cold: {
    label: 'Alquiler (sin gastos)',
    help: 'Por mes, para una vivienda comparable.',
  },
  kaution_yield_pct: {
    label: 'Rendimiento de la fianza',
    help: 'Interés anual que la fianza (3× el alquiler mensual) genera en su cuenta bancaria, % anual. Por defecto 0 — muchos contratos alemanes apenas la remuneran. Los intereses crecen con la fianza y se devuelven al irte; sin gravar, por tratarse de importes pequeños.',
  },
  nebenkosten_monthly: {
    label: 'Gastos mensuales (comunidad)',
    help: 'Suplemento mensual sobre el alquiler total (calefacción, agua…).',
  },
  rent_increase: {
    label: 'Subida del alquiler',
    help: 'Subida anual nominal del alquiler; en modo fijo se aplica exactamente cada año. En la simulación de Monte Carlo, un valor enrolado se sortea una vez por ejecución — incertidumbre entre ejecuciones, nunca aleatoriedad año a año dentro de una ejecución. Solo visible en el modo «Tasa anual fija».',
  },
  rent_increase_linked_to_inflation: {
    label: 'Modo de subida del alquiler',
    help: 'Tasa anual fija: el alquiler crece exactamente según la subida indicada; la simulación de Monte Carlo puede variar la tasa entre ejecuciones (si está enrolada), nunca dentro de una ejecución. Vinculada a la inflación (IPC): el alquiler sigue el escenario de inflación incluidos los choques de Monte Carlo; la entrada de subida del alquiler queda entonces inactiva.',
  },
  vorabpauschale: {
    label: 'Vorabpauschale (pago anticipado anual de fondos)',
    help: 'La ley alemana grava anualmente los fondos de renta variable mediante la Vorabpauschale: rendimiento base = valor del fondo × tipo base × 70 %, gravado sobre la ganancia efectivamente realizada (con exención parcial). El gravamen anual amortigua ligeramente el interés compuesto — la base alemana honesta.',
  },
  rent_upfront_costs: {
    label: 'Costes de mudanza (cocina, agencia…)',
    help: 'Costes únicos al entrar en el piso de alquiler.',
  },
  // invest
  capital_stocks: {
    label: 'Capital actual — acciones/ETFs',
    help: 'Capital líquido disponible hoy en acciones / ETFs diversificados. En el escenario de alquiler sigue invertido; al comprar puede usarse en parte como capital propio.',
  },
  capital_bonds: {
    label: 'Capital actual — bonos / ahorro',
    help: 'Renta fija y productos similares a cuentas remuneradas.',
  },
  expected_return_stocks: {
    label: 'Rentabilidad esperada — acciones',
    help: 'Nominal anual, antes de impuestos.',
  },
  vol_stocks: {
    label: 'Volatilidad — acciones (σ)',
    help: 'Desviación estándar anual para la simulación de Monte Carlo.',
  },
  expected_return_bonds: {
    label: 'Rentabilidad esperada — bonos / ahorro',
    help: 'Nominal anual, antes de impuestos. Un 0 % modela una cuenta remunerada.',
  },
  vol_bonds: {
    label: 'Volatilidad — bonos (σ)',
    help: 'Desviación estándar anual para la simulación de Monte Carlo.',
  },
  dp_from_stocks: {
    label: 'Parte de acciones de la entrada',
    help: 'Qué parte de tus acciones está reservada para la entrada. En alquiler ese dinero simplemente sigue invertido en acciones. Al comprar se vende para financiar la compra; el sobrante de la entrada se invierte con esta mezcla. Deja ambos importes a 0 para deducir el reparto de tu cartera.',
  },
  dp_from_bonds: {
    label: 'Parte de bonos/efectivo de la entrada',
    help: 'Qué parte de tus bonos/efectivo está reservada para la entrada. En alquiler ese dinero simplemente sigue invertido en bonos. Al comprar se vende para financiar la compra; el sobrante de la entrada se invierte con esta mezcla. Deja ambos importes a 0 para deducir el reparto de tu cartera.',
  },
  freed_cash_invested: {
    label: 'Invertir el ahorro mientras se alquila',
    help: 'Si alquilar es más barato que comprar, la diferencia se invierte en la cartera. Con el interruptor apagado el resultado queda muy sesgado — aparece una advertencia.',
  },
  capital_gains_tax_rate: {
    label: 'Impuesto sobre ganancias de capital',
    help: '25 % + 5,5 % de recargo de solidaridad = 26,375 %.',
  },
  teilfreistellung_rate: {
    label: 'Exención parcial (fondos de acciones)',
    help: 'Descuento sobre las ganancias. 30 % en fondos de acciones × porción de acciones del fondo (p. ej., 50 %) = 15 %.',
  },
  sparerpauschbetrag: {
    label: 'Mínimo exento (Sparerpauschbetrag)',
    help: 'Ganancias exentas por año (1 000 € individual / 2 000 € parejas).',
  },
  // appreciation
  property_appreciation: {
    label: 'Revalorización de la vivienda',
    help: 'Revalorización anual nominal de la vivienda.',
  },
  vol_property: {
    label: 'Volatilidad — revalorización (σ)',
    help: 'Desviación estándar anual de la revalorización en la simulación de Monte Carlo.',
  },
  appreciation_linked_to_inflation: {
    label: 'Revalorización ligada a la inflación',
    help: 'Si está activo, la revalorización coincide con el parámetro de inflación.',
  },
  sell_at_horizon: {
    label: 'Vender la vivienda al final del horizonte',
    help: 'Convierte la vivienda al final (menos costes e impuestos) en efectivo.',
  },
  selling_costs_rate: {
    label: 'Costes de venta (agencia + notaría)',
    help: '% del precio de venta, deducido al vender.',
  },
  capital_gains_tax_before_10y: {
    label: 'Impuesto §23 EStG al vender antes de 10 años',
    help: 'Vivienda habitual: las ganancias quedan exentas tras 10 años. Desactivado = asumir siempre exención. Las ganancias antes de 10 años se gravan con el tipo fijo de ganancias de capital (simplificación: las ganancias §23 se gravan en realidad con el tipo del impuesto sobre la renta personal).',
  },
  // correlations (labels are symbolic; only help text is localized)
  corr_stocks_property: {
    help: 'Correlación de los choques de rentabilidad de acciones y de valor de la vivienda.',
  },
  corr_stocks_inflation: {
    help: 'Correlación entre los choques anuales de acciones y de inflación en la simulación de Monte Carlo. Las acciones se consideran una cobertura moderada contra la inflación (0 … 0,3).',
  },
  corr_rent_inflation: {
    help: 'Correlación entre los sorteos de Monte Carlo entre ejecuciones (tasa fija de subida del alquiler enrolada e inflación). Sin choque de alquiler año a año: en modo fijo una ejecución mantiene la tasa sorteada durante todo el horizonte, y en el modo ligado a la inflación el alquiler sigue directamente a la inflación, de modo que esta correlación no tiene efecto adicional.',
  },
};

/** Spanish labels for select options, keyed by '<param.key>:<value>'. */
const SELECT_OPTION_ES: Record<string, string> = {
  'tilgung_mode:0': 'Amortización inicial (% anual)',
  'tilgung_mode:1': 'Cuota mensual (€/mes)',
  'tilgung_shape:0': 'Cuota constante',
  'tilgung_shape:1': 'Lineal (amortización constante)',
  'tilgung_shape:2': 'Años de carencia',
  'tilgung_shape:3': 'Vencimiento único (solo intereses)',
  'hausgeld_indexation:0': 'Sigue la inflación',
  'hausgeld_indexation:1': 'Fijo (sin ajuste)',
  'hausgeld_indexation:2': 'Tasa propia',
  'energy_class:0': 'A — casa pasiva / obra nueva',
  'energy_class:1': 'B — muy eficiente',
  'energy_class:2': 'C — eficiente',
  'energy_class:3': 'D — parque medio (típico)',
  'energy_class:4': 'E — por debajo de la media',
  'energy_class:5': 'F — deficiente',
  'energy_class:6': 'G — sin reformar',
  'energy_class:7': 'H — muy deficiente',
};

/** Spanish labels for the consolidated form tabs. */
const FORM_GROUP_LABELS_ES: Record<string, string> = {
  property: 'Vivienda y gastos',
  financing: 'Financiación',
  renting: 'Alquiler',
  investing: 'Inversión',
};

export function groupLabelEs(g: string): string | undefined {
  return GROUP_LABELS_ES[g];
}

export function formGroupLabelEs(k: string): string | undefined {
  return FORM_GROUP_LABELS_ES[k];
}

/** Read-only probe for the params-es drift test (do not use in app code). */
export function esLabelsForTest(): Record<string, { label?: string; help?: string }> {
  return ES_LABELS;
}

export { ES_LABELS };

/** Localized label of a select option (Spanish variant). */
export function selectOptionLabelEs(
  key: string,
  o: { label: string; value: number },
): string | undefined {
  return SELECT_OPTION_ES[`${key}:${o.value}`];
}

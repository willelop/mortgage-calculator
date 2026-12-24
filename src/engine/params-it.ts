/**
 * Italian localization tables for the parameter registry.
 *
 * Mirrors `params-es.ts`: the parameter definitions and their English strings
 * live in `params.ts`; the language switch itself lives in `src/i18n.ts`.
 */

const GROUP_LABELS_IT: Record<string, string> = {
  global: 'Globale',
  purchase: 'Costi di acquisto (Germania)',
  mortgage: 'Finanziamento / mutuo',
  rent: 'Affitto',
  invest: 'Capitale e investimento alternativo',
  appreciation: 'Valore dell’immobile e vendita',
  correlations: 'Correlazioni di Monte Carlo',
};

/** Italian variants for parameter labels and help texts, keyed by param key. */
const IT_LABELS: Record<string, { label?: string; help?: string }> = {
  // global
  horizon_years: {
    label: 'Orizzonte temporale',
    help: 'Numero di anni da simulare.',
  },
  inflation: {
    label: 'Tasso di inflazione',
    help: 'Usato per indicizzare i costi ricorrenti e (quando attivo) affitto e prezzi.',
  },
  vol_inflation: {
    label: 'Volatilità — inflazione (σ)',
    help: 'Deviazione standard annuale dell’inflazione nella simulazione di Monte Carlo.',
  },
  // purchase
  property_price: {
    label: 'Prezzo di acquisto',
    help: 'Prezzo di acquisto concordato dell’immobile (esclusi i costi di compravendita).',
  },
  grunderwerbsteuer_rate: {
    label: 'Imposta di trasferimento',
    help: 'Secondo il Bundesland (3,5 %–6,5 %). % del prezzo di acquisto, pagamento unico.',
  },
  notary_rate: {
    label: 'Notaio e contratti',
    help: '% del prezzo di acquisto, pagamento unico.',
  },
  grundbuch_rate: {
    label: 'Registro immobiliare',
    help: '% del prezzo di acquisto, pagamento unico.',
  },
  makler_rate: {
    label: 'Provvigione dell’agenzia',
    help: '% del prezzo di acquisto, quota del compratore — dalla fine del 2020 compratore e venditore si dividono la provvigione 50/50, quindi 3,57 % è la metà del consueto 7,14 %. Variabile secondo il Bundesland.',
  },
  renovation_budget: {
    label: 'Budget di ristrutturazione/ammodernamento',
    help: 'Spesa unica subito dopo l’acquisto (cucina, bagno…).',
  },
  grundsteuer_annual: {
    label: 'Imposta fondiaria (Grundsteuer)',
    help: 'EUR/anno, adeguata all’inflazione.',
  },
  building_insurance_annual: {
    label: 'Assicurazione dell’edificio',
    help: 'EUR/anno, adeguata all’inflazione.',
  },
  maintenance_rate: {
    label: 'Fondo di manutenzione',
    help: '% del prezzo di acquisto all’anno, adeguata all’inflazione.',
  },
  maintenance_lump_year: {
    label: 'Manutenzione (una tantum) — anno',
    help: 'Anno in cui si verifica la spesa di manutenzione unica indicata sotto (p. es. nuovo tetto ~anno 25, caldaia ~anno 20). Visibile solo quando la spesa unica è attiva.',
  },
  maintenance_lump_amount: {
    label: 'Manutenzione (una tantum)',
    help: 'Spesa unica nell’anno scelto sopra (tetto, caldaia, facciata…). Pagata dal portafoglio del compratore; in aggiunta alla riserva annuale in %.',
  },
  hausgeld_annual: {
    label: 'Spese di condominio (Hausgeld)',
    help: 'EUR/anno per un appartamento in proprietà; disattivato per impostazione predefinita (si assume una casa). Attivalo qui e inserisci l’importo.',
  },
  hausgeld_indexation: {
    label: 'Evoluzione delle spese di condominio',
    help: 'Come evolvono le spese di condominio negli anni: con l’inflazione (predefinito — le amministrazioni di solito le adeguano con regolarità), completamente fisse o con un tasso annuale proprio.',
  },
  hausgeld_index_rate: {
    label: 'Tasso di aumento delle spese di condominio',
    help: 'Aumento annuale delle spese di condominio in % (solo nella modalità «Tasso proprio»).',
  },
  // mortgage
  equity: {
    label: 'Capitale proprio',
    help: 'Tutto il capitale liquido disponibile per l’acquisto (copre i costi + parte del prezzo). Il resto non speso resta investito.',
  },
  fixed_rate: {
    label: 'Tasso di interesse (fisso)',
    help: 'Tasso nominale annuo durante il periodo di tasso fisso.',
  },
  disagio_pct: {
    label: 'Disagio (pagamento anticipato)',
    help: 'Commissione unica alla banca per ottenere un tasso più basso, % del valore nominale del mutuo (0 = nessuno). La banca eroga solo (1 − disagio) del mutuo; la differenza viene finanziata a sua volta. Il tasso effettivo (nei risultati) resta sopra il nominale. Regola pratica: 1 % di disagio ≈ 0,15–0,25 pp in meno di tasso nominale — verifica se conviene.',
  },
  energy_class: {
    label: 'Classe di efficienza energetica',
    help: 'Dall’attestato energetico. Determina il supplemento di manutenzione sotto (caldaia/facciata datate = più manutenzione) e dovrebbe guidare il budget di ristrutturazione.',
  },
  couple_mode: {
    label: 'Modalità coppia (tassazione congiunta)',
    help: 'Passa esplicitamente a due persone con tassazione congiunta: la soglia di esenzione fiscale raddoppia (vedi sotto) e c’è un secondo cuscinetto di capitale proprio. Il modello resta un cuscinetto comune con un solo flusso di reddito — semplificazione deliberata.',
  },
  equity_second: {
    label: 'Seconda persona — capitale proprio',
    help: 'Capitale liquido aggiuntivo della seconda persona. Aumenta il capitale proprio; il resto non speso resta investito.',
  },
  // KEEP IN SYNC with ENERGY_SURCHARGE_PP in simulate.ts
  energy_upkeep: {
    label: 'Supplemento di manutenzione per classe energetica',
    help: 'Aumenta il fondo di manutenzione secondo la classe: A/B +0 pp, C +0,1, D +0,2, E +0,3, F +0,4, G +0,5, H +0,6 pp del prezzo di acquisto all’anno — le classi peggiori costano nettamente di più.',
  },
  draw_months: {
    label: 'Fase di erogazione (scaglionata, mesi)',
    help: 'Erogazione scaglionata nelle nuove costruzioni (solo rata costante): metà del mutuo dal notaio e l’altra metà dopo questi mesi. 0 = tutto subito. Durante la fase di erogazione non si ammortizza e la quota non erogata genera interessi di standby (vedi sotto).',
  },
  bereitstellung_pct: {
    label: 'Interessi di standby',
    help: 'Tasso annuo che la banca addebita sulla quota di mutuo non ancora erogata durante la fase di erogazione (di norma 2–3 %, spesso i primi 3 mesi gratis — non modellato). Pagato mensilmente in aggiunta alla rata.',
  },
  fixed_years: {
    label: 'Periodo di tasso fisso',
    help: 'Anni per i quali il tasso è garantito.',
  },
  followup_rate: {
    label: 'Tasso di rinnovo dopo il fisso',
    help: 'Tasso ipotizzato al rinnovo del mutuo (o tasso variabile) dopo il periodo di tasso fisso.',
  },
  initial_tilgung: {
    label: 'Ammortamento iniziale',
    help: '% del mutuo originario ammortizzato all’anno all’inizio.',
  },
  tilgung_mode: {
    label: 'Definire l’ammortamento tramite',
    help: 'Determina come si indica l’ammortamento iniziale: come tasso annuo di ammortamento (convenzione tedesca, % del mutuo originario) o direttamente come rata mensile desiderata alla banca. Nella modalità rata l’ammortamento iniziale implicito si ricava automaticamente (mostrato nei risultati).',
  },
  monthly_payment: {
    label: 'Rata mensile desiderata',
    help: 'Rata mensile totale alla banca durante il periodo di tasso fisso (interessi + ammortamento). Da lì si ricava l’ammortamento iniziale implicito — se la rata non copre gli interessi iniziali, non c’è ammortamento e il mutuo non si riduce mai.',
  },
  loan_term_years: {
    label: 'Durata totale',
    help: 'Vita completa del mutuo; la rata di rinnovo ammortizza sulla durata residua.',
  },
  tilgung_shape: {
    label: 'Forma di ammortamento',
    help: 'Come il mutuo si ammortizza: rata costante = pagamento fisso (standard tedesco), lineare = quota capitale costante con rata decrescente, anni di carenza = all’inizio solo interessi e poi rata costante sulla durata residua, a scadenza = solo interessi, tutto il capitale alla fine (si abbina a combinazioni Bauspar/KfW). La modalità rata sopra vale solo per la rata costante.',
  },
  grace_years: {
    label: 'Anni di carenza',
    help: 'Numero di anni all’inizio del mutuo in cui si pagano solo interessi e il debito non si riduce. Poi la rata viene ricalcolata come rata costante sulla durata residua. Consueto nelle nuove costruzioni durante la fase di cantiere o di affitto.',
  },
  sondertilgung_pct: {
    label: 'Ammortamento anticipato — % del mutuo/anno',
    help: 'Ammortamento aggiuntivo in % del mutuo originario all’anno. Nel modello viene esercitato una volta all’anno a dicembre. I contratti reali di solito lo limitano (spesso 5 %) e a volte lo escludono nei primi anni — gli importi sopra il tuo limite generano un avviso. Predefinito 0 = nessun ammortamento anticipato; attivalo in Opzioni.',
  },
  sondertilgung_eur: {
    label: 'Ammortamento anticipato — importo fisso/anno',
    help: 'Ammortamento aggiuntivo in EUR all’anno. Predefinito 0 = nessun ammortamento anticipato; attivalo in Opzioni.',
  },
  sondertilgung_cap_pct: {
    label: 'Ammortamento anticipato — limite contrattuale (per l’avviso)',
    help: 'La maggior parte delle clausole permette al massimo 5 % del mutuo originario all’anno — il tuo contratto può differire. L’avviso sopra la barra delle azioni compare se il tuo ammortamento supera quella percentuale; inserisci qui il valore del tuo contratto.',
  },
  // KEEP IN SYNC with ltvSurchargePct() in mortgage.ts
  ltv_rate_surcharge: {
    label: 'Sovrapprezzo per LTV (Loan-to-Value)',
    help: 'Le banche fanno pagare di più i livelli di indebitamento alti: +0,25 pp sopra il 60 % di finanziamento, +0,6 % sopra l’80 % — sul tasso fisso e su quello di rinnovo. Attivalo per un prezzo realistico con poco capitale proprio.',
  },
  // rent
  rent_cold: {
    label: 'Affitto (senza spese)',
    help: 'Al mese, per un immobile comparabile.',
  },
  kaution_yield_pct: {
    label: 'Rendimento del deposito cauzionale',
    help: 'Interesse annuo che il deposito cauzionale (3× l’affitto mensile) genera sul suo conto bancario, % annuo. Predefinito 0 — molti contratti tedeschi lo remunerano appena o per niente. Gli interessi crescono insieme al deposito e tornano all’uscita; non tassati, trattandosi di importi piccoli.',
  },
  nebenkosten_monthly: {
    label: 'Spese mensili (condominio)',
    help: 'Supplemento mensile sull’affitto totale (riscaldamento, acqua…).',
  },
  rent_increase: {
    label: 'Aumento dell’affitto',
    help: 'Aumento annuo nominale dell’affitto; in modalità fissa viene applicato esattamente ogni anno. Nella simulazione di Monte Carlo un valore enrolato viene sorteggiato una volta per esecuzione — incertezza tra le esecuzioni, mai casualità anno per anno dentro una singola esecuzione. Visibile solo nella modalità «Tasso annuo fisso».',
  },
  rent_increase_linked_to_inflation: {
    label: 'Modalità di aumento dell’affitto',
    help: 'Tasso annuo fisso: l’affitto cresce esattamente secondo l’aumento indicato; la simulazione di Monte Carlo può variare il tasso tra le esecuzioni (se enrolato), mai dentro una singola esecuzione. Legato all’inflazione (IPC): l’affitto segue il percorso di inflazione dello scenario, shock di Monte Carlo inclusi; il campo aumento dell’affitto resta allora inattivo.',
  },
  vorabpauschale: {
    label: 'Vorabpauschale (acconto annuo sui fondi)',
    help: 'La legge tedesca tassa annualmente i fondi azionari tramite la Vorabpauschale: rendimento di base = valore del fondo × tasso base × 70 %, tassato sul guadagno effettivamente realizzato (con esenzione parziale). Il prelievo annuale smorza leggermente l’interesse composto — la base tedesca onesta.',
  },
  rent_upfront_costs: {
    label: 'Costi di trasloco (cucina, agenzia…)',
    help: 'Costi unici all’ingresso nell’appartamento in affitto.',
  },
  // invest
  capital_stocks: {
    label: 'Capitale attuale — azioni/ETF',
    help: 'Capitale liquido disponibile oggi in azioni / ETF diversificati. Nello scenario di affitto resta investito; all’acquisto può essere usato in parte come capitale proprio.',
  },
  capital_bonds: {
    label: 'Capitale attuale — obbligazioni / risparmio',
    help: 'Reddito fisso e prodotti simili ai conti remunerati.',
  },
  expected_return_stocks: {
    label: 'Rendimento atteso — azioni',
    help: 'Nominale annuo, prima delle imposte.',
  },
  vol_stocks: {
    label: 'Volatilità — azioni (σ)',
    help: 'Deviazione standard annua per la simulazione di Monte Carlo.',
  },
  expected_return_bonds: {
    label: 'Rendimento atteso — obbligazioni / risparmio',
    help: 'Nominale annuo, prima delle imposte. Un 0 % modella un conto remunerato.',
  },
  vol_bonds: {
    label: 'Volatilità — obbligazioni (σ)',
    help: 'Deviazione standard annua per la simulazione di Monte Carlo.',
  },
  dp_from_stocks: {
    label: 'Quota azioni dell’acconto',
    help: 'Quanto delle tue azioni è riservato all’acconto. In affitto quel denaro resta semplicemente investito in azioni. All’acquisto viene venduto per finanziare l’acquisto; il resto non usato dell’acconto viene investito con questo mix. Lascia entrambi gli importi a 0 per ricavare la ripartizione dalla composizione del tuo portafoglio.',
  },
  dp_from_bonds: {
    label: 'Quota obbligazioni/liquidità dell’acconto',
    help: 'Quanto delle tue obbligazioni/liquidità è riservato all’acconto. In affitto quel denaro resta semplicemente investito in obbligazioni. All’acquisto viene venduto per finanziare l’acquisto; il resto non usato dell’acconto viene investito con questo mix. Lascia entrambi gli importi a 0 per ricavare la ripartizione dalla composizione del tuo portafoglio.',
  },
  freed_cash_invested: {
    label: 'Investire il risparmio mentre si è in affitto',
    help: 'Se l’affitto costa meno dell’acquisto, la differenza viene investita nel portafoglio. Con l’interruttore spento il risultato resta fortemente distorto — compare un avviso.',
  },
  capital_gains_tax_rate: {
    label: 'Imposta sulle plusvalenze',
    help: '25 % + 5,5 % di sovrattassa di solidarietà = 26,375 %.',
  },
  teilfreistellung_rate: {
    label: 'Esenzione parziale (fondi azionari)',
    help: 'Sconto sulle plusvalenze. 30 % sui fondi azionari × quota azionaria del fondo (p. es. 50 %) = 15 %.',
  },
  sparerpauschbetrag: {
    label: 'Soglia di esenzione (Sparerpauschbetrag)',
    help: 'Plusvalenze esenti all’anno (1 000 € singoli / 2 000 € coppie).',
  },
  // appreciation
  property_appreciation: {
    label: 'Rivalutazione dell’immobile',
    help: 'Rivalutazione annua nominale dell’immobile.',
  },
  vol_property: {
    label: 'Volatilità — rivalutazione (σ)',
    help: 'Deviazione standard annua della rivalutazione nella simulazione di Monte Carlo.',
  },
  appreciation_linked_to_inflation: {
    label: 'Rivalutazione legata all’inflazione',
    help: 'Se attivo, la rivalutazione coincide con il parametro di inflazione.',
  },
  sell_at_horizon: {
    label: 'Vendere l’immobile alla fine dell’orizzonte',
    help: 'Converte l’immobile alla fine (al netto di costi e imposte) in liquidità.',
  },
  selling_costs_rate: {
    label: 'Costi di vendita (agenzia + notaio)',
    help: '% del prezzo di vendita, dedotti alla vendita.',
  },
  capital_gains_tax_before_10y: {
    label: 'Imposta §23 EStG vendendo prima di 10 anni',
    help: 'Abitazione principale: le plusvalenze sono esenti dopo 10 anni. Disattivato = assumere sempre l’esenzione. Le plusvalenze prima di 10 anni vengono tassate con l’aliquota fissa sulle plusvalenze (semplificazione: le plusvalenze §23 in realtà vengono tassate con l’aliquota personale dell’imposta sul reddito).',
  },
  // correlations (labels are symbolic; only help text is localized)
  corr_stocks_property: {
    help: 'Correlazione tra gli shock di rendimento azionario e di valore dell’immobile.',
  },
  corr_stocks_inflation: {
    help: 'Correlazione tra gli shock annuali di azioni e inflazione nella simulazione di Monte Carlo. Le azioni valgono come copertura moderata dall’inflazione (0 … 0,3).',
  },
  corr_rent_inflation: {
    help: 'Correlazione tra i sorteggi di Monte Carlo tra le esecuzioni (tasso fisso di aumento dell’affitto enrolato e inflazione). Nessuno shock annuo dell’affitto: in modalità fissa un’esecuzione mantiene il tasso sorteggiato per tutto l’orizzonte, e nella modalità legata all’inflazione l’affitto segue direttamente l’inflazione, quindi questa correlazione non ha effetti aggiuntivi.',
  },
};

/** Italian labels for select options, keyed by '<param.key>:<value>'. */
const SELECT_OPTION_IT: Record<string, string> = {
  'tilgung_mode:0': 'Ammortamento iniziale (% annuo)',
  'tilgung_mode:1': 'Rata mensile (€/mese)',
  'tilgung_shape:0': 'Rata costante',
  'tilgung_shape:1': 'Lineare (capitale costante)',
  'tilgung_shape:2': 'Anni di carenza',
  'tilgung_shape:3': 'A scadenza (solo interessi)',
  'hausgeld_indexation:0': 'Segue l’inflazione',
  'hausgeld_indexation:1': 'Fisso (nessun adeguamento)',
  'hausgeld_indexation:2': 'Tasso proprio',
  'energy_class:0': 'A — casa passiva / nuova costruzione',
  'energy_class:1': 'B — molto efficiente',
  'energy_class:2': 'C — efficiente',
  'energy_class:3': 'D — parco immobiliare medio (tipico)',
  'energy_class:4': 'E — sotto la media',
  'energy_class:5': 'F — scarso',
  'energy_class:6': 'G — non ristrutturato',
  'energy_class:7': 'H — molto scarso',
};

/** Italian labels for the consolidated form tabs. */
const FORM_GROUP_LABELS_IT: Record<string, string> = {
  property: 'Immobile e costi',
  financing: 'Finanziamento',
  renting: 'Affitto',
  investing: 'Investimento',
};

export function groupLabelIt(g: string): string | undefined {
  return GROUP_LABELS_IT[g];
}

export function formGroupLabelIt(k: string): string | undefined {
  return FORM_GROUP_LABELS_IT[k];
}

/** Read-only probe for the params-it drift test (do not use in app code). */
export function itLabelsForTest(): Record<string, { label?: string; help?: string }> {
  return IT_LABELS;
}

export { IT_LABELS };

/** Localized label of a select option (Italian variant). */
export function selectOptionLabelIt(
  key: string,
  o: { label: string; value: number },
): string | undefined {
  return SELECT_OPTION_IT[`${key}:${o.value}`];
}

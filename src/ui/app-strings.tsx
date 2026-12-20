/** App-level UI strings (DE/EN/ES). Extracted from App.tsx (roadmap v4 1a)
 *  so string changes don't re-open the app shell. English is the test language.
 *  `.tsx` because the `assumptions` entries hold JSX fragments. */
export const STR = {
  de: {
    sharedLoaded: 'Geteiltes Szenario geladen.',
    restored: 'Letzte Sitzung wiederhergestellt.',
    newVersion: '🔄 Neue Version installiert — bitte neu laden.',
    mcFailed: 'Monte Carlo fehlgeschlagen: ',
    copied: 'Link in die Zwischenablage kopiert.',
    myScenario: 'Mein Szenario',
    savedToast: (name: string) => `Szenario „${name}“ gespeichert.`,
    loadedToast: (name: string) => `Szenario „${name}“ geladen.`,
    clearedToast: 'Gespeicherte Szenarien gelöscht.',
    resetToast: 'Auf Standardwerte zurückgesetzt.',
    showEssentialsOnly: 'Nur die Grundwerte zeigen',
    h1: 'Mieten oder Kaufen — Immobilienrechner',
    germany: 'Deutschland',
    subtitle: 'Deterministische + Monte-Carlo-Analyse. Alle Daten bleiben in deinem Browser.',
    sectionNavAria: 'Sektionsnavigation',
    navInputs: '✏️ Eingaben',
    navResults: '📊 Ergebnisse',
    navMc: '🎲 Monte Carlo',
    assumptionsTitle: 'Modellannahmen & Grenzen',
    comparedWith: 'Vergleich mit',
    endComparison: 'Vergleich beenden',
    footer: '100 % client-seitig, mit KI generiert (Mistral Vibe) — bereit für GitHub Pages. Keine Daten verlassen deinen Browser.',
    saveModalTitle: 'Szenario lokal speichern',
    scenarioName: 'Szenario-Name',
    cancel: 'Abbrechen',
    save: 'Speichern',
    savedList: 'Gespeicherte Szenarien:',
    deleteAria: (name: string) => `${name} löschen`,
    shareTitle: 'Link teilen',
    sharedLinkAria: 'Geteilter Link',
    close: 'Schließen',
    clearConfirmTitle: 'Gespeicherte Szenarien löschen?',
    resetConfirmTitle: 'Auf Standardwerte zurücksetzen?',
    clearConfirmBody: 'Alle lokal gespeicherten Szenarien werden unwiderruflich entfernt.',
    resetConfirmBody: 'Alle aktuellen Eingaben werden auf die deutschen Standardwerte zurückgesetzt.',
    delete: 'Löschen',
    reset: 'Zurücksetzen',
    errorTitle: 'Fehler',
    assumptions: (
      <>
        <li>Der Vermögensvergleich setzt in beiden Zweigen denselben Verzicht voraus; die gesamte monatliche Kostendifferenz zwischen Kaufen und Mieten wird mietend angelegt (oder entnommen).</li>
        <li>Die Anlagesteuern modellieren Abgeltungsteuer mit Teilfreistellung und Sparerpauschbetrag bei Entnahme/Verkauf; die Vorabpauschale wird jährlich erhoben (abschaltbar).</li>
        <li>Kursgewinne der selbstgenutzten Immobilie sind nach der 10-Jahres-Frist des § 23 EStG steuerfrei (abschaltbar).</li>
        <li>Keine Einkommensteuer-Effekte (z. B. keine Abschreibung, keine steuerliche Absetzbarkeit — nur Selbstnutzung).</li>
        <li>Details zu jeder Annahme stehen in den Parameter-Tooltips des Formulars.</li>
      </>
    ),
  },
  en: {
    sharedLoaded: 'Shared scenario loaded.',
    restored: 'Restored your last session.',
    newVersion: '🔄 New version installed — please reload.',
    mcFailed: 'Monte Carlo failed: ',
    copied: 'Link copied to clipboard.',
    myScenario: 'My scenario',
    savedToast: (name: string) => `Saved scenario "${name}".`,
    loadedToast: (name: string) => `Loaded "${name}".`,
    clearedToast: 'Saved scenarios cleared.',
    resetToast: 'Reset to defaults.',
    showEssentialsOnly: 'Show essentials only',
    h1: 'Buy vs. Rent — Mortgage Calculator',
    germany: 'Germany',
    subtitle: 'Deterministic + Monte-Carlo analysis. All data stays in your browser.',
    sectionNavAria: 'Section navigation',
    navInputs: '✏️ Inputs',
    navResults: '📊 Results',
    navMc: '🎲 Monte Carlo',
    assumptionsTitle: 'Model assumptions & limits',
    comparedWith: 'Compared with',
    endComparison: 'End comparison',
    footer: '100 % client-side, generated with AI (Mistral Vibe) — GitHub Pages-ready. No data leaves your browser.',
    saveModalTitle: 'Save scenario locally',
    scenarioName: 'Scenario name',
    cancel: 'Cancel',
    save: 'Save',
    savedList: 'Saved scenarios:',
    deleteAria: (name: string) => `Delete ${name}`,
    shareTitle: 'Share link',
    sharedLinkAria: 'Shared link',
    close: 'Close',
    clearConfirmTitle: 'Delete all saved scenarios?',
    resetConfirmTitle: 'Reset to defaults?',
    clearConfirmBody: 'All locally saved scenarios will be permanently removed.',
    resetConfirmBody: 'All current inputs will be reset to the German defaults.',
    delete: 'Delete',
    reset: 'Reset',
    errorTitle: 'Error',
    assumptions: (
      <>
        <li>Net worth comparison assumes both branches have the same income; the entire difference in monthly cost of buying vs. renting is invested (or withdrawn) in the renting branch.</li>
        <li>Investment taxes model Abgeltungsteuer with Teilfreistellung and Sparerpauschbetrag at withdrawal/liquidation; the Vorabpauschale is levied annually (toggleable).</li>
        <li>Owner-occupied property capital gains are tax-free after §23 EStG&apos;s 10-year holding period (toggleable).</li>
        <li>No income tax effects (e.g. no depreciation, no tax deductibility — self-use only).</li>
        <li>Check the parameter tooltips in the form for details on each assumption.</li>
      </>
    ),
  },
  es: {
    sharedLoaded: 'Escenario compartido cargado.',
    restored: 'Se restauró tu última sesión.',
    newVersion: '🔄 Nueva versión instalada — recarga la página.',
    mcFailed: 'Monte Carlo falló: ',
    copied: 'Enlace copiado al portapapeles.',
    myScenario: 'Mi escenario',
    savedToast: (name: string) => `Escenario «${name}» guardado.`,
    loadedToast: (name: string) => `Escenario «${name}» cargado.`,
    clearedToast: 'Escenarios guardados eliminados.',
    resetToast: 'Restablecido a los valores predeterminados.',
    showEssentialsOnly: 'Mostrar solo lo esencial',
    h1: 'Comprar o alquilar — Calculadora hipotecaria',
    germany: 'Alemania',
    subtitle: 'Análisis determinista + Monte Carlo. Todos los datos permanecen en tu navegador.',
    sectionNavAria: 'Navegación de secciones',
    navInputs: '✏️ Datos',
    navResults: '📊 Resultados',
    navMc: '🎲 Monte Carlo',
    assumptionsTitle: 'Supuestos y límites del modelo',
    comparedWith: 'Comparado con',
    endComparison: 'Terminar comparación',
    footer: '100 % en el navegador, generado con IA (Mistral Vibe) — listo para GitHub Pages. Ningún dato sale de tu navegador.',
    saveModalTitle: 'Guardar escenario localmente',
    scenarioName: 'Nombre del escenario',
    cancel: 'Cancelar',
    save: 'Guardar',
    savedList: 'Escenarios guardados:',
    deleteAria: (name: string) => `Eliminar ${name}`,
    shareTitle: 'Compartir enlace',
    sharedLinkAria: 'Enlace compartido',
    close: 'Cerrar',
    clearConfirmTitle: '¿Eliminar todos los escenarios guardados?',
    resetConfirmTitle: '¿Restablecer a los valores predeterminados?',
    clearConfirmBody: 'Todos los escenarios guardados localmente se eliminarán de forma permanente.',
    resetConfirmBody: 'Todos los datos actuales se restablecerán a los valores predeterminados alemanes.',
    delete: 'Eliminar',
    reset: 'Restablecer',
    errorTitle: 'Error',
    assumptions: (
      <>
        <li>La comparación de patrimonio asume los mismos ingresos en ambos escenarios; toda la diferencia mensual de coste entre comprar y alquilar se invierte (o retira) en la rama de alquiler.</li>
        <li>Los impuestos de inversión modelan la Abgeltungsteuer alemana con exención parcial y mínimo exento al retirar/vender; la Vorabpauschale se cobra anualmente (desactivable).</li>
        <li>Las plusvalías de la vivienda habitual quedan exentas tras el plazo de 10 años del §23 EStG (desactivable).</li>
        <li>Sin efectos del impuesto sobre la renta (p. ej., sin amortización deducible ni deducibilidad fiscal — solo uso propio).</li>
        <li>Los detalles de cada supuesto están en las ayudas de los parámetros del formulario.</li>
      </>
    ),
  },
} as const;

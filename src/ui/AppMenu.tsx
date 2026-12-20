import React, { useEffect, useState } from 'react';
import { Button, Divider } from '@mantine/core';
import { PRESETS, presetName, presetDescription } from '../engine/presets';
import { Lang } from '../i18n';

interface Props {
  lang: Lang;
  preset: string;
  savedNames: string[];
  compareName: string | null;
  onPreset: (name: string) => void;
  onShare: () => void;
  onSave: () => void;
  onClearSaved: () => void;
  onReset: () => void;
  onCompare: (name: string) => void;
}

const STR = {
  de: {
    menu: 'Menü',
    menuTitle: 'Weitere Aktionen',
    close: 'Menü schließen',
    scenarioSection: 'Szenario',
    preset: 'Voreinstellung',
    presetAria: 'Voreinstellung wählen',
    presetOption: '— Voreinstellung —',
    savedScenarios: 'Gespeicherte Szenarien',
    share: '🔗 Link teilen',
    save: '💾 Speichern',
    clearSaved: '🗑 Gespeichertes löschen',
    reset: '↺ Auf Standard zurücksetzen',
    compareSection: 'Vergleich',
    compare: '⚖ Vergleichen',
    compareAria: 'Mit gespeichertem Szenario vergleichen',
    saveFirst: 'Erst ein Szenario speichern',
    compareEnd: '— Vergleich beenden —',
    compareChoose: '— Szenario wählen —',
    viewSection: 'Ansicht',
    print: '🖨 Drucken / PDF',
  },
  en: {
    menu: 'Menu',
    menuTitle: 'More actions',
    close: 'Close menu',
    scenarioSection: 'Scenario',
    preset: 'Preset',
    presetAria: 'Choose preset',
    presetOption: '— Preset —',
    savedScenarios: 'Saved scenarios',
    share: '🔗 Share link',
    save: '💾 Save',
    clearSaved: '🗑 Clear saved',
    reset: '↺ Reset to defaults',
    compareSection: 'Compare',
    compare: '⚖ Compare',
    compareAria: 'Compare with a saved scenario',
    saveFirst: 'Save a scenario first',
    compareEnd: '— End comparison —',
    compareChoose: '— Choose scenario —',
    viewSection: 'View',
    print: '🖨 Print / PDF',
  },
  es: {
    menu: 'Menú',
    menuTitle: 'Más acciones',
    close: 'Cerrar menú',
    scenarioSection: 'Escenario',
    preset: 'Preajuste',
    presetAria: 'Elegir preajuste',
    presetOption: '— Preajuste —',
    savedScenarios: 'Escenarios guardados',
    share: '🔗 Compartir enlace',
    save: '💾 Guardar',
    clearSaved: '🗑 Borrar lo guardado',
    reset: '↺ Restablecer valores',
    compareSection: 'Comparar',
    compare: '⚖ Comparar',
    compareAria: 'Comparar con un escenario guardado',
    saveFirst: 'Guarda antes un escenario',
    compareEnd: '— Terminar comparación —',
    compareChoose: '— Elegir escenario —',
    viewSection: 'Vista',
    print: '🖨 Imprimir / PDF',
  },
} as const;

/** Slim-bar overflow menu (roadmap v9 live single-flow): every secondary
 *  action — presets, saved scenarios, compare, share, save, reset, print —
 *  lives here instead of cluttering the top bar. Uses a plain custom dropdown
 *  (not Mantine Popover) so opening a modal from inside never desyncs state. */
export function AppMenu({
  lang, preset, savedNames, compareName,
  onPreset, onShare, onSave, onClearSaved, onReset, onCompare,
}: Props): JSX.Element {
  const t = STR[lang];
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="app-menu">
      <Button
        variant="default"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={t.menuTitle}
        data-testid="app-menu-button"
      >
        ⋯ <span className="btn-text">{t.menu}</span>
      </Button>
      {open && (
        <>
          <div className="opt-backdrop" onClick={close} />
          <div className="app-menu-panel" role="menu">
            <div className="opt-panel-head">
              <strong>{t.menuTitle}</strong>
              <button type="button" className="opt-close" onClick={close} aria-label={t.close}>
                ✕
              </button>
            </div>

            <div className="app-menu-section">
              <h3>{t.scenarioSection}</h3>
              <label className="app-menu-field">
                <span>{t.preset}</span>
                <select
                  value={preset}
                  onChange={(e) => { onPreset(e.target.value); close(); }}
                  aria-label={t.presetAria}
                >
                  <option value="">{t.presetOption}</option>
                  {PRESETS.map((p) => (
                    <option key={p.name} value={p.name} title={presetDescription(p, lang)}>
                      {presetName(p, lang)}
                    </option>
                  ))}
                  {savedNames.length > 0 && (
                    <optgroup label={t.savedScenarios}>
                      {savedNames.map((n) => (
                        <option key={n} value={`__local:${n}`}>{n}</option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
              <div className="app-menu-actions">
                <Button variant="default" size="xs" onClick={() => { onShare(); close(); }}>
                  {t.share}
                </Button>
                <Button variant="default" size="xs" onClick={() => { onSave(); close(); }}>
                  {t.save}
                </Button>
                {savedNames.length > 0 && (
                  <Button variant="light" color="red" size="xs" onClick={() => { onClearSaved(); close(); }}>
                    {t.clearSaved}
                  </Button>
                )}
                <Button variant="default" size="xs" onClick={() => { onReset(); close(); }}>
                  {t.reset}
                </Button>
              </div>
            </div>

            <Divider my="sm" />

            <div className="app-menu-section">
              <h3>{t.compareSection}</h3>
              <label className="app-menu-field">
                <span>{t.compare}</span>
                <select
                  value={compareName ?? ''}
                  onChange={(e) => { onCompare(e.target.value); close(); }}
                  aria-label={t.compareAria}
                  title={savedNames.length === 0 ? t.saveFirst : undefined}
                >
                  <option value="">{compareName ? t.compareEnd : t.compareChoose}</option>
                  {savedNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
            </div>

            <Divider my="sm" />

            <div className="app-menu-section">
              <h3>{t.viewSection}</h3>
              <div className="app-menu-actions">
                <Button variant="default" size="xs" onClick={() => { window.print(); close(); }}>
                  {t.print}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

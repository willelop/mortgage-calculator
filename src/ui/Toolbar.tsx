import React from 'react';
import { ActionIcon, Button, Menu } from '@mantine/core';
import { ParamState } from '../engine/params';
import { PRESETS, presetName, presetDescription } from '../engine/presets';
import { Lang } from '../i18n';
import { OptionsMenu } from './OptionsMenu';
import { WIZARD_STR } from './Wizard';

interface Props {
  lang: Lang;
  theme: 'light' | 'dark';
  state: ParamState;
  preset: string;
  savedNames: string[];
  compareName: string | null;
  onLangChange: (l: Lang) => void;
  onToggleTheme: () => void;
  onPreset: (name: string) => void;
  onShare: () => void;
  onSave: () => void;
  onClearSaved: () => void;
  onReset: () => void;
  onStateChange: (s: ParamState) => void;
  onCompare: (name: string) => void;
  onOpenWizard: () => void;
}

const STR = {
  de: {
    lang: 'Sprache',
    themeTitle: (dark: boolean) => (dark ? 'Switch to light theme' : 'Switch to dark theme'),
    preset: 'Voreinstellung',
    presetAria: 'Voreinstellung wählen',
    presetOption: '— Voreinstellung —',
    savedScenarios: 'Gespeicherte Szenarien',
    share: 'Link teilen',
    save: 'Speichern',
    saveTitle: 'Szenario speichern',
    clearSaved: 'Gespeichertes löschen',
    clearTitle: 'Gespeicherte Szenarien löschen',
    reset: 'Reset',
    resetTitle: 'Auf Standardwerte zurücksetzen',
    print: 'Drucken / PDF',
    compare: '⚖ Vergleichen',
    compareAria: 'Mit gespeichertem Szenario vergleichen',
    saveFirst: 'Erst ein Szenario speichern',
    compareEnd: '— beenden —',
    compareChoose: '— Vergleichen —',
    menu: 'Menü',
    menuAria: 'Weitere Aktionen',
  },
  en: {
    lang: 'Language',
    themeTitle: (dark: boolean) => (dark ? 'Switch to light theme' : 'Switch to dark theme'),
    preset: 'Preset',
    presetAria: 'Choose preset',
    presetOption: '— Preset —',
    savedScenarios: 'Saved scenarios',
    share: 'Share link',
    save: 'Save',
    saveTitle: 'Save scenario',
    clearSaved: 'Clear saved',
    clearTitle: 'Delete saved scenarios',
    reset: 'Reset',
    resetTitle: 'Reset to defaults',
    print: 'Print / PDF',
    compare: '⚖ Compare',
    compareAria: 'Compare with a saved scenario',
    saveFirst: 'Save a scenario first',
    compareEnd: '— end —',
    compareChoose: '— Compare —',
    menu: 'Menu',
    menuAria: 'More actions',
  },
  es: {
    lang: 'Idioma',
    themeTitle: (dark: boolean) => (dark ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro'),
    preset: 'Preajuste',
    presetAria: 'Elegir preajuste',
    presetOption: '— Preajuste —',
    savedScenarios: 'Escenarios guardados',
    share: 'Compartir enlace',
    save: 'Guardar',
    saveTitle: 'Guardar escenario',
    clearSaved: 'Borrar lo guardado',
    clearTitle: 'Eliminar escenarios guardados',
    reset: 'Restablecer',
    resetTitle: 'Restablecer a los valores predeterminados',
    print: 'Imprimir / PDF',
    compare: '⚖ Comparar',
    compareAria: 'Comparar con un escenario guardado',
    saveFirst: 'Guarda antes un escenario',
    compareEnd: '— terminar —',
    compareChoose: '— Comparar —',
    menu: 'Menú',
    menuAria: 'Más acciones',
  },
  it: {
    lang: 'Lingua',
    themeTitle: (dark: boolean) => (dark ? 'Passa al tema chiaro' : 'Passa al tema scuro'),
    preset: 'Preimpostazione',
    presetAria: 'Scegli preimpostazione',
    presetOption: '— Preimpostazione —',
    savedScenarios: 'Scenari salvati',
    share: 'Condividi link',
    save: 'Salva',
    saveTitle: 'Salva scenario',
    clearSaved: 'Elimina salvati',
    clearTitle: 'Elimina scenari salvati',
    reset: 'Ripristina',
    resetTitle: 'Ripristina valori predefiniti',
    print: 'Stampa / PDF',
    compare: '⚖ Confronta',
    compareAria: 'Confronta con uno scenario salvato',
    saveFirst: 'Salva prima uno scenario',
    compareEnd: '— termina —',
    compareChoose: '— Confronta —',
    menu: 'Menù',
    menuAria: 'Altre azioni',
  },
} as const;

/** Icon + label toolbar button (the text hides on phones via .btn-text). */
function ToolbarButton({
  icon, label, title, onClick, className, variant = 'default', color, testId,
}: {
  icon: string; label: string; title: string; onClick: () => void;
  className?: string; variant?: 'default' | 'light'; color?: string; testId?: string;
}): JSX.Element {
  return (
    <Button variant={variant} color={color} className={className} onClick={onClick} title={title} aria-label={title} data-testid={testId}>
      {icon} <span className="btn-text">{label}</span>
    </Button>
  );
}

/** Icon + label + select control shared by the preset and compare pickers. */
function ToolbarSelect({
  icon, label, value, aria, title, onChange, children,
}: {
  icon: string; label: string; value: string; aria: string;
  title?: string; onChange: (v: string) => void; children: React.ReactNode;
}): JSX.Element {
  return (
    <label className="toolbar-select-label">
      <span className="mobile-icon" aria-hidden>{icon}</span>
      <span className="btn-text">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={aria} title={title}>
        {children}
      </select>
    </label>
  );
}

/** Header toolbar: language, theme, presets, share/save/reset, options, print, compare (roadmap 5a). */
export function Toolbar({
  lang, theme, state, preset, savedNames, compareName,
  onLangChange, onToggleTheme, onPreset, onShare, onSave, onClearSaved, onReset, onStateChange, onCompare,
  onOpenWizard,
}: Props): JSX.Element {
  const t = STR[lang];
  const wizardLabel = WIZARD_STR[lang].open;
  return (
    <div className="toolbar">
      <ToolbarButton icon="🧭" label={wizardLabel} title={wizardLabel} onClick={onOpenWizard} testId="open-wizard" />
      <ToolbarSelect
        icon="🌐"
        label={t.lang}
        value={lang}
        aria={lang === 'de' ? 'Sprache wählen' : lang === 'es' ? 'Elegir idioma' : lang === 'it' ? 'Scegli lingua' : 'Choose language'}
        title={t.lang}
        onChange={(v) => onLangChange(v as Lang)}
      >
        <option value="en">English</option>
        <option value="de">Deutsch</option>
        <option value="es">Español</option>
        <option value="it">Italiano</option>
      </ToolbarSelect>
      <ActionIcon
        variant="default"
        size="lg"
        radius="xl"
        onClick={onToggleTheme}
        title={t.themeTitle(theme === 'dark')}
        aria-label="Toggle dark mode"
      >
        {theme === 'dark' ? '☀️' : '🌙'}
      </ActionIcon>
      {/* roadmap v9 C5: everything except wizard/language/theme/options
          consolidated into one ⋯ menu */}
      <Menu position="bottom-end" shadow="md" width={240} transitionProps={{ duration: 0 }}>
        <Menu.Target>
          <Button variant="default" data-testid="app-menu" aria-label={t.menuAria} title={t.menuAria}>
            ⋯ <span className="btn-text">{t.menu}</span>
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{t.preset}</Menu.Label>
          {PRESETS.map((p) => (
            <Menu.Item
              key={p.name}
              onClick={() => onPreset(p.name)}
              rightSection={preset === p.name ? '✓' : undefined}
              title={presetDescription(p, lang)}
            >
              {presetName(p, lang)}
            </Menu.Item>
          ))}
          <Menu.Divider />
          <Menu.Item onClick={onShare}>🔗 {t.share}</Menu.Item>
          <Menu.Item onClick={onSave}>💾 {t.save}</Menu.Item>
          {savedNames.length > 0 && (
            <>
              <Menu.Divider />
              <Menu.Label>{t.savedScenarios}</Menu.Label>
              {savedNames.map((n) => (
                <Menu.Item key={n} onClick={() => onCompare(n)}>⚖ {n}</Menu.Item>
              ))}
              <Menu.Item color="red" onClick={onClearSaved}>🗑 {t.clearSaved}</Menu.Item>
            </>
          )}
          <Menu.Divider />
          <Menu.Item onClick={() => window.print()}>🖨 {t.print}</Menu.Item>
          <Menu.Item color="red" onClick={onReset}>↺ {t.reset}</Menu.Item>
        </Menu.Dropdown>
      </Menu>
      <OptionsMenu state={state} onChange={onStateChange} />
    </div>
  );
}

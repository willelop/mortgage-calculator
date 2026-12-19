import React from 'react';
import { ActionIcon, Button } from '@mantine/core';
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
        aria={lang === 'de' ? 'Sprache wählen' : lang === 'es' ? 'Elegir idioma' : 'Choose language'}
        title={t.lang}
        onChange={(v) => onLangChange(v as Lang)}
      >
        <option value="en">English</option>
        <option value="de">Deutsch</option>
        <option value="es">Español</option>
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
      <ToolbarSelect icon="📋" label={t.preset} value={preset} aria={t.presetAria} onChange={onPreset}>
        <option value="">{t.presetOption}</option>
        {PRESETS.map((p) => (
          <option key={p.name} value={p.name} title={presetDescription(p, lang)}>{presetName(p, lang)}</option>
        ))}
        {savedNames.length > 0 && (
          <optgroup label={t.savedScenarios}>
            {savedNames.map((n) => (
              <option key={n} value={`__local:${n}`}>{n}</option>
            ))}
          </optgroup>
        )}
      </ToolbarSelect>
      <ToolbarButton icon="🔗" label={t.share} title={t.share} onClick={onShare} />
      <ToolbarButton icon="💾" label={t.save} title={t.saveTitle} onClick={onSave} />
      {savedNames.length > 0 && (
        <ToolbarButton icon="🗑" label={t.clearSaved} title={t.clearTitle} onClick={onClearSaved} variant="light" color="red" />
      )}
      <ToolbarButton icon="↺" label={t.reset} title={t.resetTitle} onClick={onReset} />
      <OptionsMenu state={state} onChange={onStateChange} />
      <ToolbarButton icon="🖨" label={t.print} title={t.print} onClick={() => window.print()} className="print-btn" />
      <ToolbarSelect
        icon="⚖" label={t.compare} value={compareName ?? ''} aria={t.compareAria}
        title={savedNames.length === 0 ? t.saveFirst : undefined} onChange={onCompare}
      >
        <option value="">{compareName ? t.compareEnd : t.compareChoose}</option>
        {savedNames.map((n) => (
          <option key={n} value={n}>{n}</option>
        ))}
      </ToolbarSelect>
    </div>
  );
}

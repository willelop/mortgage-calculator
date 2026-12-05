import React from 'react';
import { ActionIcon, Button } from '@mantine/core';
import { ParamState } from '../engine/params';
import { PRESETS, presetName, presetDescription } from '../engine/state-io';
import { OptionsMenu } from './OptionsMenu';

interface Props {
  lang: 'de' | 'en';
  theme: 'light' | 'dark';
  state: ParamState;
  preset: string;
  savedNames: string[];
  compareName: string | null;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onPreset: (name: string) => void;
  onShare: () => void;
  onSave: () => void;
  onClearSaved: () => void;
  onReset: () => void;
  onStateChange: (s: ParamState) => void;
  onCompare: (name: string) => void;
}

const STR = {
  de: {
    switchToEn: 'Switch to English',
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
    switchToEn: 'Zu Deutsch wechseln',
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
} as const;

/** Header toolbar: language, theme, presets, share/save/reset, options, print, compare (roadmap 5a). */
export function Toolbar({
  lang, theme, state, preset, savedNames, compareName,
  onToggleLang, onToggleTheme, onPreset, onShare, onSave, onClearSaved, onReset, onStateChange, onCompare,
}: Props): JSX.Element {
  const de = lang === 'de';
  const t = STR[lang];
  return (
    <div className="toolbar">
      <ActionIcon
        variant="default"
        size="lg"
        radius="xl"
        onClick={onToggleLang}
        title={t.switchToEn}
        aria-label={t.switchToEn}
      >
        {de ? '🇬🇧' : '🇩🇪'}
      </ActionIcon>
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
      <label className="toolbar-select-label">
        <span className="mobile-icon" aria-hidden>📋</span>
        <span className="btn-text">{t.preset}</span>
        <select
          value={preset}
          onChange={(e) => onPreset(e.target.value)}
          aria-label={t.presetAria}
        >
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
        </select>
      </label>
      <Button variant="default" onClick={onShare} title={t.share} aria-label={t.share}>
        🔗 <span className="btn-text">{t.share}</span>
      </Button>
      <Button variant="default" onClick={onSave} title={t.saveTitle} aria-label={t.saveTitle}>
        💾 <span className="btn-text">{t.save}</span>
      </Button>
      {savedNames.length > 0 && (
        <Button variant="light" color="red" title={t.clearTitle} aria-label={t.clearTitle} onClick={onClearSaved}>
          🗑 <span className="btn-text">{t.clearSaved}</span>
        </Button>
      )}
      <Button variant="default" onClick={onReset} title={t.resetTitle} aria-label={t.resetTitle}>
        ↺ <span className="btn-text">{t.reset}</span>
      </Button>
      <OptionsMenu state={state} onChange={onStateChange} />
      <Button variant="default" className="print-btn" onClick={() => window.print()} title={t.print} aria-label={t.print}>
        🖨 <span className="btn-text">{t.print}</span>
      </Button>
      <label className="toolbar-select-label">
        <span className="mobile-icon" aria-hidden>⚖</span>
        <span className="btn-text">{t.compare}</span>
        <select
          value={compareName ?? ''}
          onChange={(e) => onCompare(e.target.value)}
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
  );
}

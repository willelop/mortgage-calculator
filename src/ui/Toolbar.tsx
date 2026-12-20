import React from 'react';
import { ActionIcon } from '@mantine/core';
import { ParamState } from '../engine/params';
import { Lang } from '../i18n';
import { OptionsMenu } from './OptionsMenu';
import { AppMenu } from './AppMenu';
import { WIZARD_STR } from './Wizard';
import { Button } from '@mantine/core';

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
  },
  en: {
    lang: 'Language',
    themeTitle: (dark: boolean) => (dark ? 'Switch to light theme' : 'Switch to dark theme'),
  },
  es: {
    lang: 'Idioma',
    themeTitle: (dark: boolean) => (dark ? 'Cambiar al tema claro' : 'Cambiar al tema oscuro'),
  },
} as const;

/** Slim header toolbar (roadmap v9 live single-flow): wizard, language, theme,
 *  options, and a single ⋯ overflow menu for everything else. */
export function Toolbar({
  lang, theme, state, preset, savedNames, compareName,
  onLangChange, onToggleTheme, onPreset, onShare, onSave, onClearSaved, onReset, onStateChange, onCompare,
  onOpenWizard,
}: Props): JSX.Element {
  const t = STR[lang];
  const wizardLabel = WIZARD_STR[lang].open;
  return (
    <div className="toolbar">
      <Button
        variant="default"
        onClick={onOpenWizard}
        title={wizardLabel}
        aria-label={wizardLabel}
        data-testid="open-wizard"
      >
        🧭 <span className="btn-text">{wizardLabel}</span>
      </Button>
      <label className="toolbar-select-label">
        <span className="mobile-icon" aria-hidden>🌐</span>
        <span className="btn-text">{t.lang}</span>
        <select
          value={lang}
          onChange={(e) => onLangChange(e.target.value as Lang)}
          aria-label={lang === 'de' ? 'Sprache wählen' : lang === 'es' ? 'Elegir idioma' : 'Choose language'}
          title={t.lang}
        >
          <option value="en">English</option>
          <option value="de">Deutsch</option>
          <option value="es">Español</option>
        </select>
      </label>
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
      <OptionsMenu state={state} onChange={onStateChange} />
      <AppMenu
        lang={lang}
        preset={preset}
        savedNames={savedNames}
        compareName={compareName}
        onPreset={onPreset}
        onShare={onShare}
        onSave={onSave}
        onClearSaved={onClearSaved}
        onReset={onReset}
        onCompare={onCompare}
      />
    </div>
  );
}

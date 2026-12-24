import React, { useEffect, useState } from 'react';
import { Popover, Checkbox, Button, SegmentedControl } from '@mantine/core';
import {
  PARAM_DEFS, MAIN_GROUPS, GROUP_ICONS, defVisible, paramIsOn, setParamOn,
  applyFeatureProfile, currentProfile, FEATURE_PROFILES, ProfileKey,
  ParamDef, ParamState, groupLabel, labelOf,
} from '../engine/params';
import { Lang, useLang } from '../i18n';
import { ParamLabelBits } from './ParamRow';

interface Props {
  state: ParamState;
  onChange: (next: ParamState) => void;
}

const T: Record<Lang, {
  menu: string; menuTitle: string; head: string; close: string;
  enableAria: (l: string) => string; on: string; off: string;
}> = {
  de: {
    menu: 'Optionen',
    menuTitle: 'Merkmale ein- oder ausschalten',
    head: '⚙️ Merkmale ein / aus',
    close: 'Optionen schließen',
    enableAria: (l) => `${l} aktivieren`,
    on: 'ein',
    off: 'aus',
  },
  en: {
    menu: 'Options',
    menuTitle: 'Enable or disable features',
    head: '⚙️ Features on / off',
    close: 'Close options',
    enableAria: (l) => `Enable ${l}`,
    on: 'on',
    off: 'off',
  },
  es: {
    menu: 'Opciones',
    menuTitle: 'Activar o desactivar características',
    head: '⚙️ Características sí / no',
    close: 'Cerrar opciones',
    enableAria: (l) => `Activar ${l}`,
    on: 'sí',
    off: 'no',
  },
  it: {
    menu: 'Opzioni',
    menuTitle: 'Attivare o disattivare le funzioni',
    head: '⚙️ Funzioni sì / no',
    close: 'Chiudi opzioni',
    enableAria: (l) => `Attiva ${l}`,
    on: 'sì',
    off: 'no',
  },
};

/**
 * Toolbar menu holding every enable/disable control in one place.
 * Values stay in the parameter groups; this is solely on/off.
 */
export function OptionsMenu({ state, onChange }: Props): JSX.Element {
  const [open, setOpen] = useState(false);
  const lang = useLang();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const defs = MAIN_GROUPS.flatMap((g) =>
    PARAM_DEFS.filter(
      (d) =>
        d.group === g &&
        (d.toggleable !== false || d.kind === 'switch') &&
        defVisible(d, state.values),
    ),
  );

  const isEnabled = (d: ParamDef) => paramIsOn(state, d);

  const toggle = (d: ParamDef, checked: boolean) => {
    onChange(setParamOn(state, d, checked));
  };

  return (
    <div className="opt-menu">
      <Popover width={450} position="bottom-end" withinPortal={false} trapFocus={false}>
        <Popover.Target>
          <Button
            variant="default"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-haspopup="menu"
            title={T[lang].menuTitle}
          >
            ⚙️ {T[lang].menu} ({defs.filter((d) => isEnabled(d)).length}/{defs.length})
          </Button>
        </Popover.Target>
        {open && (
          <>
            <div className="opt-backdrop" onClick={() => setOpen(false)} />
            <Popover.Dropdown className="opt-panel" role="menu">
              <div className="opt-panel-head">
                <strong>{T[lang].head}</strong>
                <button
                  type="button"
                  className="opt-close"
                  onClick={() => setOpen(false)}
                  aria-label={T[lang].close}
                >
                  ✕
                </button>
              </div>
              {/* Feature profile (roadmap v6 1a): one select applies a whole on/off set. */}
              <SegmentedControl
                fullWidth
                size="xs"
                aria-label={lang === 'de' ? 'Merkmale-Profil wählen' : lang === 'it' ? 'Scegli profilo delle funzioni' : 'Choose feature profile'}
                value={currentProfile(state)}
                onChange={(k) => onChange(applyFeatureProfile(state, k as ProfileKey))}
                data={[
                  ...FEATURE_PROFILES.map((p) => ({
                    value: p.key,
                    label: `${p.icon} ${lang === 'de' ? p.labelDe : p.label}`,
                  })),
                  ...(currentProfile(state) === 'custom'
                    ? [{
                        value: 'custom' as const,
                        disabled: true,
                        label: lang === 'de' ? '✳️ Individuell' : lang === 'es' || lang === 'it' ? '✳️ Personalizado' : '✳️ Custom',
                      }]
                    : []),
                ]}
              />
              {MAIN_GROUPS.map((g) => {
                const gdefs = defs.filter((d) => d.group === g);
                if (gdefs.length === 0) return null;
                return (
                  <div key={g} className="opt-group">
                    <h3>{GROUP_ICONS[g]} {groupLabel(g, lang)}</h3>
                    {gdefs.map((d) => (
                      <label key={d.key} className="opt-item">
                        <Checkbox
                          className="toggle"
                          checked={isEnabled(d)}
                          onChange={(e) => toggle(d, e.currentTarget.checked)}
                          aria-label={
                            d.kind === 'switch'
                              ? labelOf(d, lang)
                              : T[lang].enableAria(labelOf(d, lang))
                          }
                        />
                        <ParamLabelBits def={d} lang={lang} />
                        <span className="unit">{isEnabled(d) ? T[lang].on : T[lang].off}</span>
                      </label>
                    ))}
                  </div>
                );
              })}
            </Popover.Dropdown>
          </>
        )}
      </Popover>
    </div>
  );
}

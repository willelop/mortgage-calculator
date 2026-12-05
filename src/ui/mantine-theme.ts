import { MantineThemeOverride } from '@mantine/core';

/**
 * Mantine theme: "Modern sleek" — neutral, restrained, precise.
 * Emerald primary accent matching `--accent` in src/styles.css.
 */
export const mantineTheme: MantineThemeOverride = {
  colors: {
    brand: [
      '#edf8f2',
      '#d5efe0',
      '#addfc3',
      '#81cda4',
      '#58bc86',
      '#35a971',
      '#28915f',
      '#1f744b',
      '#175c3b',
      '#10442c',
    ],
  },
  primaryColor: 'brand',
  primaryShade: { light: 7, dark: 5 },
  defaultRadius: 'md',
  radius: { xs: '4px', sm: '6px', md: '8px', lg: '12px', xl: '16px' },
  fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
  headings: {
    fontFamily: "'Inter', 'Segoe UI', system-ui, -apple-system, sans-serif",
    fontWeight: '600',
  },
  defaultGradient: { from: '#28915f', to: '#175c3b', deg: 180 },
};

/**
 * Resolución y materialización del tema.
 *
 * Único punto donde los tokens se convierten en CSS custom properties: lo
 * consumen los players del tótem (interactive, signage-loop, menu-board) y los
 * previews del CMS, siempre sobre el mismo pipeline CSS vars → `@theme` de
 * Tailwind (src/index.css).
 *
 * Precedencia: preset asignado a la pantalla (`screen.themeId`) > tokens
 * "custom" del perfil de contenido (editables en el CMS).
 */
import type React from 'react';
import type { DesignTokens, Screen, ThemeTokens } from '../types/models';
import { getThemePreset } from './presets';

/** Completa unos DesignTokens básicos con los campos extendidos por defecto. */
export function extendTokens(tokens: DesignTokens | ThemeTokens): ThemeTokens {
  return {
    headingFontFamily: tokens.fontFamily,
    textMuted: '#6B7280',
    overlayColor: '#000000',
    overlayOpacity: 0.4,
    ...tokens,
  };
}

/**
 * Tokens efectivos de una pantalla: su preset si tiene uno asignado; si no
 * (o si es 'custom'), los tokens del perfil de contenido.
 */
export function resolveTheme(
  screen: Screen | null | undefined,
  profileTokens: DesignTokens,
): ThemeTokens {
  const preset = getThemePreset(screen?.themeId);
  return preset ? preset.tokens : extendTokens(profileTokens);
}

export function themeToCssVars(tokens: DesignTokens | ThemeTokens): React.CSSProperties {
  const full = extendTokens(tokens);
  return {
    '--primary-color': full.primaryColor,
    '--accent-color': full.accentColor,
    '--bg-color': full.bgBase,
    '--bg-surface': full.bgSurface,
    '--text-primary': full.textMain,
    '--text-muted': full.textMuted,
    '--border-radius': full.borderRadius,
    '--heading-font': full.headingFontFamily,
    '--overlay-color': full.overlayColor,
    '--overlay-opacity': String(full.overlayOpacity),
    fontFamily: full.fontFamily,
  } as React.CSSProperties;
}

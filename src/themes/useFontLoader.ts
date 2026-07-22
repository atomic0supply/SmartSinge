/**
 * Inyección dinámica de las hojas de estilo de Google Fonts de un preset.
 *
 * Las hojas ya cargadas no se retiran (las fuentes quedan cacheadas y así se
 * evita FOUT al alternar temas); solo se añaden las que falten. Los presets
 * declaran `display=swap` en sus URLs para que el texto sea visible mientras
 * carga la fuente.
 */
import { useEffect } from 'react';
import { THEME_PRESETS, getThemePreset } from './presets';

const LOADED_ATTR = 'data-lumen-font';

function ensureStylesheet(href: string): void {
  const existing = document.head.querySelector(`link[${LOADED_ATTR}][href="${href}"]`);
  if (existing) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.setAttribute(LOADED_ATTR, 'true');
  document.head.appendChild(link);
}

/** Carga las fuentes del preset asignado (no hace nada con 'custom'). */
export function useFontLoader(themeId: string | undefined | null): void {
  useEffect(() => {
    const preset = getThemePreset(themeId);
    if (!preset) return;
    preset.fontImports.forEach(ensureStylesheet);
  }, [themeId]);
}

/** Carga las fuentes de TODOS los presets (para la galería del CMS). */
export function useAllThemeFonts(): void {
  useEffect(() => {
    THEME_PRESETS.forEach((preset) => preset.fontImports.forEach(ensureStylesheet));
  }, []);
}

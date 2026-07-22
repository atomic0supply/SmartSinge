/**
 * Presets de tema de LUMEN — producto propio, versionado con la app (no en
 * Firestore). Cada pantalla elige uno por `themeId`; 'custom' significa "usar
 * los tokens del perfil de contenido" (editables en el CMS).
 *
 * Los seis presets están pensados para el mercado de Mallorca: hoteles de
 * costa, cellers, boutique/fine dining, beach clubs, comercio urbano y
 * hoteles familiares/spa.
 */
import type { ThemePreset } from '../types/models';

export const CUSTOM_THEME_ID = 'custom';

const GF = 'https://fonts.googleapis.com/css2?family=';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'mediterraneo',
    name: 'Mediterráneo',
    description: 'Azul profundo, dorado y crema. Hoteles clásicos de costa.',
    tokens: {
      primaryColor: '#1B4E6B',
      accentColor: '#E8B44F',
      bgBase: '#F7F4EC',
      bgSurface: '#FFFFFF',
      textMain: '#1E2A32',
      textMuted: '#5C6B75',
      borderRadius: '24px',
      fontFamily: '"Montserrat", sans-serif',
      headingFontFamily: '"Playfair Display", serif',
      overlayColor: '#0B2635',
      overlayOpacity: 0.45,
    },
    fontImports: [
      `${GF}Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Montserrat:wght@300;400;500;600;700&display=swap`,
    ],
  },
  {
    id: 'terracota',
    name: 'Terracota',
    description: 'Teja, ocre y hueso. Restaurante mallorquín, celler.',
    tokens: {
      primaryColor: '#B0563B',
      accentColor: '#DDA15E',
      bgBase: '#FDF6EE',
      bgSurface: '#FFFFFF',
      textMain: '#3A2E28',
      textMuted: '#7A6A5F',
      borderRadius: '16px',
      fontFamily: '"Nunito Sans", sans-serif',
      headingFontFamily: '"Lora", serif',
      overlayColor: '#2B1D16',
      overlayOpacity: 0.45,
    },
    fontImports: [
      `${GF}Lora:wght@400;500;600;700&family=Nunito+Sans:wght@300;400;600;700&display=swap`,
    ],
  },
  {
    id: 'boutique',
    name: 'Boutique',
    description: 'Oro sobre negro, marfil. Hotel boutique y fine dining.',
    tokens: {
      primaryColor: '#C9A227',
      accentColor: '#8C7A3F',
      bgBase: '#14110F',
      bgSurface: '#1E1A17',
      textMain: '#F5EFE0',
      textMuted: '#A99F8C',
      borderRadius: '8px',
      fontFamily: '"Montserrat", sans-serif',
      headingFontFamily: '"Cormorant Garamond", serif',
      overlayColor: '#000000',
      overlayOpacity: 0.6,
    },
    fontImports: [
      `${GF}Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Montserrat:wght@300;400;500;600&display=swap`,
    ],
  },
  {
    id: 'beachclub',
    name: 'Beach Club',
    description: 'Coral y turquesa, tipografía rotunda. Beach clubs y chiringuitos.',
    tokens: {
      primaryColor: '#FF5D73',
      accentColor: '#2EC4B6',
      bgBase: '#FFF8F0',
      bgSurface: '#FFFFFF',
      textMain: '#232323',
      textMuted: '#6E6E6E',
      borderRadius: '32px',
      fontFamily: '"Montserrat", sans-serif',
      headingFontFamily: '"Montserrat", sans-serif',
      overlayColor: '#1A0A10',
      overlayOpacity: 0.35,
    },
    fontImports: [
      `${GF}Montserrat:wght@400;600;800;900&display=swap`,
    ],
  },
  {
    id: 'slate',
    name: 'Slate',
    description: 'Gris pizarra y azul cielo sobre fondo oscuro. Comercio urbano.',
    tokens: {
      primaryColor: '#94A3B8',
      accentColor: '#38BDF8',
      bgBase: '#0F172A',
      bgSurface: '#1E293B',
      textMain: '#E2E8F0',
      textMuted: '#94A3B8',
      borderRadius: '12px',
      fontFamily: '"Inter", sans-serif',
      headingFontFamily: '"Inter", sans-serif',
      overlayColor: '#020617',
      overlayOpacity: 0.55,
    },
    fontImports: [
      `${GF}Inter:wght@300;400;500;600;700;800&display=swap`,
    ],
  },
  {
    id: 'cala',
    name: 'Cala',
    description: 'Turquesa y arena, redondeado y amable. Hotel familiar, spa.',
    tokens: {
      primaryColor: '#0FA3B1',
      accentColor: '#EDDEA4',
      bgBase: '#F9FBFB',
      bgSurface: '#FFFFFF',
      textMain: '#143642',
      textMuted: '#5C7A85',
      borderRadius: '28px',
      fontFamily: '"Nunito", sans-serif',
      headingFontFamily: '"Nunito", sans-serif',
      overlayColor: '#0A2A33',
      overlayOpacity: 0.4,
    },
    fontImports: [
      `${GF}Nunito:wght@300;400;600;700;800&display=swap`,
    ],
  },
];

export function getThemePreset(themeId: string | undefined | null): ThemePreset | null {
  if (!themeId || themeId === CUSTOM_THEME_ID) return null;
  return THEME_PRESETS.find((p) => p.id === themeId) ?? null;
}

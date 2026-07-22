/**
 * Modelos de dominio de LUMEN / SmartSinge.
 *
 * Única fuente de verdad de los tipos que viajan entre Firestore, el CMS y los
 * players del tótem. `AppContext` los re-exporta para mantener compatibilidad
 * con los imports existentes.
 */
import type React from 'react';

// ---------------------------------------------------------------------------
// Primitivos compartidos
// ---------------------------------------------------------------------------

/** Franja horaria usada por promos y slides. `all` = siempre visible. */
export type TimeSlot = 'morning' | 'afternoon' | 'night' | 'all';

export type WeatherCondition = 'sunny' | 'rainy' | 'cloudy';

/** Contexto meteorológico de una promo. `any` = indiferente al clima. */
export type WeatherContext = WeatherCondition | 'any';

export type Lang = 'es' | 'en' | 'de';

// ---------------------------------------------------------------------------
// Contenido del perfil (documentos profiles/{profileId}/slices/*)
// ---------------------------------------------------------------------------

export interface DesignTokens {
  primaryColor: string;
  accentColor: string;
  bgBase: string;
  bgSurface: string;
  textMain: string;
  borderRadius: string;
  fontFamily: string;
}

export interface Promo {
  id: string;
  title: string;
  timeSlot: TimeSlot;
  weatherContext: WeatherContext;
  imageUrl: string;
  active: boolean;
}

export interface ActivityEvent {
  id: string;
  title: string;
  time: string;
  date: string; // YYYY-MM-DD format for calendar
  type: string;
  location: string;
}

export interface BannerTranslations {
  es: string;
  en: string;
  de: string;
}

export interface HotelLocation {
  name: string;
  zipCode: string;
  coordinates: string;
  airportCode: string;
  /** Código INE de 5 dígitos del municipio, para el clima AEMET ('07040' = Palma). */
  municipioCode?: string;
}

export interface ScreensaverMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
}

export interface HotelInfo {
  description: string;
  logoUrl: string;
  totemBgUrl: string;
  heroImageUrl: string;
  screensaverMedia: ScreensaverMedia[];
}

export interface Facility {
  id: string;
  title: string;
  description: string;
  imageUrl: string;
  schedule: string;
}

export interface PointOfInterest {
  id: string;
  name: string;
  description: string;
  type: string;
  lat: number;
  lng: number;
}

export interface EnvironmentConfig {
  mapCenter: [number, number];
  mapZoom: number;
  mapColor?: string;
  pois: PointOfInterest[];
}

export interface SustainabilityMetric {
  id: string;
  title: string;
  value: string;
  icon: string;
}

export interface SustainabilityConfig {
  title: string;
  description: string;
  metrics: SustainabilityMetric[];
}

/** Estado completo de un perfil de contenido (los 4 slices juntos). */
export interface AppState {
  tokens: DesignTokens;
  promos: Promo[];
  agenda: ActivityEvent[];
  activeBanner: BannerTranslations | null;
  hotelLocation: HotelLocation;
  hotelInfo: HotelInfo;
  facilities: Facility[];
  environment: EnvironmentConfig;
  sustainability: SustainabilityConfig;
  simulatedWeather: 'auto' | WeatherCondition;
}

// ---------------------------------------------------------------------------
// Temas (presets en código, src/themes/presets.ts)
// ---------------------------------------------------------------------------

/** Tokens extendidos de tema: los 7 básicos + tipografía de títulos y overlays. */
export interface ThemeTokens extends DesignTokens {
  headingFontFamily: string;
  textMuted: string;
  /** Color del velo sobre la imagen de fondo (la opacidad va aparte). */
  overlayColor: string;
  overlayOpacity: number;
}

export interface ThemePreset {
  id: string;
  /** Nombre comercial mostrado en la galería del CMS. */
  name: string;
  description: string;
  tokens: ThemeTokens;
  assets?: {
    backgroundUrl?: string;
    patternUrl?: string;
  };
  /** Hojas de estilo de Google Fonts a inyectar al activar el preset. */
  fontImports: string[];
}

// ---------------------------------------------------------------------------
// Organizaciones (hoteles/negocios) y cuentas con roles
// ---------------------------------------------------------------------------

/**
 * Un hotel/negocio cliente. Convención: su perfil de contenido usa el MISMO
 * id (`profiles/{orgId}`), lo que simplifica las reglas de seguridad.
 * El org `default` es la instalación original single-tenant.
 */
export interface Org {
  id: string;
  name: string;
  createdAt: string;
}

/** Roles de un empleado del hotel; mapean 1:1 a secciones del CMS. */
export const ORG_ROLES = ['marketing', 'animation', 'cocina', 'entorno', 'pantallas'] as const;
export type OrgRole = (typeof ORG_ROLES)[number];

export const ORG_ROLE_LABELS: Record<OrgRole, string> = {
  marketing: 'Marketing (diseño, promos, playlists)',
  animation: 'Animación (agenda, avisos)',
  cocina: 'Cocina (cartas)',
  entorno: 'Entorno (mapa, sostenibilidad)',
  pantallas: 'Pantallas (totems)',
};

/**
 * Acceso de un usuario a un org (documento `users/{uid}`, espejo de los
 * custom claims `{ orgId, roles }` que escribe la function setUserAccess).
 */
export interface UserAccess {
  uid: string;
  email: string;
  displayName?: string;
  orgId: string;
  roles: OrgRole[];
  createdAt: string;
}

// ---------------------------------------------------------------------------
// Pantallas y emparejamiento (colecciones screens / pairingCodes)
// ---------------------------------------------------------------------------

export type ScreenMode = 'interactive' | 'signage-loop' | 'menu-board';
export type Orientation = 'portrait' | 'landscape';

export interface Screen {
  id: string;
  /** Reservado para multi-cliente; siempre 'default' por ahora. */
  orgId: string;
  /** Nombre interno visible en el CMS: "Tótem Lobby", "Carta Terraza"… */
  name: string;
  mode: ScreenMode;
  orientation: Orientation;
  /** Preset de tema; 'custom' = usa los tokens del perfil de contenido. */
  themeId: string;
  /** Perfil de contenido CMS que alimenta esta pantalla. */
  profileId: string;
  /** Playlist a reproducir en modo signage-loop. */
  playlistId?: string;
  /** Programación de cartas por franjas en modo menu-board. */
  menuSchedule?: MenuSchedule;
  pairedAt?: string;
  /** Último heartbeat del dispositivo (ISO); ~5 min de cadencia. */
  lastSeenAt?: string;
  createdAt: string;
}

export interface PairingCode {
  /** 6 caracteres A-Z0-9; es el id del documento y el único secreto. */
  code: string;
  screenId: string;
  createdAt: string;
  /** Caduca a las 24h de su creación. */
  expiresAt: string;
}

// ---------------------------------------------------------------------------
// Signage-loop (colección playlists) — totems de animación
// ---------------------------------------------------------------------------

export type SlideTransition = 'fade' | 'slide' | 'zoom' | 'kenburns';

export type SlideType = 'image' | 'video' | 'promo' | 'agenda' | 'weather-clock' | 'menu-summary';

/**
 * Slide de una playlist. Modelo plano (campos opcionales según `type`) para
 * que los formularios del CMS y el merge de Firestore sean sencillos.
 */
export interface Slide {
  id: string;
  type: SlideType;
  timeSlot: TimeSlot;
  /** Segundos en pantalla; los vídeos duran lo que dura el vídeo. */
  durationSec: number;
  /** URL del medio (tipos image/video). */
  url?: string;
  /** Solo video: silenciado (obligatorio para autoplay en kiosk). */
  muted?: boolean;
  /** Solo image: efecto ken-burns (zoom lento). */
  kenburns?: boolean;
  /** Solo promo: id de la promo del perfil a renderizar. */
  promoId?: string;
  /** Solo menu-summary: id de la carta a resumir. */
  menuId?: string;
}

export interface Playlist {
  id: string;
  orgId: string;
  name: string;
  /** Perfil del que salen los datos de las slides de plantilla (promos, agenda…). */
  profileId: string;
  slides: Slide[];
  transition: SlideTransition;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// Cartas de restaurante (colección menus) — modo menu-board
// ---------------------------------------------------------------------------

/** Texto en los tres idiomas del tótem. */
export interface LocalizedText {
  es: string;
  en: string;
  de: string;
}

/** Los 14 alérgenos de declaración obligatoria en la UE (Reglamento 1169/2011). */
export const EU_ALLERGENS = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soy',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame',
  'sulphites',
  'lupin',
  'molluscs',
] as const;

export type Allergen = (typeof EU_ALLERGENS)[number];

export type MenuTag = 'vegan' | 'vegetarian' | 'gluten-free' | 'spicy' | 'house-special';

export interface MenuItem {
  id: string;
  name: LocalizedText;
  description?: LocalizedText;
  /** Precio en céntimos para evitar aritmética con floats. */
  price: number;
  /** Sufijo opcional: "/kg", "copa", "ración"… */
  priceSuffix?: string;
  allergens: Allergen[];
  tags: MenuTag[];
  imageUrl?: string;
  /** El camarero lo apaga cuando se agota; el tótem lo oculta al instante. */
  available: boolean;
}

export interface MenuCategory {
  id: string;
  name: LocalizedText;
  items: MenuItem[];
}

export interface MenuDailyCourse {
  label: LocalizedText;
  options: LocalizedText[];
}

/** Menú del día con precio cerrado. */
export interface MenuDaily {
  title: LocalizedText;
  price: number;
  courses: MenuDailyCourse[];
  /** YYYY-MM-DD; si no coincide con hoy, no se muestra. Vacío = siempre. */
  validDate?: string;
}

export interface Menu {
  id: string;
  orgId: string;
  /** Nombre interno: "Carta cena", "Menú mediodía"… */
  name: string;
  currency: 'EUR';
  categories: MenuCategory[];
  daily?: MenuDaily;
  updatedAt: string;
}

/** Franja "HH:MM"–"HH:MM" → carta a mostrar (embebido en Screen). */
export interface MenuScheduleEntry {
  menuId: string;
  from: string;
  to: string;
}

export interface MenuSchedule {
  entries: MenuScheduleEntry[];
  /** Carta por defecto fuera de todas las franjas. */
  fallbackMenuId?: string;
}

// ---------------------------------------------------------------------------
// Helpers de tipo
// ---------------------------------------------------------------------------

/** Estilo inline con CSS custom properties (React no tipa las vars `--*`). */
export type CssVarStyle = React.CSSProperties & Record<`--${string}`, string>;

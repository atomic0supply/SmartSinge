import React, { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { subscribeCms, writeSlice, extractSlice, DEFAULT_PROFILE_ID, type SliceKey } from '../services/cms';
import type {
  AppState,
  ActivityEvent,
  BannerTranslations,
  DesignTokens,
  EnvironmentConfig,
  Facility,
  HotelInfo,
  HotelLocation,
  Promo,
  SustainabilityConfig,
  WeatherCondition,
} from '../types/models';

// Re-export de los modelos para no romper los imports existentes
// (los tipos viven ahora en src/types/models.ts).
export type {
  AppState,
  ActivityEvent,
  BannerTranslations,
  DesignTokens,
  EnvironmentConfig,
  Facility,
  HotelInfo,
  HotelLocation,
  PointOfInterest,
  Promo,
  ScreensaverMedia,
  SustainabilityConfig,
  SustainabilityMetric,
} from '../types/models';

/** Estado de sincronización con Firestore, para mostrar un indicador "Guardando…/Guardado". */
export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

interface AppContextType {
  state: AppState;
  updateTokens: (tokens: Partial<DesignTokens>) => void;
  updateAgenda: (agenda: ActivityEvent[]) => void;
  setActiveBanner: (banner: BannerTranslations | null) => void;
  updatePromos: (promos: Promo[]) => void;
  updateLocation: (location: Partial<HotelLocation>) => void;
  updateHotelInfo: (info: Partial<HotelInfo>) => void;
  updateFacilities: (facilities: Facility[]) => void;
  updateEnvironment: (env: Partial<EnvironmentConfig>) => void;
  updateSustainability: (sus: Partial<SustainabilityConfig>) => void;
  updateSimulatedWeather: (weather: 'auto' | WeatherCondition) => void;
  /** Estado del autosave hacia Firestore. */
  syncStatus: SyncStatus;
  /** true una vez recibido el primer snapshot de Firestore. */
  isRemoteLoaded: boolean;
  /** Perfil de contenido al que está conectado este provider. */
  profileId: string;
}

const getTodayDate = () => new Date().toISOString().split('T')[0];

const defaultState: AppState = {
  tokens: {
    primaryColor: '#5A5A40',
    accentColor: '#C2A888',
    bgBase: '#F8F5F2',
    bgSurface: '#FDFCFB',
    textMain: '#2D2926',
    borderRadius: '24px',
    fontFamily: '"Playfair Display", serif',
  },
  promos: [
    { id: '1', title: 'Desayuno Buffet', timeSlot: 'morning', weatherContext: 'any', imageUrl: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&q=80', active: true },
    { id: '2', title: 'Spa 2x1', timeSlot: 'all', weatherContext: 'rainy', imageUrl: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?w=800&q=80', active: true },
    { id: '3', title: 'Cena Degustación', timeSlot: 'night', weatherContext: 'any', imageUrl: 'https://images.unsplash.com/photo-1414235077428-338988a2e8c0?w=800&q=80', active: true },
    { id: '4', title: 'Sol y Piscina - Cócteles 2x1', timeSlot: 'afternoon', weatherContext: 'sunny', imageUrl: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800&q=80', active: true },
  ],
  agenda: [
    { id: '1', title: 'Yoga Matinal', time: '08:00', date: getTodayDate(), type: 'Deporte', location: 'Piscina' },
    { id: '2', title: 'Kids Club', time: '10:00', date: getTodayDate(), type: 'Niños', location: 'Miniclub' },
    { id: '3', title: 'Música en Vivo', time: '20:00', date: getTodayDate(), type: 'Entretenimiento', location: 'Lobby Bar' },
  ],
  activeBanner: null,
  hotelLocation: {
    name: 'Grand Horizon Resort',
    zipCode: '07015',
    coordinates: '39.5696,-2.6502',
    airportCode: 'PMI',
    municipioCode: '07040'
  },
  hotelInfo: {
    description: 'Experimente el lujo en estado puro. Nuestro resort ofrece experiencias inolvidables, combinando vistas espectaculares con un servicio de clase mundial para que sus vacaciones sean simplemente perfectas.',
    logoUrl: 'H',
    totemBgUrl: 'https://images.unsplash.com/photo-1522798514-97ceb8c4f1c8?w=1080&q=80',
    heroImageUrl: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=800&q=80',
    screensaverMedia: [
      { id: '1', type: 'video', url: 'https://cdn.coverr.co/videos/coverr-waves-crashing-on-the-beach-6169/1080p.mp4' },
      { id: '2', type: 'image', url: 'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&q=80&w=1080' }
    ]
  },
  facilities: [
    { id: '1', title: 'Piscinas Infinity', description: 'Disfrute de nuestras dos piscinas panorámicas con vistas al mar mediterráneo.', imageUrl: 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?w=800&q=80', schedule: '08:00 - 20:00' },
    { id: '2', title: 'Spa & Wellness', description: 'Renueve cuerpo y mente con nuestros tratamientos exclusivos y circuito de hidroterapia.', imageUrl: 'https://images.unsplash.com/photo-1540555700885-0b44b62db415?w=800&q=80', schedule: '10:00 - 21:00' },
    { id: '3', title: 'Centro Gastronómico', description: '3 restaurantes temáticos y 2 bares con la mejor selección de cócteles.', imageUrl: 'https://images.unsplash.com/photo-1414235077428-338988a2e8c0?w=800&q=80', schedule: '07:30 - 23:30' }
  ],
  environment: {
    mapCenter: [39.5696, -2.6502],
    mapZoom: 13,
    mapColor: 'light_all',
    pois: [
      { id: '1', name: 'Playa Cala Mayor', description: 'Playa de arena dorada a 5 mins', type: 'beach', lat: 39.552, lng: 2.605 },
      { id: '2', name: 'Castillo de Bellver', description: 'Castillo histórico con vistas pano', type: 'monument', lat: 39.563, lng: 2.620 }
    ]
  },
  sustainability: {
    title: 'Nuestro Compromiso Verde',
    description: 'En Grand Horizon nos enorgullece liderar iniciativas sostenibles que protegen nuestro maravilloso entorno.',
    metrics: [
      { id: '1', title: 'Plástico de 1 solo uso', value: '0%', icon: 'recycle' },
      { id: '2', title: 'Energía Solar Generada', value: '450 MWh', icon: 'sun' },
      { id: '3', title: 'Ahorro de Agua', value: '30%', icon: 'droplet' }
    ]
  },
  simulatedWeather: 'auto'
};

const AppContext = createContext<AppContextType | undefined>(undefined);

/** Espera tras la última edición antes de persistir un slice en Firestore. */
const SAVE_DEBOUNCE_MS = 700;

/** Aplica sobre el estado los campos recibidos de un documento remoto. */
function applyRemoteData(prev: AppState, data: Partial<AppState>): AppState {
  const next: AppState = { ...prev };
  for (const key of Object.keys(data) as (keyof AppState)[]) {
    const value = data[key];
    if (value !== undefined) {
      (next as Record<keyof AppState, unknown>)[key] = value;
    }
  }
  return next;
}

interface AppProviderProps {
  children: React.ReactNode;
  /** Perfil de contenido a cargar; por defecto el de la instalación única. */
  profileId?: string;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children, profileId = DEFAULT_PROFILE_ID }) => {
  const [state, setState] = useState<AppState>(defaultState);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [isRemoteLoaded, setIsRemoteLoaded] = useState(false);

  // Estado actual accesible desde los flushes diferidos sin recrear callbacks.
  const stateRef = useRef(state);
  stateRef.current = state;

  // El perfil activo, accesible desde los flushes diferidos.
  const profileIdRef = useRef(profileId);
  profileIdRef.current = profileId;

  // Un temporizador de debounce por slice.
  const timers = useRef<Partial<Record<SliceKey, ReturnType<typeof setTimeout>>>>({});

  // --- Lectura en tiempo real desde Firestore -----------------------------
  useEffect(() => {
    // Al cambiar de perfil se parte de los defaults para no arrastrar datos
    // del perfil anterior en campos que el nuevo no tenga guardados.
    setState(defaultState);
    setIsRemoteLoaded(false);
    const unsubscribe = subscribeCms(profileId, ({ slice: _slice, data, hasPendingWrites }) => {
      setIsRemoteLoaded(true);
      // Ignora los ecos de nuestras propias escrituras optimistas aún sin
      // confirmar: el estado local ya contiene ese valor.
      if (hasPendingWrites) return;
      setState((prev) => applyRemoteData(prev, data));
    });
    return unsubscribe;
  }, [profileId]);

  // Limpia temporizadores pendientes al desmontar.
  useEffect(() => {
    const pending = timers.current;
    return () => {
      (Object.keys(pending) as SliceKey[]).forEach((slice) => {
        const t = pending[slice];
        if (t) clearTimeout(t);
      });
    };
  }, []);

  // --- Autosave con debounce ----------------------------------------------
  const scheduleSave = useCallback((slice: SliceKey) => {
    setSyncStatus('saving');
    const existing = timers.current[slice];
    if (existing) clearTimeout(existing);
    timers.current[slice] = setTimeout(async () => {
      delete timers.current[slice];
      try {
        await writeSlice(profileIdRef.current, slice, extractSlice(slice, stateRef.current));
        setSyncStatus('saved');
      } catch (err) {
        console.error(`[cms] fallo al guardar "${slice}":`, err);
        setSyncStatus('error');
      }
    }, SAVE_DEBOUNCE_MS);
  }, []);

  const updateTokens = useCallback((tokens: Partial<DesignTokens>) => {
    setState((prev) => ({ ...prev, tokens: { ...prev.tokens, ...tokens } }));
    scheduleSave('content');
  }, [scheduleSave]);

  const updateAgenda = useCallback((agenda: ActivityEvent[]) => {
    setState((prev) => ({ ...prev, agenda }));
    scheduleSave('animation');
  }, [scheduleSave]);

  const setActiveBanner = useCallback((activeBanner: BannerTranslations | null) => {
    setState((prev) => ({ ...prev, activeBanner }));
    scheduleSave('marketing');
  }, [scheduleSave]);

  const updatePromos = useCallback((promos: Promo[]) => {
    setState((prev) => ({ ...prev, promos }));
    scheduleSave('marketing');
  }, [scheduleSave]);

  const updateLocation = useCallback((location: Partial<HotelLocation>) => {
    setState((prev) => ({ ...prev, hotelLocation: { ...prev.hotelLocation, ...location } }));
    scheduleSave('content');
  }, [scheduleSave]);

  const updateHotelInfo = useCallback((info: Partial<HotelInfo>) => {
    setState((prev) => ({ ...prev, hotelInfo: { ...prev.hotelInfo, ...info } }));
    scheduleSave('content');
  }, [scheduleSave]);

  const updateFacilities = useCallback((facilities: Facility[]) => {
    setState((prev) => ({ ...prev, facilities }));
    scheduleSave('content');
  }, [scheduleSave]);

  const updateEnvironment = useCallback((env: Partial<EnvironmentConfig>) => {
    setState((prev) => ({ ...prev, environment: { ...prev.environment, ...env } }));
    scheduleSave('environment');
  }, [scheduleSave]);

  const updateSustainability = useCallback((sus: Partial<SustainabilityConfig>) => {
    setState((prev) => ({ ...prev, sustainability: { ...prev.sustainability, ...sus } }));
    scheduleSave('environment');
  }, [scheduleSave]);

  // Control de previsualización: solo estado local, no se persiste.
  const updateSimulatedWeather = useCallback((weather: 'auto' | WeatherCondition) => {
    setState((prev) => ({ ...prev, simulatedWeather: weather }));
  }, []);

  const value = useMemo<AppContextType>(() => ({
    state,
    updateTokens,
    updateAgenda,
    setActiveBanner,
    updatePromos,
    updateLocation,
    updateHotelInfo,
    updateFacilities,
    updateEnvironment,
    updateSustainability,
    updateSimulatedWeather,
    syncStatus,
    isRemoteLoaded,
    profileId,
  }), [
    state, syncStatus, isRemoteLoaded, profileId,
    updateTokens, updateAgenda, setActiveBanner, updatePromos, updateLocation,
    updateHotelInfo, updateFacilities, updateEnvironment, updateSustainability,
    updateSimulatedWeather,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

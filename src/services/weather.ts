/**
 * Servicio de clima del tótem: llama al proxy AEMET en Cloud Functions
 * (`getWeather`), que protege la API key y cachea 30 min por municipio.
 * En cliente se cachea además en localStorage vía useApiWithCache.
 */
import { useMemo } from 'react';
import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';
import { useApiWithCache } from '../hooks/useApiWithCache';
import type { WeatherCondition } from '../types/models';

export interface WeatherData {
  condition: WeatherCondition;
  /** Temperatura aproximada en °C. */
  tempC?: number;
}

export const FALLBACK_WEATHER: WeatherData = { condition: 'sunny' };

/** Palma de Mallorca (código INE); configurable por perfil en el CMS. */
export const DEFAULT_MUNICIPIO = '07040';

export async function fetchWeather(municipio: string = DEFAULT_MUNICIPIO): Promise<WeatherData> {
  const callable = httpsCallable<{ municipio: string }, WeatherData>(functions, 'getWeather');
  const res = await callable({ municipio });
  return { condition: res.data.condition, tempC: res.data.tempC };
}

/** Clima del municipio con caché localStorage + refresco cada 30 min. */
export function useWeather(municipio?: string): WeatherData {
  const code = municipio?.trim() || DEFAULT_MUNICIPIO;
  const fetcher = useMemo(() => () => fetchWeather(code), [code]);
  return useApiWithCache(`aemet-weather-${code}`, fetcher, FALLBACK_WEATHER, 30 * 60 * 1000);
}

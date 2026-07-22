/**
 * Analytics de uso del tótem — la base de los informes mensuales al cliente
 * (secciones más tocadas, plato más visto, idioma elegido…).
 */
import { logEvent } from 'firebase/analytics';
import { analytics } from '../firebase';

export function track(event: string, params?: Record<string, string>): void {
  try {
    if (analytics) logEvent(analytics, event, params);
  } catch {
    // Analytics no soportado (kiosk sin cookies, etc.): silencioso.
  }
}

/**
 * Franja horaria actual, compartida por el filtro de promos del menú
 * (MainMenu) y por el filtro de slides del signage-loop (Fase 2).
 */
import type { TimeSlot } from '../types/models';

/** Franja concreta (nunca 'all') según la hora local. */
export function getCurrentTimeSlot(now: Date = new Date()): Exclude<TimeSlot, 'all'> {
  const hour = now.getHours();
  if (hour >= 12 && hour < 19) return 'afternoon';
  if (hour >= 19) return 'night';
  return 'morning';
}

/** true si un elemento con `slot` debe mostrarse en la franja actual. */
export function matchesTimeSlot(slot: TimeSlot, now: Date = new Date()): boolean {
  return slot === 'all' || slot === getCurrentTimeSlot(now);
}

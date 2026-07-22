/**
 * Cartas de restaurante (colección `menus`).
 * Mismo patrón que cms.ts/playlists.ts: onSnapshot en tiempo real + setDoc(merge).
 */
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { Menu, MenuSchedule } from '../types/models';

export function subscribeMenu(
  menuId: string,
  onChange: (menu: Menu | null) => void,
): () => void {
  return onSnapshot(
    doc(db, 'menus', menuId),
    (snap) => {
      onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Menu) : null);
    },
    (err) => {
      console.error(`[menus] error en snapshot de "${menuId}":`, err);
    },
  );
}

/**
 * Cartas de un org (o todas si `orgId` es undefined — solo superadmins).
 */
export function subscribeMenus(
  onChange: (menus: Menu[]) => void,
  orgId?: string,
): () => void {
  const source = orgId
    ? query(collection(db, 'menus'), where('orgId', '==', orgId))
    : collection(db, 'menus');
  return onSnapshot(
    source,
    (snap) => {
      const menus = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Menu)
        .sort((a, b) => a.name.localeCompare(b.name));
      onChange(menus);
    },
    (err) => {
      console.error('[menus] error listando cartas:', err);
    },
  );
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export async function createMenu(name: string, orgId: string): Promise<string> {
  const id = randomId();
  const menu: Omit<Menu, 'id'> = {
    orgId,
    name,
    currency: 'EUR',
    categories: [],
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'menus', id), menu);
  return id;
}

export async function updateMenu(menuId: string, patch: Partial<Omit<Menu, 'id'>>): Promise<void> {
  await setDoc(
    doc(db, 'menus', menuId),
    { ...patch, updatedAt: new Date().toISOString() },
    { merge: true },
  );
}

export async function deleteMenu(menuId: string): Promise<void> {
  await deleteDoc(doc(db, 'menus', menuId));
}

/**
 * Carta activa según la programación de la pantalla y la hora actual.
 * Las franjas "HH:MM"–"HH:MM" se comparan lexicográficamente (formato 24h);
 * una franja con from > to cruza la medianoche (p. ej. 20:00–02:00).
 */
export function resolveActiveMenuId(
  schedule: MenuSchedule | undefined,
  now: Date = new Date(),
): string | null {
  if (!schedule) return null;
  const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  for (const entry of schedule.entries ?? []) {
    if (!entry.menuId || !entry.from || !entry.to) continue;
    const crossesMidnight = entry.from > entry.to;
    const inRange = crossesMidnight
      ? hhmm >= entry.from || hhmm < entry.to
      : hhmm >= entry.from && hhmm < entry.to;
    if (inRange) return entry.menuId;
  }
  return schedule.fallbackMenuId ?? null;
}

/** Formatea céntimos como precio en euros (es-ES): 1250 → "12,50 €". */
export function formatPrice(cents: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(cents / 100);
}

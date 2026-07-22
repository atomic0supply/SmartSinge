/**
 * Gestión de pantallas físicas (colección `screens`) y su emparejamiento
 * (colección `pairingCodes`).
 *
 * Cada tótem físico guarda su screenId en localStorage tras emparejarse una
 * vez (con un código de 6 caracteres generado desde el CMS) y a partir de ahí
 * se suscribe en tiempo real a su documento: cambiar modo/tema/contenido desde
 * el panel re-renderiza el tótem al instante.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebase';
import type { PairingCode, Screen } from '../types/models';

const STORAGE_KEY = 'smartsinge.screenId';

/** Alfabeto sin caracteres confundibles (sin O/0, I/1). */
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const CODE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

/** Cadencia recomendada del heartbeat de los dispositivos. */
export const HEARTBEAT_INTERVAL_MS = 5 * 60 * 1000; // 5 min

/** Umbral para considerar una pantalla desconectada en el CMS. */
export const OFFLINE_AFTER_MS = 2 * HEARTBEAT_INTERVAL_MS;

// ---------------------------------------------------------------------------
// Identidad local del dispositivo
// ---------------------------------------------------------------------------

export function getStoredScreenId(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function storeScreenId(screenId: string): void {
  try {
    localStorage.setItem(STORAGE_KEY, screenId);
  } catch {
    // localStorage no disponible (modo incógnito extremo): seguimos sin persistir.
  }
}

export function clearStoredScreenId(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // sin persistencia, nada que limpiar
  }
}

// ---------------------------------------------------------------------------
// Lectura en tiempo real (lado tótem)
// ---------------------------------------------------------------------------

/**
 * Suscribe al documento de la pantalla. `onChange(null)` si el doc no existe
 * (pantalla borrada desde el CMS → el tótem debe volver a emparejarse).
 */
export function subscribeScreen(
  screenId: string,
  onChange: (screen: Screen | null) => void,
): () => void {
  return onSnapshot(
    doc(db, 'screens', screenId),
    (snap) => {
      onChange(snap.exists() ? ({ id: snap.id, ...snap.data() } as Screen) : null);
    },
    (err) => {
      console.error(`[screens] error en snapshot de "${screenId}":`, err);
    },
  );
}

/**
 * Resuelve un código de emparejamiento a su screenId.
 * Devuelve null si el código no existe o está caducado.
 */
export async function resolvePairingCode(code: string): Promise<string | null> {
  const normalized = code.trim().toUpperCase();
  if (normalized.length !== CODE_LENGTH) return null;
  const snap = await getDoc(doc(db, 'pairingCodes', normalized));
  if (!snap.exists()) return null;
  const data = snap.data() as PairingCode;
  if (new Date(data.expiresAt).getTime() < Date.now()) return null;
  return data.screenId;
}

/**
 * Heartbeat del dispositivo: solo toca `lastSeenAt` (las reglas de Firestore
 * permiten esta escritura sin autenticación, limitada a ese campo).
 */
export async function touchLastSeen(screenId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'screens', screenId), {
      lastSeenAt: new Date().toISOString(),
    });
  } catch (err) {
    // Sin red o sin permisos: el heartbeat es best-effort.
    console.warn('[screens] heartbeat fallido:', err);
  }
}

export function isScreenOnline(screen: Screen, now: number = Date.now()): boolean {
  if (!screen.lastSeenAt) return false;
  return now - new Date(screen.lastSeenAt).getTime() < OFFLINE_AFTER_MS;
}

// ---------------------------------------------------------------------------
// CRUD de pantallas (lado CMS, requiere admin)
// ---------------------------------------------------------------------------

/**
 * Suscribe a las pantallas de un org (o a todas si `orgId` es undefined —
 * solo superadmins pueden listar sin filtro, ver firestore.rules).
 */
export function subscribeScreens(
  onChange: (screens: Screen[]) => void,
  orgId?: string,
): () => void {
  const source = orgId
    ? query(collection(db, 'screens'), where('orgId', '==', orgId))
    : collection(db, 'screens');
  return onSnapshot(
    source,
    (snap) => {
      const screens = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Screen)
        .sort((a, b) => a.name.localeCompare(b.name));
      onChange(screens);
    },
    (err) => {
      console.error('[screens] error listando pantallas:', err);
    },
  );
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export async function createScreen(
  input: Pick<Screen, 'name' | 'mode' | 'orientation'>,
  orgId: string,
): Promise<string> {
  const id = randomId();
  const screen: Omit<Screen, 'id'> = {
    orgId,
    name: input.name,
    mode: input.mode,
    orientation: input.orientation,
    themeId: 'custom',
    // Convención: el perfil de contenido de un org comparte su id.
    profileId: orgId,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'screens', id), screen);
  return id;
}

export async function updateScreen(screenId: string, patch: Partial<Omit<Screen, 'id'>>): Promise<void> {
  await setDoc(doc(db, 'screens', screenId), patch, { merge: true });
}

export async function deleteScreen(screenId: string): Promise<void> {
  await deleteDoc(doc(db, 'screens', screenId));
}

/**
 * Genera y guarda un código de emparejamiento de un solo uso (24h) para la
 * pantalla dada. Devuelve el código para mostrarlo en el CMS.
 */
export async function createPairingCode(screenId: string): Promise<string> {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i++) {
    code += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
  }
  const now = Date.now();
  const payload: PairingCode = {
    code,
    screenId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + CODE_TTL_MS).toISOString(),
  };
  await setDoc(doc(db, 'pairingCodes', code), payload);
  return code;
}

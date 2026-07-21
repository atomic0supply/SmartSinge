/**
 * Capa de persistencia del CMS ↔ Firestore.
 *
 * Cada "slice" lógico del estado de la app se guarda en un único documento,
 * lo que mantiene las escrituras pequeñas y encaja con las reglas de seguridad
 * (colecciones content / marketing / animation / environment, con lectura
 * pública y escritura solo para admins).
 *
 * El tótem público se suscribe en tiempo real vía onSnapshot; el panel de admin
 * escribe con setDoc(merge). El debounce de las escrituras vive en AppContext.
 */
import { doc, onSnapshot, setDoc, type DocumentData } from 'firebase/firestore';
import { db } from '../firebase';
import type { AppState } from '../context/AppContext';

export type SliceKey = 'content' | 'marketing' | 'animation' | 'environment';

/** Ruta [colección, docId] de cada slice. Un solo doc "main" por colección. */
const DOC_PATH: Record<SliceKey, readonly [string, string]> = {
  content: ['content', 'main'],
  marketing: ['marketing', 'main'],
  animation: ['animation', 'main'],
  environment: ['environment', 'main'],
};

export const SLICE_KEYS: readonly SliceKey[] = [
  'content',
  'marketing',
  'animation',
  'environment',
];

/** Claves de AppState que pertenecen a cada documento. */
const SLICE_FIELDS: Record<SliceKey, readonly (keyof AppState)[]> = {
  content: ['tokens', 'hotelInfo', 'hotelLocation', 'facilities'],
  marketing: ['promos', 'activeBanner'],
  animation: ['agenda'],
  environment: ['environment', 'sustainability'],
};

/** A qué slice pertenece cada acción `update*` del contexto. */
export const FIELD_TO_SLICE: Partial<Record<keyof AppState, SliceKey>> = {
  tokens: 'content',
  hotelInfo: 'content',
  hotelLocation: 'content',
  facilities: 'content',
  promos: 'marketing',
  activeBanner: 'marketing',
  agenda: 'animation',
  environment: 'environment',
  sustainability: 'environment',
  // simulatedWeather es un control de previsualización: no se persiste.
};

/** Extrae de `state` solo los campos que van en el documento del slice. */
export function extractSlice(key: SliceKey, state: AppState): Partial<AppState> {
  const out: Partial<AppState> = {};
  for (const field of SLICE_FIELDS[key]) {
    // @ts-expect-error índice dinámico validado por SLICE_FIELDS
    out[field] = state[field];
  }
  return out;
}

/** Escribe un slice completo en Firestore (merge para no borrar otros campos). */
export function writeSlice(key: SliceKey, data: Partial<AppState>): Promise<void> {
  const [col, id] = DOC_PATH[key];
  return setDoc(doc(db, col, id), data as DocumentData, { merge: true });
}

export interface RemoteUpdate {
  slice: SliceKey;
  data: Partial<AppState>;
  /** true cuando el evento procede de una escritura local aún sin confirmar. */
  hasPendingWrites: boolean;
}

/**
 * Suscribe a los 4 documentos del CMS. Llama a `onRemote` cada vez que un
 * documento cambia en el servidor (o localmente). Devuelve la función para
 * cancelar todas las suscripciones.
 */
export function subscribeCms(onRemote: (update: RemoteUpdate) => void): () => void {
  const unsubs = SLICE_KEYS.map((slice) => {
    const [col, id] = DOC_PATH[slice];
    return onSnapshot(
      doc(db, col, id),
      (snap) => {
        if (!snap.exists()) return; // sin doc todavía → se mantienen los defaults locales
        onRemote({
          slice,
          data: snap.data() as Partial<AppState>,
          hasPendingWrites: snap.metadata.hasPendingWrites,
        });
      },
      (err) => {
        console.error(`[cms] error en snapshot de "${slice}":`, err);
      },
    );
  });

  return () => unsubs.forEach((unsub) => unsub());
}

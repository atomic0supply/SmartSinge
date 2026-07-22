/**
 * Capa de persistencia del CMS ↔ Firestore.
 *
 * Cada "slice" lógico del estado de la app se guarda en un único documento
 * bajo el perfil de contenido: `profiles/{profileId}/slices/{slice}`. Esto
 * permite que cada pantalla física apunte a un perfil distinto manteniendo
 * las escrituras pequeñas y el patrón onSnapshot + setDoc(merge).
 *
 * Compatibilidad: la instalación original guardaba un único juego de
 * documentos en `content/main`, `marketing/main`, `animation/main` y
 * `environment/main`. Para el perfil `default`, si el documento nuevo aún no
 * existe se cae a leer el legacy hasta que la migración
 * (`functions/scripts/migrate-to-profiles.mjs`) o el primer guardado del CMS
 * creen la ruta nueva.
 *
 * El tótem público se suscribe en tiempo real vía onSnapshot; el panel de admin
 * escribe con setDoc(merge). El debounce de las escrituras vive en AppContext.
 */
import { doc, onSnapshot, setDoc, type DocumentData, type DocumentReference } from 'firebase/firestore';
import { db } from '../firebase';
import type { AppState } from '../types/models';

export type SliceKey = 'content' | 'marketing' | 'animation' | 'environment';

/** Perfil de contenido usado cuando una pantalla no especifica otro. */
export const DEFAULT_PROFILE_ID = 'default';

/** Ruta [colección, docId] legacy de cada slice (esquema single-tenant). */
const LEGACY_DOC_PATH: Record<SliceKey, readonly [string, string]> = {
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

function sliceRef(profileId: string, slice: SliceKey): DocumentReference {
  return doc(db, 'profiles', profileId, 'slices', slice);
}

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
export function writeSlice(
  profileId: string,
  key: SliceKey,
  data: Partial<AppState>,
): Promise<void> {
  return setDoc(sliceRef(profileId, key), data as DocumentData, { merge: true });
}

export interface RemoteUpdate {
  slice: SliceKey;
  data: Partial<AppState>;
  /** true cuando el evento procede de una escritura local aún sin confirmar. */
  hasPendingWrites: boolean;
}

/**
 * Suscribe a los 4 documentos del perfil. Llama a `onRemote` cada vez que un
 * documento cambia en el servidor (o localmente). Devuelve la función para
 * cancelar todas las suscripciones.
 *
 * Mientras el documento nuevo no exista y el perfil sea `default`, se escucha
 * también el documento legacy; en cuanto llega el primer snapshot con datos en
 * la ruta nueva, el fallback se cancela.
 */
export function subscribeCms(
  profileId: string,
  onRemote: (update: RemoteUpdate) => void,
): () => void {
  const unsubs = SLICE_KEYS.map((slice) => {
    let legacyUnsub: (() => void) | null = null;

    const stopLegacy = () => {
      if (legacyUnsub) {
        legacyUnsub();
        legacyUnsub = null;
      }
    };

    const unsub = onSnapshot(
      sliceRef(profileId, slice),
      (snap) => {
        if (snap.exists()) {
          stopLegacy();
          onRemote({
            slice,
            data: snap.data() as Partial<AppState>,
            hasPendingWrites: snap.metadata.hasPendingWrites,
          });
          return;
        }
        // Sin doc en la ruta nueva → fallback legacy (solo perfil default).
        if (profileId === DEFAULT_PROFILE_ID && !legacyUnsub) {
          const [col, id] = LEGACY_DOC_PATH[slice];
          legacyUnsub = onSnapshot(
            doc(db, col, id),
            (legacySnap) => {
              if (!legacySnap.exists()) return; // sin datos → defaults locales
              onRemote({
                slice,
                data: legacySnap.data() as Partial<AppState>,
                hasPendingWrites: legacySnap.metadata.hasPendingWrites,
              });
            },
            (err) => {
              console.error(`[cms] error en snapshot legacy de "${slice}":`, err);
            },
          );
        }
      },
      (err) => {
        console.error(`[cms] error en snapshot de "${slice}":`, err);
      },
    );

    return () => {
      unsub();
      stopLegacy();
    };
  });

  return () => unsubs.forEach((unsub) => unsub());
}

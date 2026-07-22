import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { defineSecret } from 'firebase-functions/params';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { GoogleGenAI, Type } from '@google/genai';

initializeApp();
// europe-west1: mercado balear; menor latencia y datos en la UE.
// OJO al desplegar: la versión antigua vivía en us-central1 — tras el deploy,
// borrar la function duplicada allí (firebase functions:delete grantAdminRole --region us-central1).
setGlobalOptions({ region: 'europe-west1', maxInstances: 10 });

// Secrets (producción: `firebase functions:secrets:set AEMET_API_KEY` / `GEMINI_API_KEY`;
// emulador: functions/.secret.local con formato KEY=valor).
const AEMET_API_KEY = defineSecret('AEMET_API_KEY');
const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

/**
 * Callable to promote a user to admin. Only callable by an existing admin
 * (or by the first bootstrapped admin via the BOOTSTRAP_ADMIN_EMAIL env var).
 */
export const grantAdminRole = onCall(async (request) => {
  const callerToken = request.auth?.token;
  const callerIsAdmin = callerToken?.admin === true;

  const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const isBootstrap =
    !!bootstrapEmail && request.auth?.token.email === bootstrapEmail;

  if (!callerIsAdmin && !isBootstrap) {
    throw new HttpsError('permission-denied', 'Only admins can grant admin role.');
  }

  const targetEmail = request.data?.email as string | undefined;
  if (!targetEmail) {
    throw new HttpsError('invalid-argument', 'email is required');
  }

  const user = await getAuth().getUserByEmail(targetEmail);
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  await getFirestore().collection('admins').doc(user.uid).set({
    email: user.email,
    grantedAt: new Date().toISOString(),
    grantedBy: request.auth?.uid ?? 'bootstrap',
  });

  return { ok: true, uid: user.uid };
});

// ---------------------------------------------------------------------------
// Cuentas por hotel con roles (consola /console, solo superadmins)
// ---------------------------------------------------------------------------

const VALID_ORG_ROLES = ['marketing', 'animation', 'cocina', 'entorno', 'pantallas'];

/**
 * Alta/edición del acceso de un empleado a un org (hotel):
 * crea el usuario en Auth si no existe, fija los custom claims
 * `{ orgId, roles }`, escribe el espejo en `users/{uid}` y devuelve un enlace
 * de restablecimiento de contraseña para el onboarding.
 * Con `roles: []` se revoca el acceso (claims limpios y doc borrado).
 * Solo invocable por superadmins (claim `admin`).
 */
export const setUserAccess = onCall(async (request) => {
  if (request.auth?.token?.admin !== true) {
    throw new HttpsError('permission-denied', 'Solo los superadmins pueden gestionar cuentas.');
  }

  const email = String(request.data?.email ?? '').trim().toLowerCase();
  const orgId = String(request.data?.orgId ?? '').trim();
  const displayName = String(request.data?.displayName ?? '').trim();
  const roles = request.data?.roles as unknown;

  if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    throw new HttpsError('invalid-argument', 'email no válido');
  }
  if (!orgId || !/^[a-z0-9-]{2,40}$/.test(orgId)) {
    throw new HttpsError('invalid-argument', 'orgId debe ser un slug (a-z, 0-9, guiones)');
  }
  if (!Array.isArray(roles) || !roles.every((r) => VALID_ORG_ROLES.includes(r as string))) {
    throw new HttpsError('invalid-argument', `roles debe ser un array de: ${VALID_ORG_ROLES.join(', ')}`);
  }

  const auth = getAuth();
  let user;
  let created = false;
  try {
    user = await auth.getUserByEmail(email);
  } catch {
    user = await auth.createUser({
      email,
      displayName: displayName || undefined,
      // Contraseña aleatoria desechable: el empleado fija la suya con el
      // enlace de restablecimiento que devuelve esta function.
      password: Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2).toUpperCase() + '!9',
    });
    created = true;
  }

  // Nunca degradar a un superadmin desde aquí.
  if (user.customClaims?.admin === true) {
    throw new HttpsError('failed-precondition', 'Ese usuario es superadmin; gestiona su rol desde grantAdminRole.');
  }

  const db = getFirestore();
  if (roles.length === 0) {
    await auth.setCustomUserClaims(user.uid, null);
    await db.collection('users').doc(user.uid).delete();
    return { uid: user.uid, revoked: true };
  }

  await auth.setCustomUserClaims(user.uid, { orgId, roles });
  await db.collection('users').doc(user.uid).set({
    uid: user.uid,
    email,
    displayName: displayName || user.displayName || '',
    orgId,
    roles,
    createdAt: new Date().toISOString(),
    updatedBy: request.auth.uid,
  }, { merge: true });

  const resetLink = await auth.generatePasswordResetLink(email);
  return { uid: user.uid, created, resetLink };
});

// ---------------------------------------------------------------------------
// Clima AEMET (proxy con caché)
// ---------------------------------------------------------------------------

const WEATHER_CACHE_TTL_MS = 30 * 60 * 1000; // 30 min

interface WeatherPayload {
  condition: 'sunny' | 'rainy' | 'cloudy';
  tempC?: number;
  municipio: string;
  updatedAt: string;
}

/**
 * Mapea el código de estado del cielo de AEMET a las tres condiciones que
 * entiende el tótem. Códigos: 11-12 despejado/poco nuboso, 13-17 nubosidad,
 * 2x-7x precipitación/tormenta/nieve. El sufijo "n" es "de noche".
 */
function skyCodeToCondition(code: string): WeatherPayload['condition'] {
  const n = parseInt(code.replace(/\D/g, ''), 10);
  if (Number.isNaN(n)) return 'sunny';
  if (n <= 12) return 'sunny';
  if (n <= 17) return 'cloudy';
  return 'rainy';
}

/**
 * Proxy del clima de AEMET OpenData (flujo en dos pasos y key protegida).
 * Entrada: { municipio: "07040" } (código INE de 5 dígitos).
 * Cachea 30 min por municipio en `weatherCache/{municipio}` para que N
 * pantallas no repitan llamadas a AEMET.
 */
export const getWeather = onCall({ secrets: [AEMET_API_KEY] }, async (request) => {
  const municipio = String(request.data?.municipio ?? '').trim();
  if (!/^\d{5}$/.test(municipio)) {
    throw new HttpsError('invalid-argument', 'municipio debe ser el código INE de 5 dígitos');
  }

  const cacheRef = getFirestore().collection('weatherCache').doc(municipio);
  const cached = await cacheRef.get();
  if (cached.exists) {
    const data = cached.data() as { fetchedAt: string; payload: WeatherPayload };
    if (Date.now() - new Date(data.fetchedAt).getTime() < WEATHER_CACHE_TTL_MS) {
      return data.payload;
    }
  }

  // Paso 1: AEMET devuelve la URL real de los datos.
  const metaRes = await fetch(
    `https://opendata.aemet.es/opendata/api/prediccion/especifica/municipio/diaria/${municipio}`,
    { headers: { api_key: AEMET_API_KEY.value(), accept: 'application/json' } },
  );
  if (!metaRes.ok) {
    throw new HttpsError('unavailable', `AEMET respondió ${metaRes.status}`);
  }
  const meta = (await metaRes.json()) as { estado?: number; datos?: string; descripcion?: string };
  if (!meta.datos) {
    throw new HttpsError('unavailable', `AEMET sin datos: ${meta.descripcion ?? 'respuesta vacía'}`);
  }

  // Paso 2: los datos de predicción en sí.
  const dataRes = await fetch(meta.datos);
  if (!dataRes.ok) {
    throw new HttpsError('unavailable', `AEMET datos respondió ${dataRes.status}`);
  }
  const forecast = (await dataRes.json()) as Array<{
    prediccion?: {
      dia?: Array<{
        estadoCielo?: Array<{ value?: string; periodo?: string }>;
        temperatura?: { maxima?: number; minima?: number; dato?: Array<{ value?: number; hora?: number }> };
      }>;
    };
  }>;

  const today = forecast?.[0]?.prediccion?.dia?.[0];
  if (!today) {
    throw new HttpsError('unavailable', 'AEMET: predicción vacía');
  }

  // Estado del cielo: primer periodo con valor (los periodos van de más
  // específicos a día completo según la hora de emisión).
  const sky = (today.estadoCielo ?? []).find((e) => e.value && e.value.trim() !== '');
  const condition = sky?.value ? skyCodeToCondition(sky.value) : 'sunny';

  // Temperatura: dato horario más cercano a la hora actual; si no hay, media max/min.
  const hour = new Date().getUTCHours() + 2; // Baleares ≈ UTC+1/+2; aproximación suficiente
  const hourly = today.temperatura?.dato ?? [];
  let tempC: number | undefined;
  if (hourly.length > 0) {
    const closest = [...hourly].sort(
      (a, b) => Math.abs((a.hora ?? 0) - hour) - Math.abs((b.hora ?? 0) - hour),
    )[0];
    tempC = closest?.value;
  }
  if (tempC === undefined && today.temperatura?.maxima !== undefined && today.temperatura?.minima !== undefined) {
    tempC = Math.round((today.temperatura.maxima + today.temperatura.minima) / 2);
  }

  const payload: WeatherPayload = {
    condition,
    ...(tempC !== undefined ? { tempC } : {}),
    municipio,
    updatedAt: new Date().toISOString(),
  };
  await cacheRef.set({ fetchedAt: new Date().toISOString(), payload });
  return payload;
});

// ---------------------------------------------------------------------------
// Traducción con Gemini (solo admins del CMS)
// ---------------------------------------------------------------------------

const TRANSLATE_CONTEXT_HINTS: Record<string, string> = {
  banner: 'Es un aviso breve de última hora que se muestra en un tótem de un hotel.',
  'menu-item': 'Son nombres o descripciones de platos de la carta de un restaurante en Mallorca.',
  promo: 'Son títulos de promociones de un hotel o restaurante.',
};

/**
 * Traduce textos del español a inglés y alemán con Gemini.
 * Entrada: { texts: string[], context?: 'banner' | 'menu-item' | 'promo' }.
 * Salida: { translations: { en: string; de: string }[] } (mismo orden).
 */
export const translateContent = onCall({ secrets: [GEMINI_API_KEY] }, async (request) => {
  if (request.auth?.token?.admin !== true) {
    throw new HttpsError('permission-denied', 'Solo los administradores pueden traducir contenido.');
  }

  const texts = request.data?.texts as unknown;
  if (!Array.isArray(texts) || texts.length === 0 || texts.length > 50 || !texts.every((t) => typeof t === 'string')) {
    throw new HttpsError('invalid-argument', 'texts debe ser un array de 1 a 50 strings');
  }
  const context = String(request.data?.context ?? '');
  const hint = TRANSLATE_CONTEXT_HINTS[context] ?? '';

  const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY.value() });
  const generate = (model: string) => ai.models.generateContent({
    model,
    contents: [
      'Traduce cada texto del español al inglés (en) y al alemán (de).',
      hint,
      'Mantén nombres propios y platos típicos reconocibles (p. ej. "pa amb oli", "tumbet") sin traducir, añadiendo una glosa breve solo si el original la lleva.',
      'Responde exclusivamente el JSON pedido, con las traducciones en el mismo orden que los textos de entrada.',
      '',
      JSON.stringify(texts),
    ].join('\n'),
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          translations: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                en: { type: Type.STRING },
                de: { type: Type.STRING },
              },
              required: ['en', 'de'],
            },
          },
        },
        required: ['translations'],
      },
    },
  });

  // Alias "latest" (evita modelos deprecados); si Flash está saturado
  // ("high demand"), reintento con el modelo lite.
  let response;
  try {
    response = await generate('gemini-flash-latest');
  } catch (err) {
    console.warn('[translate] gemini-flash-latest falló, reintentando con lite:', err);
    response = await generate('gemini-flash-lite-latest');
  }

  let parsed: { translations?: Array<{ en: string; de: string }> };
  try {
    parsed = JSON.parse(response.text ?? '{}');
  } catch {
    throw new HttpsError('internal', 'Gemini devolvió una respuesta no parseable');
  }
  if (!parsed.translations || parsed.translations.length !== texts.length) {
    throw new HttpsError('internal', 'Gemini devolvió un número de traducciones inesperado');
  }
  return { translations: parsed.translations };
});

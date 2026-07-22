/**
 * Migra el contenido del esquema legacy single-tenant al esquema por perfiles.
 *
 * Copia los documentos `content/main`, `marketing/main`, `animation/main` y
 * `environment/main` a `profiles/default/slices/{content|marketing|animation|environment}`.
 * Es idempotente: puede ejecutarse varias veces; hace merge y nunca borra los
 * documentos legacy (el cliente mantiene un fallback de lectura sobre ellos).
 *
 * Uso contra el EMULADOR:
 *   $env:FIRESTORE_EMULATOR_HOST="127.0.0.1:8080"; node scripts/migrate-to-profiles.mjs
 *   (bash: FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/migrate-to-profiles.mjs)
 *
 * Uso contra PRODUCCIÓN (requiere credenciales de servicio):
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="ruta/serviceAccount.json"; node scripts/migrate-to-profiles.mjs
 */
import { initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const projectId = process.env.GCLOUD_PROJECT || 'smartsinge';
initializeApp({ projectId });
const db = getFirestore();

const PROFILE_ID = process.env.MIGRATE_PROFILE_ID || 'default';
const SLICES = ['content', 'marketing', 'animation', 'environment'];

async function main() {
  const target = process.env.FIRESTORE_EMULATOR_HOST
    ? `emulador (${process.env.FIRESTORE_EMULATOR_HOST})`
    : `producción (${projectId})`;
  console.log(`Migrando contenido legacy → profiles/${PROFILE_ID} en ${target}…`);

  let copied = 0;
  for (const slice of SLICES) {
    const legacySnap = await db.collection(slice).doc('main').get();
    if (!legacySnap.exists) {
      console.log(`- ${slice}/main no existe, se omite`);
      continue;
    }
    await db
      .collection('profiles')
      .doc(PROFILE_ID)
      .collection('slices')
      .doc(slice)
      .set(legacySnap.data(), { merge: true });
    console.log(`✔ ${slice}/main → profiles/${PROFILE_ID}/slices/${slice}`);
    copied++;
  }

  // Documento raíz del perfil, útil para listarlo en el CMS.
  await db.collection('profiles').doc(PROFILE_ID).set(
    {
      orgId: 'default',
      name: PROFILE_ID === 'default' ? 'Perfil principal' : PROFILE_ID,
      migratedAt: new Date().toISOString(),
    },
    { merge: true },
  );

  console.log(`✔ Migración completada (${copied}/${SLICES.length} slices copiados)`);
  process.exit(0);
}

main().catch((err) => {
  console.error('✖ Error en la migración:', err);
  process.exit(1);
});

/**
 * Organizaciones (hoteles/negocios) y cuentas de empleado con roles.
 * La escritura de accesos pasa por la Cloud Function setUserAccess (claims);
 * aquí solo hay lecturas y el alta de orgs (superadmin).
 */
import {
  collection,
  doc,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions } from '../firebase';
import type { Org, OrgRole, UserAccess } from '../types/models';

export const DEFAULT_ORG_ID = 'default';

/** Slug de un nombre de hotel: "Hotel Alua" → "hotel-alua". */
export function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
}

export function subscribeOrgs(onChange: (orgs: Org[]) => void): () => void {
  return onSnapshot(
    collection(db, 'orgs'),
    (snap) => {
      const orgs = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as Org)
        .sort((a, b) => a.name.localeCompare(b.name));
      onChange(orgs);
    },
    (err) => console.error('[orgs] error listando orgs:', err),
  );
}

/**
 * Crea un org y su perfil de contenido con el MISMO id (convención que
 * simplifica las reglas: los roles del token autorizan su perfil directamente).
 */
export async function createOrg(name: string): Promise<string> {
  const id = slugify(name);
  if (!id) throw new Error('Nombre de hotel no válido');
  const now = new Date().toISOString();
  await Promise.all([
    setDoc(doc(db, 'orgs', id), { name, createdAt: now }, { merge: true }),
    setDoc(doc(db, 'profiles', id), { orgId: id, name }, { merge: true }),
  ]);
  return id;
}

/** Usuarios con acceso a un org (solo superadmins pueden listar). */
export function subscribeOrgUsers(
  orgId: string,
  onChange: (users: UserAccess[]) => void,
): () => void {
  const q = query(collection(db, 'users'), where('orgId', '==', orgId));
  return onSnapshot(
    q,
    (snap) => {
      const users = snap.docs
        .map((d) => d.data() as UserAccess)
        .sort((a, b) => a.email.localeCompare(b.email));
      onChange(users);
    },
    (err) => console.error(`[orgs] error listando usuarios de "${orgId}":`, err),
  );
}

export interface SetUserAccessResult {
  uid: string;
  created?: boolean;
  revoked?: boolean;
  /** Enlace de restablecimiento de contraseña para el onboarding del empleado. */
  resetLink?: string;
}

/** Alta/edición/revocación del acceso de un empleado (vía Cloud Function). */
export async function setUserAccess(input: {
  email: string;
  orgId: string;
  roles: OrgRole[];
  displayName?: string;
}): Promise<SetUserAccessResult> {
  const callable = httpsCallable<typeof input, SetUserAccessResult>(functions, 'setUserAccess');
  const res = await callable(input);
  return res.data;
}

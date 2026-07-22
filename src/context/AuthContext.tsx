import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';
import type { OrgRole } from '../types/models';

interface AuthContextType {
  user: User | null;
  /** Superadmin de LUMEN (claim `admin`): acceso total + /console. */
  isAdmin: boolean;
  /** Org del empleado (claim `orgId`); null para superadmins y anónimos. */
  orgId: string | null;
  /** Roles del empleado en su org (claim `roles`); vacío si no tiene. */
  roles: OrgRole[];
  /** true si puede entrar al CMS (superadmin o empleado con algún rol). */
  isStaff: boolean;
  /** true mientras se resuelve el estado inicial de sesión / permisos. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface Access {
  isAdmin: boolean;
  orgId: string | null;
  roles: OrgRole[];
}

/**
 * Resuelve los permisos del usuario desde los custom claims del token
 * (`admin` para superadmins; `orgId` + `roles` para empleados de un hotel,
 * escritos por la function setUserAccess). Fuerza un refresco del token para
 * recoger claims recién asignados. Mantiene el fallback legacy de superadmin
 * por doc `admins/{uid}` (replica las reglas de seguridad).
 */
async function resolveAccess(user: User): Promise<Access> {
  try {
    const tokenResult = await user.getIdTokenResult(true);
    const claims = tokenResult.claims as { admin?: boolean; orgId?: string; roles?: OrgRole[] };
    if (claims.admin === true) return { isAdmin: true, orgId: null, roles: [] };
    if (claims.orgId && Array.isArray(claims.roles) && claims.roles.length > 0) {
      return { isAdmin: false, orgId: claims.orgId, roles: claims.roles };
    }
  } catch (err) {
    console.warn('[auth] no se pudo leer el token:', err);
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return { isAdmin: snap.exists(), orgId: null, roles: [] };
  } catch (err) {
    console.warn('[auth] no se pudo leer admins/{uid}:', err);
    return { isAdmin: false, orgId: null, roles: [] };
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [access, setAccess] = useState<Access>({ isAdmin: false, orgId: null, roles: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setLoading(true);
      if (!nextUser) {
        if (cancelled) return;
        setUser(null);
        setAccess({ isAdmin: false, orgId: null, roles: [] });
        setLoading(false);
        return;
      }
      const nextAccess = await resolveAccess(nextUser);
      if (cancelled) return;
      setUser(nextUser);
      setAccess(nextAccess);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged se encargará de resolver user + permisos.
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const isStaff = access.isAdmin || access.roles.length > 0;

  return (
    <AuthContext.Provider
      value={{ user, isAdmin: access.isAdmin, orgId: access.orgId, roles: access.roles, isStaff, loading, signIn, signOutUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (ctx === undefined) {
    throw new Error('useAuth debe usarse dentro de un AuthProvider');
  }
  return ctx;
};

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  isAdmin: boolean;
  /** true mientras se resuelve el estado inicial de sesión / permisos. */
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Determina si el usuario es admin, replicando la lógica de las reglas de
 * seguridad: custom claim `admin === true` O existencia de `admins/{uid}`.
 * Fuerza un refresco del token para recoger claims recién asignados.
 */
async function resolveIsAdmin(user: User): Promise<boolean> {
  try {
    const tokenResult = await user.getIdTokenResult(true);
    if (tokenResult.claims.admin === true) return true;
  } catch (err) {
    console.warn('[auth] no se pudo leer el token:', err);
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (err) {
    console.warn('[auth] no se pudo leer admins/{uid}:', err);
    return false;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setLoading(true);
      if (!nextUser) {
        if (cancelled) return;
        setUser(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }
      const admin = await resolveIsAdmin(nextUser);
      if (cancelled) return;
      setUser(nextUser);
      setIsAdmin(admin);
      setLoading(false);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email, password);
    // onAuthStateChanged se encargará de resolver user + isAdmin.
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  return (
    <AuthContext.Provider value={{ user, isAdmin, loading, signIn, signOutUser }}>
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

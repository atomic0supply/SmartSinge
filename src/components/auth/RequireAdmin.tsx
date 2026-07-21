import React from 'react';
import { Navigate, useLocation, Link } from 'react-router-dom';
import { Loader2, ShieldAlert, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Protege las rutas del panel: exige sesión iniciada y rol de admin.
 * - Sin resolver aún → spinner.
 * - Sin sesión → redirige a /login (recordando el destino).
 * - Con sesión pero sin permisos → pantalla de acceso denegado.
 */
export default function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, isAdmin, loading, signOutUser } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-gray-50 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-600">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-gray-900">Acceso denegado</h1>
          <p className="mt-1 max-w-sm text-sm text-gray-500">
            La cuenta <span className="font-medium">{user.email}</span> no tiene permisos de
            administrador. Contacta con un admin para que te promocione.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={signOutUser}
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
          >
            <LogOut className="h-4 w-4" />
            Cerrar sesión
          </button>
          <Link
            to="/"
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Ir al tótem
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

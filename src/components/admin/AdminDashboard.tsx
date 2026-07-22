import React, { useState } from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { Settings, Building2, CalendarDays, ListVideo, MonitorPlay, MonitorSmartphone, Map, LogOut, UserPlus, Loader2, UtensilsCrossed } from 'lucide-react';
import MarketingPanel from './MarketingPanel';
import AnimationPanel from './AnimationPanel';
import EnvironmentPanel from './EnvironmentPanel';
import ScreensPanel from './ScreensPanel';
import PlaylistPanel from './PlaylistPanel';
import MenuPanel from './MenuPanel';
import { useAuth } from '../../context/AuthContext';
import { useActiveOrg } from '../../hooks/useActiveOrg';
import { DEFAULT_ORG_ID } from '../../services/orgs';
import { grantAdminRole } from '../../services/admin';
import type { OrgRole } from '../../types/models';

function AddAdminForm() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setBusy(true);
    setMsg(null);
    try {
      await grantAdminRole(email.trim());
      setMsg({ type: 'ok', text: `${email.trim()} ya es administrador.` });
      setEmail('');
    } catch (err) {
      const text = (err as { message?: string }).message ?? 'No se pudo promocionar al usuario.';
      setMsg({ type: 'err', text });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <label className="flex items-center gap-1.5 text-xs font-medium text-gray-500">
        <UserPlus className="h-3.5 w-3.5" /> Añadir administrador
      </label>
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@hotel.com"
          className="min-w-0 flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm outline-none focus:border-gray-900"
        />
        <button
          type="submit"
          disabled={busy}
          className="flex items-center justify-center rounded-md bg-gray-900 px-2.5 py-1.5 text-white disabled:opacity-60"
          title="Promocionar a admin"
        >
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
        </button>
      </div>
      {msg && (
        <p className={`text-xs ${msg.type === 'ok' ? 'text-green-600' : 'text-red-600'}`}>{msg.text}</p>
      )}
    </form>
  );
}

interface Section {
  path: string;
  label: string;
  icon: React.ElementType;
  /** Rol que da acceso (los superadmins ven todo). */
  role: OrgRole;
  element: React.ReactNode;
}

const SECTIONS: Section[] = [
  { path: '', label: 'Configuración', icon: Settings, role: 'marketing', element: <MarketingPanel /> },
  { path: 'animation', label: 'Animación', icon: CalendarDays, role: 'animation', element: <AnimationPanel /> },
  { path: 'environment', label: 'Entorno y Sostenibilidad', icon: Map, role: 'entorno', element: <EnvironmentPanel /> },
  { path: 'screens', label: 'Pantallas', icon: MonitorSmartphone, role: 'pantallas', element: <ScreensPanel /> },
  { path: 'playlists', label: 'Playlists', icon: ListVideo, role: 'marketing', element: <PlaylistPanel /> },
  { path: 'menus', label: 'Cartas', icon: UtensilsCrossed, role: 'cocina', element: <MenuPanel /> },
];

export default function AdminDashboard() {
  const location = useLocation();
  const { user, signOutUser, isAdmin, roles } = useAuth();
  const activeOrg = useActiveOrg();

  const can = (role: OrgRole) => isAdmin || roles.includes(role);
  const allowed = SECTIONS.filter((s) => can(s.role));
  const firstAllowedPath = allowed.length > 0 ? `/admin/${allowed[0].path}`.replace(/\/$/, '') : '/';

  // Conserva ?org=... al navegar (así el superadmin no pierde el hotel activo).
  const withSearch = (pathname: string) => ({ pathname, search: location.search });

  return (
    <div className="flex h-screen w-full bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold">CMS Admin</h1>
          {(isAdmin || activeOrg !== DEFAULT_ORG_ID) && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
              <Building2 className="h-3.5 w-3.5" />
              Hotel: <span className="font-mono font-medium text-gray-700">{activeOrg}</span>
            </p>
          )}
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {allowed.map((section) => {
            const Icon = section.icon;
            const full = `/admin${section.path ? `/${section.path}` : ''}`;
            const active = location.pathname === full || (section.path === '' && location.pathname === '/admin');
            return (
              <Link
                key={section.path}
                to={withSearch(full)}
                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                  active ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{section.label}</span>
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              to="/console"
              className="flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors hover:bg-gray-100 text-gray-600"
            >
              <Building2 className="w-5 h-5" />
              <span>Consola (hoteles)</span>
            </Link>
          )}
        </nav>

        <div className="p-4 border-t border-gray-200 space-y-4">
          <Link to="/preview" target="_blank" className="flex items-center justify-center space-x-2 w-full py-2 bg-gray-900 text-white rounded-lg">
            <MonitorPlay className="w-4 h-4" />
            <span>Ver Tótem</span>
          </Link>

          {isAdmin && <AddAdminForm />}

          <div className="border-t border-gray-200 pt-3">
            <p className="mb-2 truncate text-xs text-gray-500" title={user?.email ?? ''}>
              Sesión: <span className="font-medium text-gray-700">{user?.email}</span>
            </p>
            <button
              onClick={signOutUser}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-gray-300 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <LogOut className="h-4 w-4" />
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-8">
        <Routes>
          {SECTIONS.map((section) => (
            <Route
              key={section.path}
              path={`/${section.path}`}
              element={
                can(section.role) ? (
                  section.element
                ) : (
                  <Navigate to={withSearch(firstAllowedPath)} replace />
                )
              }
            />
          ))}
        </Routes>
      </div>
    </div>
  );
}

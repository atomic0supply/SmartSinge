import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Settings, CalendarDays, ListVideo, MonitorPlay, MonitorSmartphone, Map, LogOut, UserPlus, Loader2, UtensilsCrossed } from 'lucide-react';
import MarketingPanel from './MarketingPanel';
import AnimationPanel from './AnimationPanel';
import EnvironmentPanel from './EnvironmentPanel';
import ScreensPanel from './ScreensPanel';
import PlaylistPanel from './PlaylistPanel';
import MenuPanel from './MenuPanel';
import { useAuth } from '../../context/AuthContext';
import { grantAdminRole } from '../../services/admin';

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

export default function AdminDashboard() {
  const location = useLocation();
  const { user, signOutUser } = useAuth();

  return (
    <div className="flex h-screen w-full bg-gray-50 text-gray-900 font-sans">
      {/* Sidebar */}
      <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-6 border-b border-gray-200">
          <h1 className="text-2xl font-bold">CMS Admin</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <Link
            to="/admin"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <Settings className="w-5 h-5" />
            <span>Configuración</span>
          </Link>
          <Link
            to="/admin/animation"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin/animation' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <CalendarDays className="w-5 h-5" />
            <span>Animación</span>
          </Link>
          <Link
            to="/admin/environment"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin/environment' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <Map className="w-5 h-5" />
            <span>Entorno y Sostenibilidad</span>
          </Link>
          <Link
            to="/admin/screens"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin/screens' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <MonitorSmartphone className="w-5 h-5" />
            <span>Pantallas</span>
          </Link>
          <Link
            to="/admin/playlists"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin/playlists' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <ListVideo className="w-5 h-5" />
            <span>Playlists</span>
          </Link>
          <Link
            to="/admin/menus"
            className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
              location.pathname === '/admin/menus' ? 'bg-blue-50 text-blue-700 font-medium' : 'hover:bg-gray-100'
            }`}
          >
            <UtensilsCrossed className="w-5 h-5" />
            <span>Cartas</span>
          </Link>
        </nav>

        <div className="p-4 border-t border-gray-200 space-y-4">
          <Link to="/preview" target="_blank" className="flex items-center justify-center space-x-2 w-full py-2 bg-gray-900 text-white rounded-lg">
            <MonitorPlay className="w-4 h-4" />
            <span>Ver Tótem</span>
          </Link>

          <AddAdminForm />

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
          <Route path="/" element={<MarketingPanel />} />
          <Route path="/animation" element={<AnimationPanel />} />
          <Route path="/environment" element={<EnvironmentPanel />} />
          <Route path="/screens" element={<ScreensPanel />} />
          <Route path="/playlists" element={<PlaylistPanel />} />
          <Route path="/menus" element={<MenuPanel />} />
        </Routes>
      </div>
    </div>
  );
}

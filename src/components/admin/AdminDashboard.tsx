import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { Settings, CalendarDays, MonitorPlay, Map } from 'lucide-react';
import MarketingPanel from './MarketingPanel';
import AnimationPanel from './AnimationPanel';
import EnvironmentPanel from './EnvironmentPanel';

export default function AdminDashboard() {
  const location = useLocation();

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
        </nav>
        <div className="p-4 border-t border-gray-200">
           <Link to="/" target="_blank" className="flex items-center justify-center space-x-2 w-full py-2 bg-gray-900 text-white rounded-lg">
             <MonitorPlay className="w-4 h-4" />
             <span>Ver Tótem</span>
           </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-8">
        <Routes>
          <Route path="/" element={<MarketingPanel />} />
          <Route path="/animation" element={<AnimationPanel />} />
          <Route path="/environment" element={<EnvironmentPanel />} />
        </Routes>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AdminArea from './components/admin/AdminArea';
import ConsolePanel from './components/console/ConsolePanel';
import TotemPreview from './components/TotemPreview';
import Login from './components/auth/Login';
import RequireAdmin from './components/auth/RequireAdmin';
import ScreenRouter from './components/ScreenRouter';
import PairingScreen from './components/PairingScreen';
import MobileMenu from './components/MobileMenu';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Tótem físico: resuelve su identidad (ruta → query → localStorage);
              sin identidad cae al tótem interactivo con el perfil default. */}
          <Route path="/" element={<ScreenRouter />} />
          <Route path="/s/:screenId" element={<ScreenRouter />} />
          <Route path="/pair" element={<PairingScreen />} />
          {/* Carta pública para móvil (destino del QR del menu-board). */}
          <Route path="/m/:menuId" element={<MobileMenu />} />
          {/* Vista previa a resolución del tótem (solo embebe `/` en un iframe). */}
          <Route path="/preview" element={<TotemPreview />} />
          <Route path="/login" element={<Login />} />
          {/* CMS: superadmins y empleados con rol; el org activo decide el perfil. */}
          <Route
            path="/admin/*"
            element={
              <RequireAdmin level="staff">
                <AdminArea />
              </RequireAdmin>
            }
          />
          {/* Consola LUMEN: hoteles, totems y cuentas. Solo superadmins. */}
          <Route
            path="/console"
            element={
              <RequireAdmin level="admin">
                <ConsolePanel />
              </RequireAdmin>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}


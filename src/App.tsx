/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom';
import TotemLayout from './components/TotemLayout';
import AdminDashboard from './components/admin/AdminDashboard';
import TotemPreview from './components/TotemPreview';
import Login from './components/auth/Login';
import RequireAdmin from './components/auth/RequireAdmin';
import { AppProvider } from './context/AppContext';
import { AuthProvider } from './context/AuthContext';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route
            path="/"
            element={
              <AppProvider>
                <TotemLayout />
              </AppProvider>
            }
          />
          {/* Vista previa a resolución del tótem (solo embebe `/` en un iframe). */}
          <Route path="/preview" element={<TotemPreview />} />
          <Route path="/login" element={<Login />} />
          <Route
            path="/admin/*"
            element={
              <RequireAdmin>
                <AppProvider>
                  <AdminDashboard />
                </AppProvider>
              </RequireAdmin>
            }
          />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}


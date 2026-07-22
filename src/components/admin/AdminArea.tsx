import React from 'react';
import AdminDashboard from './AdminDashboard';
import { AppProvider } from '../../context/AppContext';
import { useActiveOrg } from '../../hooks/useActiveOrg';

/**
 * Envoltorio del CMS: conecta el AppProvider al perfil del org activo
 * (el del empleado, o el elegido por el superadmin vía ?org=).
 * Debe montarse dentro de RequireAdmin para que la sesión esté resuelta.
 */
export default function AdminArea() {
  const activeOrg = useActiveOrg();
  return (
    <AppProvider profileId={activeOrg}>
      <AdminDashboard />
    </AppProvider>
  );
}

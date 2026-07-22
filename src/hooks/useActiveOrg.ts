import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_ORG_ID } from '../services/orgs';

/**
 * Org sobre el que trabaja el CMS:
 * - Empleado de hotel → siempre su propio org (claim del token).
 * - Superadmin → el query param `?org=...` (enlaces desde /console), o el
 *   org `default` (la instalación original) si no se indica.
 */
export function useActiveOrg(): string {
  const { isAdmin, orgId } = useAuth();
  const [searchParams] = useSearchParams();
  if (!isAdmin && orgId) return orgId;
  return searchParams.get('org') ?? DEFAULT_ORG_ID;
}

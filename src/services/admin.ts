import { httpsCallable } from 'firebase/functions';
import { functions } from '../firebase';

interface GrantAdminResult {
  ok: boolean;
  uid: string;
}

/**
 * Promociona a admin al usuario con el email dado. Solo funciona si el usuario
 * autenticado ya es admin (o es el email de bootstrap configurado en la
 * function). Requiere que el usuario objetivo exista en Firebase Authentication.
 */
export async function grantAdminRole(email: string): Promise<GrantAdminResult> {
  const callable = httpsCallable<{ email: string }, GrantAdminResult>(
    functions,
    'grantAdminRole',
  );
  const res = await callable({ email });
  return res.data;
}

import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { setGlobalOptions } from 'firebase-functions/v2';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

initializeApp();
setGlobalOptions({ region: 'us-central1', maxInstances: 10 });

/**
 * Callable to promote a user to admin. Only callable by an existing admin
 * (or by the first bootstrapped admin via the BOOTSTRAP_ADMIN_EMAIL env var).
 */
export const grantAdminRole = onCall(async (request) => {
  const callerToken = request.auth?.token;
  const callerIsAdmin = callerToken?.admin === true;

  const bootstrapEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
  const isBootstrap =
    !!bootstrapEmail && request.auth?.token.email === bootstrapEmail;

  if (!callerIsAdmin && !isBootstrap) {
    throw new HttpsError('permission-denied', 'Only admins can grant admin role.');
  }

  const targetEmail = request.data?.email as string | undefined;
  if (!targetEmail) {
    throw new HttpsError('invalid-argument', 'email is required');
  }

  const user = await getAuth().getUserByEmail(targetEmail);
  await getAuth().setCustomUserClaims(user.uid, { admin: true });
  await getFirestore().collection('admins').doc(user.uid).set({
    email: user.email,
    grantedAt: new Date().toISOString(),
    grantedBy: request.auth?.uid ?? 'bootstrap',
  });

  return { ok: true, uid: user.uid };
});

import { NextResponse, type NextRequest } from 'next/server';
import { adminAuth, adminDatabase, adminFirestore, isAdminConfigured } from '@/lib/firebase/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/**
 * POST /api/session/verify
 * Header: Authorization: Bearer <Firebase ID token>
 * Verifies the token with the Admin SDK and returns the caller's Firestore
 * `/users/{uid}` profile plus their tenant permission entry — useful for
 * server-side role checks and external integrations.
 */
export async function POST(req: NextRequest) {
  if (!isAdminConfigured) {
    return NextResponse.json({ error: 'Firebase Admin SDK is not configured on this server.' }, { status: 501 });
  }
  const header = req.headers.get('authorization') || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return NextResponse.json({ error: 'Missing bearer token' }, { status: 401 });

  try {
    const decoded = await adminAuth().verifyIdToken(token, true);
    const snap = await adminFirestore().collection('users').doc(decoded.uid).get();
    if (!snap.exists) return NextResponse.json({ uid: decoded.uid, profile: null, permission: null });
    const profile = snap.data() as { env: string; superUserId: string };
    const perm = await adminDatabase().ref(`${profile.env}/${profile.superUserId}/permissions/${decoded.uid}`).get();
    return NextResponse.json({
      uid: decoded.uid,
      profile,
      isOwner: profile.superUserId === decoded.uid,
      permission: perm.val()
    });
  } catch (e) {
    return NextResponse.json({ error: 'Invalid or expired token', detail: (e as Error).message }, { status: 401 });
  }
}


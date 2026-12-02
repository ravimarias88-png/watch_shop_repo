import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/** GET /api/health — reports runtime configuration (no secrets). */
export async function GET() {
  const clientConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL
  );
  const adminConfigured = Boolean(
    process.env.FIREBASE_ADMIN_PROJECT_ID && process.env.FIREBASE_ADMIN_CLIENT_EMAIL && process.env.FIREBASE_ADMIN_PRIVATE_KEY
  );
  return NextResponse.json({
    app: 'capital-watch',
    status: 'ok',
    mode: clientConfigured ? 'firebase' : 'demo',
    firebaseClient: clientConfigured,
    firebaseAdmin: adminConfigured,
    time: new Date().toISOString()
  });
}


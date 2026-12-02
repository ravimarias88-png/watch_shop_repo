// Firebase Admin SDK (server-only — never import from client components). Used by API route handlers to verify ID
// tokens and read the Firestore `/users` collection with elevated privileges.
import { cert, getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getDatabase } from 'firebase-admin/database';

export const isAdminConfigured = Boolean(
  process.env.FIREBASE_ADMIN_PROJECT_ID &&
    process.env.FIREBASE_ADMIN_CLIENT_EMAIL &&
    process.env.FIREBASE_ADMIN_PRIVATE_KEY
);

let adminApp: App | null = null;

export function getAdminApp(): App {
  if (!isAdminConfigured) throw new Error('Firebase Admin SDK is not configured');
  if (adminApp) return adminApp;
  adminApp = getApps().length
    ? getApp()
    : initializeApp({
        credential: cert({
          projectId: process.env.FIREBASE_ADMIN_PROJECT_ID,
          clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL,
          privateKey: (process.env.FIREBASE_ADMIN_PRIVATE_KEY || '').replace(/\\n/g, '\n')
        }),
        databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL
      });
  return adminApp;
}

export const adminAuth = () => getAuth(getAdminApp());
export const adminFirestore = () => getFirestore(getAdminApp());
export const adminDatabase = () => getDatabase(getAdminApp());

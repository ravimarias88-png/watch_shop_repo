'use client';
// Firebase Web SDK client (lazy, browser-only). When env vars are missing the
// app falls back to DEMO MODE with a local real-time store.
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import { getAuth, type Auth } from 'firebase/auth';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getDatabase, type Database } from 'firebase/database';

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL
};

export const isFirebaseConfigured = Boolean(
  config.apiKey && config.authDomain && config.projectId && config.appId && config.databaseURL
);

interface FirebaseClients {
  app: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  db: Database;
}

let clients: FirebaseClients | null = null;

export function getFirebase(): FirebaseClients {
  if (!isFirebaseConfigured) throw new Error('Firebase is not configured. Running in demo mode.');
  if (clients) return clients;
  const app = getApps().length ? getApp() : initializeApp(config);
  clients = { app, auth: getAuth(app), firestore: getFirestore(app), db: getDatabase(app) };
  return clients;
}


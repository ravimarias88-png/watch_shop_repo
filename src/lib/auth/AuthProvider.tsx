'use client';
// ============================================================================
// Authentication: Firebase Auth (Email/Password + Google OAuth) with a fully
// local DEMO mode (role presets + PINs) used when Firebase isn't configured or
// for one-click "Instant Preview" access.
// Firestore holds ONLY /users/{uid}; it is mirrored to RTDB /users/{uid}.
// ============================================================================
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  updateProfile,
  type User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, set } from 'firebase/database';
import { getFirebase, isFirebaseConfigured } from '../firebase/client';
import { USERS_COLLECTION, rtdbUserPath, tenantNodePath } from '../firebase/paths';
import { mapUserProfile } from '../firebase/mappers';
import { DEMO_PRESETS, DEMO_TENANT_ID } from '../seed';
import { registerSchema, zodMessage, type RegisterInput } from '../schemas';
import type { Env, JoinRequest, UserProfile } from '../types';
import { DEFAULT_COUNTERS } from '../types';
import { createLocalBackend } from '../data/backend';
import { uid as makeUid } from '../format';

export type AuthMode = 'firebase' | 'demo';
export type AuthStatus = 'loading' | 'signedOut' | 'needsProfile' | 'signedIn';

export interface Session {
  mode: AuthMode;
  uid: string;
  profile: UserProfile;
  env: Env;
  superUserId: string;
  isOwner: boolean;
}

interface AuthContextValue {
  status: AuthStatus;
  session: Session | null;
  firebaseEnabled: boolean;
  pendingEmail: string | null;
  signInWithEmail: (email: string, password: string, remember?: boolean) => Promise<Session | null>;
  signInWithGoogle: () => Promise<void>;
  signInDemo: (presetId: string, env?: Env) => Promise<Session>;
  register: (input: RegisterInput) => Promise<void>;
  completeProfile: (input: Omit<RegisterInput, 'email' | 'password'>) => Promise<void>;
  signOut: () => Promise<void>;
  switchEnv: (env: Env) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// ---------------------------------------------------------------------------
// Demo-mode persistence
// ---------------------------------------------------------------------------
const DEMO_SESSION_KEY = 'cw:demo:session';
const DEMO_USERS_KEY = 'cw:demo:users';
const ENV_KEY = (uid: string) => `cw:env:${uid}`;

type DemoUser = UserProfile & { password: string };

function readDemoUsers(): Record<string, DemoUser> {
  let users: Record<string, DemoUser> = {};
  try {
    users = JSON.parse(localStorage.getItem(DEMO_USERS_KEY) || '{}');
  } catch {
    users = {};
  }
  // Always ensure the 4 Capital Watch presets exist
  DEMO_PRESETS.forEach((p) => {
    if (!users[p.uid]) {
      users[p.uid] = {
        uid: p.uid,
        displayName: p.displayName,
        email: p.email,
        password: p.pin,
        role: p.role,
        env: 'Live',
        superUserId: DEMO_TENANT_ID,
        tenantName: 'Capital Watch',
        assignedCounter: p.counter,
        createdAt: 0
      };
    }
  });
  return users;
}
const writeDemoUsers = (users: Record<string, DemoUser>) => localStorage.setItem(DEMO_USERS_KEY, JSON.stringify(users));

function buildSession(mode: AuthMode, profile: UserProfile): Session {
  let env: Env = profile.env;
  const isOwner = profile.superUserId === profile.uid;
  if (isOwner) {
    const stored = typeof window !== 'undefined' ? localStorage.getItem(ENV_KEY(profile.uid)) : null;
    if (stored === 'Live' || stored === 'Test') env = stored;
  }
  return { mode, uid: profile.uid, profile, env, superUserId: profile.superUserId, isOwner };
}

const friendlyAuthError = (e: unknown): string => {
  const code = (e as { code?: string })?.code || '';
  if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) return 'Invalid email or password.';
  if (code.includes('email-already-in-use')) return 'This email is already registered. Please sign in instead.';
  if (code.includes('popup-closed')) return 'Google sign-in was cancelled.';
  if (code.includes('network')) return 'Network error — check your connection and retry.';
  if (code.includes('too-many-requests')) return 'Too many attempts. Please wait a moment and retry.';
  return (e as Error)?.message || 'Authentication failed.';
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const demoActive = useRef(false);

  const startDemoSession = useCallback((user: DemoUser, storage: Storage = localStorage) => {
    demoActive.current = true;
    storage.setItem(DEMO_SESSION_KEY, JSON.stringify({ uid: user.uid }));
    const s = buildSession('demo', user);
    setSession(s);
    setStatus('signedIn');
    return s;
  }, []);

  // --- bootstrap: restore demo session, and always listen to Firebase Auth ---
  useEffect(() => {
    let restored = false;
    try {
      const raw = localStorage.getItem(DEMO_SESSION_KEY) || sessionStorage.getItem(DEMO_SESSION_KEY);
      if (raw) {
        const { uid } = JSON.parse(raw) as { uid: string };
        const user = readDemoUsers()[uid];
        if (user) {
          demoActive.current = true;
          restored = true;
          setSession(buildSession('demo', user));
          setStatus('signedIn');
        }
      }
    } catch {
      /* ignore */
    }

    if (!isFirebaseConfigured) {
      if (!restored) setStatus('signedOut');
      return;
    }
    const { auth, firestore } = getFirebase();
    const unsub = onAuthStateChanged(auth, async (user: User | null) => {
      if (!user) {
        if (!demoActive.current) {
          setSession(null);
          setStatus('signedOut');
        }
        return;
      }
      demoActive.current = false;
      try {
        const snap = await getDoc(doc(firestore, USERS_COLLECTION, user.uid));
        if (snap.exists()) {
          setSession(buildSession('firebase', mapUserProfile(user.uid, snap.data())));
          setStatus('signedIn');
        } else {
          setPendingEmail(user.email);
          setStatus('needsProfile');
        }
      } catch (e) {
        console.error(e);
        setStatus('signedOut');
      }
    });
    return () => unsub();
  }, []);

  // ---------------------------------------------------------------------------
  const persistProfile = useCallback(async (profile: UserProfile) => {
    const { firestore, db } = getFirebase();
    await setDoc(doc(firestore, USERS_COLLECTION, profile.uid), profile);
    await set(ref(db, rtdbUserPath(profile.uid)), profile);
    if (profile.superUserId !== profile.uid) {
      const req: JoinRequest = { userId: profile.uid, displayName: profile.displayName, email: profile.email, role: profile.role, requestedAt: Date.now() };
      await set(ref(db, tenantNodePath(profile.env, profile.superUserId, 'joinRequests', profile.uid)), req);
    }
  }, []);

  const signInWithEmail = useCallback<AuthContextValue['signInWithEmail']>(async (email, password, remember = true) => {
    const id = email.trim().toLowerCase();
    // Demo credentials always work (instant preview), even when Firebase is configured.
    const demoUser = Object.values(readDemoUsers()).find(
      (u) => u.email.toLowerCase() === id || u.email.split('@')[0].toLowerCase() === id
    );
    if (demoUser && (!isFirebaseConfigured || demoUser.uid.startsWith('demo-') || demoUser.uid.startsWith('local-'))) {
      if (demoUser.password !== password) throw new Error('Incorrect password / PIN for this terminal.');
      return startDemoSession(demoUser, remember ? localStorage : sessionStorage);
    }
    if (!isFirebaseConfigured) throw new Error('No account found for this email / terminal ID.');
    try {
      const { auth } = getFirebase();
      await signInWithEmailAndPassword(auth, email.trim(), password);
      return null; // onAuthStateChanged completes the session
    } catch (e) {
      throw new Error(friendlyAuthError(e));
    }
  }, [startDemoSession]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured) throw new Error('Google OAuth requires Firebase configuration (.env.local). Use a demo preset instead.');
    try {
      const { auth } = getFirebase();
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (e) {
      throw new Error(friendlyAuthError(e));
    }
  }, []);

  const signInDemo = useCallback<AuthContextValue['signInDemo']>(async (presetId, env) => {
    const preset = DEMO_PRESETS.find((p) => p.id === presetId) || DEMO_PRESETS[0];
    const user = readDemoUsers()[preset.uid];
    if (env && user.superUserId === user.uid) localStorage.setItem(ENV_KEY(user.uid), env);
    return startDemoSession(user);
  }, [startDemoSession]);

  const register = useCallback<AuthContextValue['register']>(async (input) => {
    const res = registerSchema.safeParse(input);
    if (!res.success) throw new Error(zodMessage(res.error));
    const p = res.data;

    if (!isFirebaseConfigured) {
      const users = readDemoUsers();
      if (Object.values(users).some((u) => u.email.toLowerCase() === p.email.toLowerCase())) {
        throw new Error('This email is already registered. Please sign in instead.');
      }
      const newUid = makeUid('local');
      const superUserId = p.role === 'Owner' ? newUid : p.tenantId || DEMO_TENANT_ID;
      const profile: DemoUser = {
        uid: newUid,
        displayName: p.displayName,
        email: p.email,
        password: p.password,
        role: p.role,
        env: p.env,
        superUserId,
        tenantName: p.role === 'Owner' ? p.tenantName : 'Capital Watch',
        assignedCounter: DEFAULT_COUNTERS[0],
        createdAt: Date.now()
      };
      users[newUid] = profile;
      writeDemoUsers(users);
      if (p.role !== 'Owner') {
        const backend = createLocalBackend(p.env, superUserId);
        const req: JoinRequest = { userId: newUid, displayName: p.displayName, email: p.email, role: p.role, requestedAt: Date.now() };
        await backend.update({ [`joinRequests/${newUid}`]: req });
      }
      startDemoSession(profile);
      return;
    }

    try {
      const { auth } = getFirebase();
      const cred = await createUserWithEmailAndPassword(auth, p.email, p.password);
      await updateProfile(cred.user, { displayName: p.displayName });
      const profile: UserProfile = {
        uid: cred.user.uid,
        displayName: p.displayName,
        email: p.email,
        role: p.role,
        env: p.env,
        superUserId: p.role === 'Owner' ? cred.user.uid : p.tenantId,
        tenantName: p.role === 'Owner' ? p.tenantName : 'Capital Watch',
        assignedCounter: DEFAULT_COUNTERS[0],
        createdAt: Date.now()
      };
      await persistProfile(profile);
      setSession(buildSession('firebase', profile));
      setStatus('signedIn');
    } catch (e) {
      throw new Error(friendlyAuthError(e));
    }
  }, [persistProfile, startDemoSession]);

  const completeProfile = useCallback<AuthContextValue['completeProfile']>(async (input) => {
    if (!isFirebaseConfigured) throw new Error('Profile completion is only needed for Firebase sign-ins.');
    const { auth } = getFirebase();
    const user = auth.currentUser;
    if (!user) throw new Error('Session expired. Please sign in again.');
    const res = registerSchema.safeParse({ ...input, email: user.email || 'user@example.com', password: 'oauth-user' });
    if (!res.success) throw new Error(zodMessage(res.error));
    const p = res.data;
    const profile: UserProfile = {
      uid: user.uid,
      displayName: p.displayName,
      email: user.email || '',
      role: p.role,
      env: p.env,
      superUserId: p.role === 'Owner' ? user.uid : p.tenantId,
      tenantName: p.role === 'Owner' ? p.tenantName : 'Capital Watch',
      assignedCounter: DEFAULT_COUNTERS[0],
      createdAt: Date.now()
    };
    await persistProfile(profile);
    setSession(buildSession('firebase', profile));
    setPendingEmail(null);
    setStatus('signedIn');
  }, [persistProfile]);

  const signOut = useCallback(async () => {
    demoActive.current = false;
    localStorage.removeItem(DEMO_SESSION_KEY);
    sessionStorage.removeItem(DEMO_SESSION_KEY);
    if (isFirebaseConfigured) {
      try {
        await fbSignOut(getFirebase().auth);
      } catch {
        /* ignore */
      }
    }
    setSession(null);
    setStatus('signedOut');
  }, []);

  const switchEnv = useCallback((env: Env) => {
    setSession((s) => {
      if (!s || !s.isOwner) return s;
      localStorage.setItem(ENV_KEY(s.uid), env);
      return { ...s, env };
    });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      session,
      firebaseEnabled: isFirebaseConfigured,
      pendingEmail,
      signInWithEmail,
      signInWithGoogle,
      signInDemo,
      register,
      completeProfile,
      signOut,
      switchEnv
    }),
    [status, session, pendingEmail, signInWithEmail, signInWithGoogle, signInDemo, register, completeProfile, signOut, switchEnv]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

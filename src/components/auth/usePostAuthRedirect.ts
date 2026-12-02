'use client';
// Post-auth role routing: Owner/Manager → Live Dashboard; Cashiers → POS,
// locked to their assigned counter (the stored terminal counter is reset).
import { useCallback, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';

export function usePostAuthRedirect() {
  const { status, session } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const freshSignIn = useRef(false);

  const markFreshSignIn = useCallback(() => {
    freshSignIn.current = true;
  }, []);

  useEffect(() => {
    if (status === 'needsProfile') {
      router.replace('/register?complete=1');
      return;
    }
    if (status !== 'signedIn' || !session) return;
    if (freshSignIn.current) {
      localStorage.removeItem(`cw:counter:${session.env}:${session.superUserId}:${session.uid}`);
    }
    const next = params.get('next');
    const isCashier = session.profile.role === 'Cashier';
    const target = next && next.startsWith('/') && !next.startsWith('//') && !isCashier ? next : isCashier ? '/pos' : '/dashboard';
    router.replace(target);
  }, [status, session, router, params]);

  return { status, markFreshSignIn };
}


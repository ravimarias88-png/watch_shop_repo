'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';
import { FullScreenLoader } from '@/components/shared/Gates';

export default function Home() {
  const { status } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (status === 'signedIn') router.replace('/dashboard');
    else if (status === 'needsProfile') router.replace('/register?complete=1');
    else if (status === 'signedOut') router.replace('/login');
  }, [status, router]);
  return <FullScreenLoader label="Loading Capital Watch…" />;
}


import { Suspense } from 'react';
import { RegisterView } from '@/components/auth/RegisterView';

export const metadata = { title: 'Create Account — Capital Watch' };

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <RegisterView />
    </Suspense>
  );
}


'use client';
// Unified sunlit split-screen animated login & SaaS buyer showcase.
import React, { useState } from 'react';
import { SunlitCanvas } from './SunlitCanvas';
import { LoginShowcase } from './LoginShowcase';
import { LoginPanel } from './LoginPanel';
import { PricingModal } from './PricingModal';
import { usePostAuthRedirect } from './usePostAuthRedirect';
import { FullScreenLoader } from '@/components/shared/Gates';

export function LoginView() {
  const [pricingOpen, setPricingOpen] = useState(false);
  const { status, markFreshSignIn } = usePostAuthRedirect();

  if (status === 'loading') return <FullScreenLoader label="Loading Capital Watch…" />;
  if (status === 'signedIn') return <FullScreenLoader label="Opening your workspace…" />;

  return (
    <SunlitCanvas>
      <LoginShowcase onOpenPricing={() => setPricingOpen(true)} />
      <LoginPanel onOpenPricing={() => setPricingOpen(true)} onSignedIn={markFreshSignIn} />
      <PricingModal open={pricingOpen} onClose={() => setPricingOpen(false)} />
    </SunlitCanvas>
  );
}


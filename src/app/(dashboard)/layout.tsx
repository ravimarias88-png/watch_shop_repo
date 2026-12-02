'use client';
// Authenticated workspace shell: auth guard → tenant real-time provider →
// UI + POS state → persistent sidebar / header + global modals.
import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/AuthProvider';
import { TenantProvider, useTenant } from '@/lib/data/TenantProvider';
import { UIProvider } from '@/lib/ui/UIProvider';
import { PosProvider } from '@/lib/pos/PosProvider';
import { Sidebar, MobileDrawer } from '@/components/shared/Sidebar';
import { Header } from '@/components/shared/Header';
import { CommandPalette } from '@/components/shared/CommandPalette';
import { NotificationCenter } from '@/components/shared/NotificationCenter';
import { BarcodeLabelModal, CreditNoteModal, ReceiptModal } from '@/components/shared/PrintModals';
import { AccountInactive, FullScreenLoader, PendingApproval, TenantError } from '@/components/shared/Gates';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';

function Workspace({ children }: { children: React.ReactNode }) {
  const { ready, access, session, myPermission } = useTenant();
  if (access === 'pending') return <PendingApproval />;
  if (access === 'inactive') return <AccountInactive />;
  if (access === 'error') return <TenantError />;
  if (!ready) return <FullScreenLoader label="Syncing live shop data…" />;

  const initialCounter = myPermission?.assignedCounter || session.profile.assignedCounter;
  return (
    <UIProvider initialCounter={initialCounter} storageKey={`${session.env}:${session.superUserId}:${session.uid}`}>
      <PosProvider>
        <div className="min-h-screen bg-transparent text-slate-800 flex flex-col lg:flex-row">
          <Sidebar />
          <MobileDrawer />
          <div className="flex-1 lg:pl-64 flex flex-col min-h-screen bg-white/25 min-w-0">
            <Header />
            <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
              <ErrorBoundary>{children}</ErrorBoundary>
            </main>
          </div>
        </div>
        <CommandPalette />
        <NotificationCenter />
        <ReceiptModal />
        <CreditNoteModal />
        <BarcodeLabelModal />
      </PosProvider>
    </UIProvider>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { status, session } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (status === 'signedOut') router.replace(`/login?next=${encodeURIComponent(pathname)}`);
    if (status === 'needsProfile') router.replace('/register?complete=1');
  }, [status, router, pathname]);

  if (status !== 'signedIn' || !session) return <FullScreenLoader label="Verifying session…" />;

  return (
    <TenantProvider key={`${session.mode}:${session.env}:${session.superUserId}:${session.uid}`} session={session}>
      <Workspace>{children}</Workspace>
    </TenantProvider>
  );
}


import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { DebtorsView } from '@/components/ledgers/DebtorsView';

export default function DebtorsPage() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="debtors">
        <DebtorsView />
      </ModuleGuard>
    </Suspense>
  );
}

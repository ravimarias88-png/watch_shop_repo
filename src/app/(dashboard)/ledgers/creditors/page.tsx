import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { CreditorsView } from '@/components/ledgers/CreditorsView';

export default function CreditorsPage() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="creditors">
        <CreditorsView />
      </ModuleGuard>
    </Suspense>
  );
}

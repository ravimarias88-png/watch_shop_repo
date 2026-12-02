import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { ReturnsView } from '@/components/returns/ReturnsView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="returns">
        <ReturnsView />
      </ModuleGuard>
    </Suspense>
  );
}

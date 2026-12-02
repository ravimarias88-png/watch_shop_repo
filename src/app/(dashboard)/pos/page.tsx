import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { PosView } from '@/components/pos/PosView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="pos">
        <PosView />
      </ModuleGuard>
    </Suspense>
  );
}

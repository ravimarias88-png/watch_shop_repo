import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { ReportsView } from '@/components/reports/ReportsView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="reports">
        <ReportsView />
      </ModuleGuard>
    </Suspense>
  );
}

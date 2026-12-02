import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { DashboardView } from '@/components/dashboard/DashboardView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="dashboard">
        <DashboardView />
      </ModuleGuard>
    </Suspense>
  );
}

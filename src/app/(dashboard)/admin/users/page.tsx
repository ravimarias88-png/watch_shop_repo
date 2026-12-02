import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { UsersView } from '@/components/admin/UsersView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="users">
        <UsersView />
      </ModuleGuard>
    </Suspense>
  );
}

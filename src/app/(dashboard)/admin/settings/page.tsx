import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { SettingsView } from '@/components/admin/SettingsView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="settings">
        <SettingsView />
      </ModuleGuard>
    </Suspense>
  );
}

import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { InventoryView } from '@/components/inventory/InventoryView';

export default function InventoryPage() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="inventory">
        <InventoryView />
      </ModuleGuard>
    </Suspense>
  );
}

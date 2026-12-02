import { Suspense } from 'react';
import { ModuleGuard } from '@/components/shared/Gates';
import { ExpensesView } from '@/components/expenses/ExpensesView';

export default function Page() {
  return (
    <Suspense fallback={null}>
      <ModuleGuard module="expenses">
        <ExpensesView />
      </ModuleGuard>
    </Suspense>
  );
}

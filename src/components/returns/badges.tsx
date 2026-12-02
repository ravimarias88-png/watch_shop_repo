'use client';
// Shared badges for the invoices & returns module.
import React from 'react';
import type { InvoiceStatus, SaleMode } from '@/lib/types';
import { Badge } from '@/components/ui/primitives';

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  COMPLETED: 'Completed',
  PARTIAL_RETURN: 'Partial Return',
  RETURNED: 'Returned'
};

export function StatusBadge({ status }: { status: InvoiceStatus }) {
  const tone = status === 'COMPLETED' ? 'emerald' : status === 'PARTIAL_RETURN' ? 'amber' : 'rose';
  return <Badge tone={tone}>{status}</Badge>;
}

export function ModeBadge({ mode }: { mode: SaleMode }) {
  return <Badge tone={mode === 'WHOLESALE' ? 'emerald' : 'amber'}>{mode}</Badge>;
}

export const counterShort = (c: string) => c.split(' - ')[0] || c;

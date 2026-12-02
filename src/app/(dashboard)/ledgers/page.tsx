import { redirect } from 'next/navigation';

export default function LedgersIndexPage() {
  redirect('/ledgers/debtors');
}

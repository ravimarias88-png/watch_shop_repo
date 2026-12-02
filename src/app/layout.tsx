import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import './globals.css';
import { Providers } from './providers';
import { HexBackground } from '@/components/shared/HexBackground';

export const metadata: Metadata = {
  title: 'Capital Watch — Wholesale & Retail Watch POS',
  description:
    'Capital Watch, Pettah: multi-counter wholesale & retail POS, watch inventory with barcodes, debtors & creditors ledgers, and owner mobile command dashboard.',
  applicationName: 'Capital Watch SaaS'
};

export const viewport: Viewport = {
  themeColor: '#D97706',
  width: 'device-width',
  initialScale: 1
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased bg-transparent text-slate-800 selection:bg-amber-400 selection:text-white">
        <HexBackground />
        <div className="relative z-10 min-h-screen">
          <Providers>{children}</Providers>
        </div>
      </body>
    </html>
  );
}

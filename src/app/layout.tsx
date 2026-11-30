import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { ServiceWorker } from '@/components/ServiceWorker';
import './globals.css';

// Every page carries a per-request CSP nonce (see middleware.ts), so nothing is prerendered.
export const dynamic = 'force-dynamic';

const sans = localFont({ src: './fonts/GeistVF.woff', variable: '--font-sans', weight: '100 900', display: 'swap' });
const mono = localFont({ src: './fonts/GeistMonoVF.woff', variable: '--font-mono', weight: '100 900', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'Upasthiti — attendance you can verify', template: '%s · Upasthiti' },
  description:
    'Students check in by scanning a code that changes every 10 seconds. Each check-in is signed on the phone and every class is sealed, so records can be checked and never quietly edited.',
  applicationName: 'Upasthiti',
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f7f5' },
    { media: '(prefers-color-scheme: dark)', color: '#0f0f11' },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh font-sans">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow-pop"
        >
          Skip to content
        </a>
        {children}
        <ServiceWorker />
      </body>
    </html>
  );
}

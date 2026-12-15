import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, IBM_Plex_Mono } from 'next/font/google';
import { I18nProvider } from '@/components/I18nProvider';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-sans',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Sage X3 LedgerPilot — Automatización Contable y Gobernanza HITL',
  description:
    'Plataforma operativa de automatización contable, servidor MCP y control Human-in-the-Loop para Sage X3.',
  openGraph: {
    title: 'Sage X3 LedgerPilot — Automatización Contable y Gobernanza HITL',
    description:
      'Plataforma operativa de automatización contable, servidor MCP y control Human-in-the-Loop para Sage X3.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sage X3 LedgerPilot — Automatización Contable y Gobernanza HITL',
    description:
      'Plataforma operativa de automatización contable, servidor MCP y control Human-in-the-Loop para Sage X3.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="es"
      className={`${plusJakarta.variable} ${dmSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body
        className="bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-100 selection:text-blue-900"
        suppressHydrationWarning
      >
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}

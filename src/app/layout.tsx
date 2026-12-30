import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import './globals.css';
import AppSetup from '../components/app-setup';
import { siteUrl } from '../lib/site';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'ChengetAi Market | Harare and Domboshava business directory',
    template: '%s | ChengetAi Market',
  },
  description: 'Discover shops, markets, services, products and local sellers across Harare and Domboshava, Zimbabwe.',
  applicationName: 'ChengetAi Market',
  appleWebApp: { capable: true, title: 'ChengetAi', statusBarStyle: 'default' },
  category: 'local business directory',
  keywords: [
    'Harare businesses',
    'Domboshava businesses',
    'Harare marketplace',
    'Domboshava marketplace',
    'Showground shops',
    'Chirodzero businesses',
    'Mungate businesses',
    'Mverechena shops',
    'Zimbabwe local marketplace',
    'local products and services',
  ],
  openGraph: {
    title: 'ChengetAi Market | Find local businesses and services',
    description: 'Discover local shops, markets, products and services around Harare and Domboshava, Zimbabwe.',
    type: 'website',
    locale: 'en_ZW',
    siteName: 'ChengetAi Market',
  },
  twitter: {
    card: 'summary',
    title: 'ChengetAi Market | Harare and Domboshava',
    description: 'Discover local businesses, products and services around Harare and Domboshava, Zimbabwe.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = { themeColor: '#153d2b', viewportFit: 'cover' };

// The browser may offer installation before the page's own code has started.
const catchInstall = `addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.installEvent=e;dispatchEvent(new Event('installready'))})`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-ZW"><body><script dangerouslySetInnerHTML={{ __html: catchInstall }}/><AppSetup/>{children}</body></html>;
}

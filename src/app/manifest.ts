import type { MetadataRoute } from 'next';
import { marketplace } from '../lib/features';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/', name: 'ChengetAi Market', short_name: 'ChengetAi', description: 'Find shops, markets and services in Domboshava.',
    start_url: '/', scope: '/', display: 'standalone', background_color: '#f7f6f0', theme_color: '#153d2b', lang: 'en-ZW',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: marketplace ? [{ name: 'Sell something', url: '/marketplace/sell' }, { name: 'My items', url: '/marketplace/mine' }] : [],
  };
}

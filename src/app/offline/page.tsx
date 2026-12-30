import type { Metadata } from 'next';
import { WifiOff } from 'lucide-react';

export const metadata: Metadata = { title: 'No connection', robots: { index: false } };

export default function OfflinePage() {
  return <main className="market narrow"><div className="empty"><WifiOff/><b>No internet connection</b><p>This page needs a connection. The business directory still works, including phone numbers.</p><a className="button primary" href="/">Open the directory</a></div></main>;
}

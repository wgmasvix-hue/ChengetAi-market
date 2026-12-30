import type { Metadata } from 'next';
import OfflineMessage from '../../components/offline-message';

export const metadata: Metadata = { title: 'No connection', robots: { index: false } };

export default function OfflinePage() {
  return <main className="market narrow"><OfflineMessage/></main>;
}

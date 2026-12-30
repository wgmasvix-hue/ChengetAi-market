import { notFound } from 'next/navigation';
import { onlineSubmissions } from '../../../../../lib/features';
import ManageShop from '../../../../../components/manage-shop';

// Checked here too: the account layout alone answers a dynamic page with 200.
export default async function ManageBusinessPage({ params }: { params: Promise<{ slug: string }> }) {
  if (!onlineSubmissions) notFound();
  return <ManageShop slug={(await params).slug}/>;
}

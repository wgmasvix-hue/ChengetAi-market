import { notFound } from 'next/navigation';
import { onlineSubmissions } from '../../../lib/features';

// These pages need sign-in, so they do not exist until Supabase is configured.
export default function AccountLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!onlineSubmissions) notFound();
  return children;
}

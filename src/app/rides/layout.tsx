import '../previews.css';
import { notFound } from 'next/navigation';
import { showPreviews } from '../../lib/features';

export default function RidesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  if (!showPreviews) notFound();
  return children;
}

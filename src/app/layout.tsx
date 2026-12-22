import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'ChengetAi Market | Find local businesses', description: 'Discover local businesses around Domboshava.' };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
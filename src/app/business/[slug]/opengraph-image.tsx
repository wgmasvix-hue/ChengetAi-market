import { ImageResponse } from 'next/og';
import { businesses, businessPlace, slugOf } from '../../../lib/businesses';
import { loadBusinesses } from '../../../lib/directory';

// The picture shown when a business link is shared on WhatsApp or Facebook.
export const alt = 'Business name and area on ChengetAi Market';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const generateStaticParams = () => businesses.map(b => ({ slug: slugOf(b) }));

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = (await loadBusinesses()).find(b => slugOf(b) === slug);
  if (!business) return new Response('Not found', { status: 404 });
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, background: '#153d2b', color: '#fff' }}>
      <div style={{ fontSize: 36, color: '#d6a94c' }}>ChengetAi Market</div>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div style={{ fontSize: business.name.length > 26 ? 72 : 92, lineHeight: 1.1 }}>{business.name}</div>
        <div style={{ fontSize: 40, marginTop: 24, color: '#d5e3d3' }}>{business.cat}</div>
      </div>
      <div style={{ fontSize: 40 }}>{businessPlace(business)}</div>
    </div>, size);
}

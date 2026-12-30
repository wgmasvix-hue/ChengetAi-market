import { businesses, slugOf, type Business } from './businesses';
import { onlineSubmissions } from './features';

type Row = { slug: string; name: string; category: string; area: string; landmark: string | null; address: string | null; phone: string | null;
  description: string | null; opening_hours: { text?: string } | null; verification_status: string };

// The listings in businesses.ts, plus those approved on the review page. An
// approved business with the same slug replaces the original listing.
export async function loadBusinesses(): Promise<Business[]> {
  if (!onlineSubmissions) return businesses;
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/business_profiles?select=slug,name,category,area,landmark,address,phone,description,opening_hours,verification_status&listing_status=eq.published&order=slug`,
      { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! }, next: { revalidate: 60 } });
    if (!response.ok) throw new Error(`Approved businesses could not be loaded (${response.status}).`);
    const approved = new Map((await response.json() as Row[]).map(row => [row.slug, row]));
    const merge = (row: Row, original?: Business): Business => {
      const confirmed = row.verification_status === 'owner_verified';
      return {
        slug: row.slug, name: row.name, cat: row.category, hub: row.area, detail: row.landmark ?? row.address ?? row.area, confirmed,
        source: confirmed ? 'Owner' : original?.source ?? 'Community suggestion', phone: row.phone ?? undefined, description: row.description ?? undefined,
        hours: row.opening_hours?.text, address: row.address ?? undefined, rating: original?.rating,
      };
    };
    const listed = businesses.map(b => {
      const row = approved.get(slugOf(b));
      approved.delete(slugOf(b));
      return row ? merge(row, b) : b;
    });
    return [...listed, ...[...approved.values()].map(row => merge(row))];
  } catch (error) {
    // A build must not depend on the database. Later, failing keeps the last
    // good page instead of dropping approved businesses from it.
    if (process.env.NEXT_PHASE === 'phase-production-build') return businesses;
    throw error;
  }
}

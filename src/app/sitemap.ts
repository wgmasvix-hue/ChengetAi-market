import type { MetadataRoute } from 'next';
import { businessUrl } from '../lib/businesses';
import { loadBusinesses } from '../lib/directory';
import { siteUrl } from '../lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return [{ url: siteUrl }, { url: `${siteUrl}/marketplace` }, ...(await loadBusinesses()).filter(b => b.phone).map(b => ({ url: businessUrl(b) }))];
}

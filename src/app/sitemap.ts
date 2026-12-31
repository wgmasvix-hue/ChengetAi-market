import type { MetadataRoute } from 'next';
import { businessUrl } from '../lib/businesses';
import { loadBusinesses } from '../lib/directory';
import { isOpen, localItems } from '../lib/items';
import { categoryPath } from '../lib/market-categories';
import { siteUrl } from '../lib/site';

export const revalidate = 3600; // items past their last day drop off

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = localItems.filter(isOpen);
  const categories = [...new Set(items.map(x => x.category))];
  return [{ url: siteUrl }, { url: `${siteUrl}/marketplace` }, { url: `${siteUrl}/marketplace/sell` },
    ...categories.map(x => ({ url: siteUrl + categoryPath(x) })), ...items.map(x => ({ url: `${siteUrl}/marketplace/${x.id}` })),
    ...(await loadBusinesses()).filter(b => b.phone).map(b => ({ url: businessUrl(b) }))];
}

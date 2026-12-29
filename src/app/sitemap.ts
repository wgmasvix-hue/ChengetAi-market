import type { MetadataRoute } from 'next';
import { businesses, businessUrl } from '../lib/businesses';
import { siteUrl } from '../lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: siteUrl }, ...businesses.filter(b => b.phone).map(b => ({ url: businessUrl(b) }))];
}

import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import MarketFront from '../../../../components/market-front';
import { currentAd } from '../../../../lib/ads';
import { onlineSubmissions } from '../../../../lib/features';
import { asCard, isOpen, localItems } from '../../../../lib/items';
import { marketCategories } from '../../../../lib/market';
import { categoryFromSlug, categoryPath, categorySlug } from '../../../../lib/market-categories';
import { shareImages, siteUrl } from '../../../../lib/site';

type Props = { params: Promise<{ slug: string }> };
export const revalidate = 3600;
export const dynamicParams = false;
export const generateStaticParams = () => marketCategories.map(x => ({ slug: categorySlug(x) }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = categoryFromSlug((await params).slug);
  if (!category) return {};
  const title = `${category} in Harare | ChengetAi Marketplace`;
  const description = `${category} from sellers around Harare and Domboshava. See prices and contact the seller directly, with no fees.`;
  const url = siteUrl + categoryPath(category);
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, images: shareImages, siteName: 'ChengetAi Market' }, twitter: { card: 'summary_large_image', title, description, images: shareImages },
    // Search engines dislike empty pages, so a category waits for its first item.
    robots: { index: onlineSubmissions || localItems.some(x => x.category === category && isOpen(x)), follow: true },
  };
}

export default async function CategoryPage({ params }: Props) {
  const category = categoryFromSlug((await params).slug);
  if (!category) notFound();
  return <MarketFront key={category} category={category} local={localItems.filter(isOpen).map(asCard)} ad={currentAd()}/>;
}

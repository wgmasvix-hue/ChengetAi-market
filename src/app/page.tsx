import Directory from '../components/directory';
import { checkAds, currentAd } from '../lib/ads';
import { asCard, isOpen, localItems } from '../lib/items';
import { loadBusinesses } from '../lib/directory';

// Adverts take turns, one hour each.
export const revalidate = 3600;

export default async function Home() {
  checkAds();
  return <Directory businesses={await loadBusinesses()} ad={currentAd()} items={localItems.filter(isOpen).map(asCard).toReversed()}/>;
}

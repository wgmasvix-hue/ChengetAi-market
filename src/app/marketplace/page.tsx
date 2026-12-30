import MarketFront from '../../components/market-front';
import { checkAds, currentAd } from '../../lib/ads';
import { asCard, checkItems, isOpen, localItems } from '../../lib/items';

// Items past their last day drop off within the hour.
export const revalidate = 3600;

export default function MarketplacePage() {
  checkItems();
  checkAds();
  return <MarketFront local={localItems.filter(isOpen).map(asCard)} ad={currentAd()}/>;
}

import MarketFront from '../../components/market-front';
import { asCard, checkItems, isOpen, localItems } from '../../lib/items';

// Items past their last day drop off within the hour.
export const revalidate = 3600;

export default function MarketplacePage() {
  checkItems();
  return <MarketFront local={localItems.filter(isOpen).map(asCard)}/>;
}

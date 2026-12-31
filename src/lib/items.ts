import { areas } from './areas';
import { businesses, slugOf } from './businesses';
import { todayInZimbabwe } from './deals';
import { marketCategories, type Item } from './market';

// Items for sale, used until Supabase is configured. Sellers send them on
// WhatsApp from /marketplace/sell and the team adds them here. Rules:
// - only add an item the seller sent and agreed to publish with their name and phone;
// - `id` is the web address: small letters, numbers and dashes, never reused;
// - `from: true` shows the price as "From US$60", for items made in several sizes;
// - photos go in public/items, at most 1280 px, with location data removed, each with
//   a small copy for lists, at most 420 px, named the same plus -s (chair-1.jpg, chair-1-s.jpg);
// - `ends` is the last day it is shown (YYYY-MM-DD), normally 30 days ahead;
// - when it sells, set `sold: true` so shared links say so.
//
// Example:
// { id: 'garden-chairs', title: '4 plastic garden chairs', category: 'Home & furniture', price: 20, offers: true,
//   description: 'White, two years old, no cracks.', condition: 'Used, good', area: 'Showground', landmark: 'Near the shops',
//   seller: 'First name', phone: '+263770000000', photos: ['/items/garden-chairs-1.jpg'], ends: '2027-01-31' },
export type LocalItem = {
  id: string; title: string; category: string; price: number; from?: boolean; offers?: boolean; description: string; condition?: string;
  area: string; landmark?: string; seller: string; phone: string; photos: string[]; ends: string; sold?: boolean;
  business?: string; // the end of the seller's page address, to show the item there too
};

export const localItems: LocalItem[] = [];

export const isOpen = (item: LocalItem) => !item.sold && item.ends >= todayInZimbabwe();

// The shape the item cards use.
export const asCard = (x: LocalItem): Item => ({
  id: x.id, title: x.title, listing_type: 'product', category: x.category, area: x.area, landmark: x.landmark ?? null, condition: x.condition ?? null, photos: x.photos,
  sale_type: 'fixed', price: x.price, current_bid: null, bid_count: 0, seller_name: x.seller, status: 'published', duration_days: 30, open: true, seconds_left: null, offers: x.offers, from: x.from,
});

export function checkItems(items = localItems) {
  const seen = new Set<string>();
  for (const x of items) {
    const wrong = (why: string) => { throw new Error(`Item "${x.id}": ${why}`); };
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.id) || ['sell', 'mine', 'review', 'photos', 'category', 'business'].includes(x.id)) wrong('this id cannot be used.');
    if (seen.has(x.id)) wrong('two items have this id.');
    seen.add(x.id);
    if (!marketCategories.includes(x.category)) wrong(`"${x.category}" is not a category.`);
    if (!areas.includes(x.area)) wrong(`"${x.area}" is not an area.`);
    if (x.business && !businesses.some(b => slugOf(b) === x.business)) wrong(`no business has the address "${x.business}".`);
    if (!(x.price > 0)) wrong('the price must be more than 0.');
    if (!/^\+\d{10,15}$/.test(x.phone)) wrong('write the phone number like +263770000000.');
    if (x.photos.some(p => !/^\/items\/[\w-]+\.jpg$/.test(p))) wrong('photos look like /items/name-1.jpg.');
    const date = new Date(`${x.ends}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== x.ends) wrong(`"${x.ends}" is not a valid YYYY-MM-DD date.`);
  }
}

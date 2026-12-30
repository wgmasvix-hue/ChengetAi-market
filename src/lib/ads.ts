import { todayInZimbabwe } from './deals';
import { isOpen, localItems } from './items';

// Paid or in-house adverts, always labelled "Sponsored". Rules:
// - only add an advert the business sent and approved; no loans, betting, alcohol,
//   medicine claims or anything illegal;
// - give `link` (an item or business page on this site) or `phone` (opens WhatsApp);
// - `photo` goes in public/items with a small -s copy, like item photos;
// - it shows from `starts` to `ends`, both included (YYYY-MM-DD).
// When several run at once they take turns, one hour each.
//
// Example:
// { sponsor: 'Business name', title: 'Office desks from US$60', text: 'Made to order in Domboshava.',
//   photo: '/items/office-desk-1.jpg', link: '/marketplace/office-desk', starts: '2027-01-01', ends: '2027-01-31' },
export type Ad = { sponsor: string; title: string; text: string; photo?: string; link?: string; phone?: string; starts: string; ends: string };

export const ads: Ad[] = [];

// Pages are rebuilt every hour, so this picks the next advert each time.
export function currentAd(): Ad | null {
  const today = todayInZimbabwe();
  const running = ads.filter(x => x.starts <= today && x.ends >= today && !localItems.some(i => x.link === `/marketplace/${i.id}` && !isOpen(i)));
  return running[Math.floor(Date.now() / 3_600_000) % running.length] ?? null;
}

export function checkAds() {
  for (const x of ads) {
    const wrong = (why: string) => { throw new Error(`Advert "${x.title}": ${why}`); };
    if (!x.link === !x.phone) wrong('give either a link or a phone number.');
    if (x.phone && !/^\+2637[1378]\d{7}$/.test(x.phone)) wrong('write a WhatsApp number like +263770000000.');
    const item = x.link?.match(/^\/marketplace\/(.+)$/)?.[1];
    if (x.link && !(item ? localItems.some(i => i.id === item) : /^\/business\/[a-z0-9-]+$/.test(x.link))) wrong(`"${x.link}" is not an item or business page.`);
    if (x.photo && !/^\/items\/[\w-]+\.jpg$/.test(x.photo)) wrong('photos look like /items/name-1.jpg.');
    if (x.title.length > 50 || x.text.length > 90) wrong('keep the title under 50 letters and the text under 90.');
    for (const day of [x.starts, x.ends]) if (!/^\d{4}-\d\d-\d\d$/.test(day) || Number.isNaN(Date.parse(day)) || new Date(day).toISOString().slice(0, 10) !== day) wrong(`"${day}" is not a valid YYYY-MM-DD date.`);
    if (x.ends < x.starts) wrong('it ends before it starts.');
  }
}

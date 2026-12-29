// Current offers, copied from signed business details forms. Rules:
// - only add a deal the business ticked permission for in section 6;
// - `business` must match a listing name in lib/businesses.ts that has a phone number;
// - `ends` is the last day of the deal (YYYY-MM-DD). It hides itself afterwards.
// The section stays hidden while there are no current deals.
//
// Example:
// { business: 'Showground Pharmacy', title: 'Item on offer', price: 'US$5', ends: '2027-01-31' },
export type Deal = { business: string; title: string; price: string; ends: string; note?: string };

export const deals: Deal[] = [];

export function todayInZimbabwe() {
  // en-CA formats dates as YYYY-MM-DD, which compares correctly as text.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Harare' }).format(new Date());
}

export function checkDeals(listings: { name: string; phone?: string }[]) {
  for (const deal of deals) {
    const listing = listings.find(b => b.name === deal.business);
    if (!listing) throw new Error(`Deal "${deal.title}": no listing is named "${deal.business}".`);
    if (!listing.phone) throw new Error(`Deal "${deal.title}": "${deal.business}" has no phone number.`);
    const date = new Date(`${deal.ends}T00:00:00Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== deal.ends) throw new Error(`Deal "${deal.title}": "${deal.ends}" is not a valid YYYY-MM-DD date.`);
  }
}

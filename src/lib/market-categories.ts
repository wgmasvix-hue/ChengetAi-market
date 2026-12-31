import { marketCategories } from './market';

// Each type of item: the end of its page address, and the name of its photo in
// public/market. The photographers are credited in lib/photo-credits.ts.
const photos: Record<string, string> = {
  'Fresh produce': 'produce', 'Poultry & livestock': 'poultry', 'Farm inputs': 'farm', 'Groceries & food': 'groceries', 'Home & furniture': 'home', 'Clothing': 'clothing',
  'Electronics': 'electronics', 'Building materials': 'building', 'Vehicles & parts': 'vehicles', 'Services': 'services', 'Transport & delivery': 'delivery', 'Other': 'other',
};

export const marketPhoto = (name: string) => `/market/${name}.webp`;
export const categoryPhoto = (category: string) => marketPhoto(photos[category] ?? 'other');
export const categorySlug = (category: string) => category.toLowerCase().replace(/[^a-z]+/g, '-');
export const categoryPath = (category: string) => `/marketplace/category/${categorySlug(category)}`;
export const sellPath = (category: string) => `/marketplace/sell?type=${categorySlug(category)}`;
export const categoryFromSlug = (slug: string | null) => marketCategories.find(x => categorySlug(x) === slug);

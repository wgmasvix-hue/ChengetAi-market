import { Apple, GraduationCap, Hammer, HeartPulse, LucideIcon, Palette, ShoppingBasket, Sprout, Store, TentTree, Utensils, Wrench } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  'Groceries & retail': ShoppingBasket, 'Markets & produce': Apple, 'Health & wellness': HeartPulse, 'Agriculture': Sprout,
  'Hardware & building': Hammer, 'Food & drink': Utensils, 'Shopping centres': Store, 'Services': Wrench,
  'Arts & crafts': Palette, 'Tourism & accommodation': TentTree, 'Education & community': GraduationCap,
};

export default function CategoryIcon({ category }: { category: string }) {
  const Icon = icons[category] ?? Store;
  return <Icon/>;
}

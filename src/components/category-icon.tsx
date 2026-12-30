import { Apple, Armchair, Car, Egg, GraduationCap, Hammer, HeartPulse, LucideIcon, Package, Palette, Shirt, ShoppingBasket, Smartphone, Sprout, Store, TentTree, Truck, Utensils, Wrench } from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  'Groceries & retail': ShoppingBasket, 'Markets & produce': Apple, 'Health & wellness': HeartPulse, 'Agriculture': Sprout,
  'Hardware & building': Hammer, 'Food & drink': Utensils, 'Shopping centres': Store, 'Services': Wrench,
  'Arts & crafts': Palette, 'Tourism & accommodation': TentTree, 'Education & community': GraduationCap,
  // Marketplace
  'Fresh produce': Apple, 'Poultry & livestock': Egg, 'Farm inputs': Sprout, 'Groceries & food': ShoppingBasket, 'Home & furniture': Armchair, 'Clothing': Shirt,
  'Electronics': Smartphone, 'Building materials': Hammer, 'Vehicles & parts': Car, 'Transport & delivery': Truck, 'Other': Package,
};

export default function CategoryIcon({ category }: { category: string }) {
  const Icon = icons[category] ?? Store;
  return <Icon/>;
}

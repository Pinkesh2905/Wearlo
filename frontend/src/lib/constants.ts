export interface CategoryOption {
  label: string;
  value: string;
  explainer: string;
  iconName: string;
}

export const CATEGORIES: CategoryOption[] = [
  { label: 'All Items', value: '', explainer: 'Browse your complete digitized wardrobe', iconName: 'Layers' },
  { label: 'Top', value: 'top', explainer: 'Shirts, tees, sweaters, and blouses', iconName: 'Shirt' },
  { label: 'Bottom', value: 'bottom', explainer: 'Pants, jeans, shorts, and skirts', iconName: 'Columns' },
  { label: 'Dress', value: 'dress', explainer: 'One-piece dresses, gowns, and jumpsuits', iconName: 'Sparkles' },
  { label: 'Outerwear', value: 'outerwear', explainer: 'Jackets, coats, and layer items', iconName: 'CloudRain' },
  { label: 'Shoes', value: 'shoes', explainer: 'Sneakers, boots, heels, and flats', iconName: 'Footprints' },
  { label: 'Accessory', value: 'accessory', explainer: 'Bags, hats, belts, and jewelry', iconName: 'Watch' },
];

export const FIXED_TAXONOMY = CATEGORIES.filter(c => c.value !== '');

export interface ColorOption {
  name: string;
  hex: string;
}

export const COLOR_OPTIONS: ColorOption[] = [
  { name: 'Red', hex: '#EF4444' },
  { name: 'Orange', hex: '#F97316' },
  { name: 'Yellow', hex: '#EAB308' },
  { name: 'Green', hex: '#22C55E' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Navy', hex: '#1E3A8A' },
  { name: 'Purple', hex: '#A855F7' },
  { name: 'Pink', hex: '#EC4899' },
  { name: 'Brown', hex: '#78350F' },
  { name: 'Black', hex: '#18181B' },
  { name: 'White', hex: '#F8FAFC' },
  { name: 'Grey', hex: '#64748B' },
];

export const OCCASIONS = [
  'Casual',
  'Work',
  'Date',
  'Formal',
  'Travel',
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export const SEASONS = [
  'Summer',
  'Winter',
  'All-season',
] as const;

export type Season = (typeof SEASONS)[number];

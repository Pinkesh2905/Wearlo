export interface CategoryOption {
  label: string;
  value: string;
}

export const CATEGORIES: CategoryOption[] = [
  { label: 'All Items', value: '' },
  { label: 'Top', value: 'top' },
  { label: 'Bottom', value: 'bottom' },
  { label: 'Dress', value: 'dress' },
  { label: 'Outerwear', value: 'outerwear' },
  { label: 'Shoes', value: 'shoes' },
  { label: 'Accessory', value: 'accessory' },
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

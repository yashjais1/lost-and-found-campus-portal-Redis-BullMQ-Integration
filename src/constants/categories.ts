/**
 * Canonical item categories for the Aether Lost & Found portal.
 * Used for validation, seeding, and frontend dropdowns.
 */
export const ITEM_CATEGORIES = [
  'BAG',
  'ELECTRONICS',
  'ELECTRONICS_ACCESSORIES',
  'NOTES_BOOKS',
  'ID_DOCUMENTS',
  'CLOTHING',
  'DAILY_USE_ITEMS',
  'ACCESSORIES',
  'STATIONERY',
  'LAPTOP_DEVICES',
  'PERSONAL_ITEMS',
  'OTHERS',
] as const;

export type ItemCategory = typeof ITEM_CATEGORIES[number];

/** Human-readable label for each category key */
export const CATEGORY_LABELS: Record<ItemCategory, string> = {
  BAG: 'Bag',
  ELECTRONICS: 'Electronics',
  ELECTRONICS_ACCESSORIES: 'Electronics Accessories',
  NOTES_BOOKS: 'Notes / Books',
  ID_DOCUMENTS: 'ID / Documents',
  CLOTHING: 'Clothing',
  DAILY_USE_ITEMS: 'Daily Use Items',
  ACCESSORIES: 'Accessories',
  STATIONERY: 'Stationery',
  LAPTOP_DEVICES: 'Laptop / Devices',
  PERSONAL_ITEMS: 'Personal Items',
  OTHERS: 'Others',
};

/** Canonical item categories — must match backend ITEM_CATEGORIES */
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

/** VIT Vellore location groups for optgroup rendering */
export const VIT_LOCATION_GROUPS: Record<string, string[]> = {
  Academic: ['SJT', 'TT', 'SMV', 'GDN', 'MGB', 'PRP'],
  'Male Hostel (MH)': [
    'MH A', 'MH B', 'MH C', 'MH D', 'MH E', 'MH F', 'MH G', 'MH H',
    'MH J', 'MH K', 'MH L', 'MH M', 'MH N', 'MH P', 'MH Q', 'MH R',
  ],
  'Ladies Hostel (LH)': [
    'LH A', 'LH B', 'LH C', 'LH D', 'LH E', 'LH F',
  ],
  'Food & Dining': ['Food Court', 'Hostel Mess', 'Cafe'],
  Admin: ['Main Admin Block', 'Health Center', 'Placement Office'],
  Other: ['Sports Ground', 'Library', 'Parking Area'],
};

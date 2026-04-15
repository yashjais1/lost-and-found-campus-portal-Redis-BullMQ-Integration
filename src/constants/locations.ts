/**
 * Predefined VIT Vellore campus locations.
 * Grouped by zone for frontend optgroup rendering and proximity matching.
 */

export interface LocationEntry {
  name: string;
  zone: string;
}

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

/**
 * Flat list of all VIT locations as { name, zone } for seeding.
 */
export const VIT_LOCATIONS: LocationEntry[] = Object.entries(VIT_LOCATION_GROUPS).flatMap(
  ([zone, names]) => names.map((name) => ({ name, zone }))
);

/**
 * Determine if two location names are in the same zone (for proximity matching).
 */
export function sameZone(locationA: string, locationB: string): boolean {
  for (const names of Object.values(VIT_LOCATION_GROUPS)) {
    if (names.includes(locationA) && names.includes(locationB)) {
      return true;
    }
  }
  return false;
}

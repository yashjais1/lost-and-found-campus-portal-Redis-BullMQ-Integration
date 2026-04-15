import { useEffect, useState } from 'react';
import { metaApi } from '../lib/api';
import { CATEGORY_LABELS, ITEM_CATEGORIES, VIT_LOCATION_GROUPS } from '../lib/constants';

interface MetaOption {
  id: string;
  name: string;
}

interface SelectProps {
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Category select — loads categories from the /meta/categories API.
 * Falls back to ITEM_CATEGORIES constant if API unavailable.
 */
export function CategorySelect({ value, onChange, required, disabled, placeholder = 'Select a category' }: SelectProps) {
  const [options, setOptions] = useState<MetaOption[]>([]);
  const fallbackOptions: MetaOption[] = ITEM_CATEGORIES.map((category) => ({
    id: category,
    name: CATEGORY_LABELS[category],
  }));

  useEffect(() => {
    metaApi.categories()
      .then(setOptions)
      .catch(() => {
        // Fallback to static list if API fails
        setOptions(fallbackOptions);
      });
  }, []);

  const displayOptions: MetaOption[] = options.length > 0 ? options : fallbackOptions;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      disabled={disabled}
    >
      <option value="">{placeholder}</option>
      {displayOptions.map((option: MetaOption) => (
        <option key={option.id} value={option.id}>
          {/* Show human label if available, else the raw name */}
          {CATEGORY_LABELS[option.id as keyof typeof CATEGORY_LABELS] ?? option.name}
        </option>
      ))}
    </select>
  );
}

/**
 * Location select — loads locations from the /meta/locations API, rendered in optgroups.
 * Falls back to VIT_LOCATION_GROUPS constant if API unavailable.
 */
export function LocationSelect({ value, onChange, required, disabled, placeholder = 'Select a VIT location' }: SelectProps) {
  const [locationList, setLocationList] = useState<MetaOption[] | null>(null);

  useEffect(() => {
    metaApi.locations()
      .then(setLocationList)
      .catch(() => setLocationList(null));
  }, []);

  // Build a name→id map if we have live data
  const nameToId: Record<string, string> | null = locationList
    ? Object.fromEntries(locationList.map((location: MetaOption) => [location.name, location.id]))
    : null;

  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      disabled={disabled}
    >
      <option value="">{placeholder}</option>
      {Object.entries(VIT_LOCATION_GROUPS).map(([zone, names]) => (
        <optgroup key={zone} label={zone}>
          {names.map((name) => {
            const optValue = nameToId ? (nameToId[name] ?? name) : name;
            return (
              <option key={name} value={optValue}>
                {name}
              </option>
            );
          })}
        </optgroup>
      ))}
    </select>
  );
}

import { Role, User } from '@prisma/client';

type ItemFilters = {
  campusId?: string;
  categoryId?: string;
  locationId?: string;
  status?: string;
  search?: string;
};

const ITEMS_CACHE_PREFIX = 'items';
const MATCHES_CACHE_PREFIX = 'matches';

const normalizeFilters = (filters: ItemFilters) => ({
  campusId: filters.campusId || '',
  categoryId: filters.categoryId || '',
  locationId: filters.locationId || '',
  search: filters.search || '',
  status: filters.status || '',
});

export const buildItemsCacheKey = (actor: User, filters: ItemFilters) => {
  const scope = actor.role === Role.SUPER_ADMIN
    ? 'super-admin'
    : `${actor.role}:${actor.campusId || 'no-campus'}:${actor.id}`;

  return `${ITEMS_CACHE_PREFIX}:${scope}:${JSON.stringify(normalizeFilters(filters))}`;
};

export const buildMatchesCacheKey = (lostReportId: string) => `${MATCHES_CACHE_PREFIX}:${lostReportId}`;

export const getItemsCachePattern = () => `${ITEMS_CACHE_PREFIX}:*`;

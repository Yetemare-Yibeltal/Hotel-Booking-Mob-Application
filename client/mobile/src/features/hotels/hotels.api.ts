import { apiRequest } from '../../services/apiClient';

import type {
  AppLanguage,
  HotelDetails,
  HotelListQuery,
  HotelListResponse,
} from '../../types/hotel.types';

function buildQueryString(query: HotelListQuery): string {
  const params = new URLSearchParams();

  if (query.page !== undefined) {
    params.set('page', String(query.page));
  }

  if (query.limit !== undefined) {
    params.set('limit', String(query.limit));
  }

  if (query.city?.trim()) {
    params.set('city', query.city.trim());
  }

  if (query.q?.trim()) {
    params.set('q', query.q.trim());
  }

  if (query.sort) {
    params.set('sort', query.sort);
  }

  if (query.lang) {
    params.set('lang', query.lang);
  }

  const search = params.toString();

  return search ? `?${search}` : '';
}

/**
 * Retrieves published hotels from the shared hotel platform.
 * The backend automatically excludes suspended, draft and deleted hotels.
 */
export async function getHotels(
  query: HotelListQuery = {},
): Promise<HotelListResponse> {
  const queryString = buildQueryString(query);

  return apiRequest<HotelListResponse>(`/hotels${queryString}`);
}

/**
 * Searches hotels using the backend's name and city search.
 */
export async function searchHotels(
  searchTerm: string,
  options: Omit<HotelListQuery, 'q'> = {},
): Promise<HotelListResponse> {
  return getHotels({
    ...options,
    q: searchTerm.trim(),
  });
}

/**
 * Retrieves one published hotel's details and available room types.
 */
export async function getHotelDetails(
  slug: string,
  language: AppLanguage = 'en',
): Promise<HotelDetails> {
  if (!slug.trim()) {
    throw new Error('A hotel identifier is required.');
  }

  const params = new URLSearchParams({ lang: language });

  return apiRequest<HotelDetails>(
    `/hotels/${encodeURIComponent(slug)}?${params.toString()}`,
  );
}

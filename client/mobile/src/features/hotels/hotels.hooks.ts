import { useCallback, useEffect, useState } from 'react';

import { getHotelDetails, getHotels, searchHotels } from './hotels.api';

import type {
  AppLanguage,
  HotelDetails,
  HotelListQuery,
  HotelListResponse,
  HotelSummary,
} from '../../types/hotel.types';

interface UseHotelsOptions {
  language?: AppLanguage;
  city?: string;
  limit?: number;
  sort?: 'name' | 'newest';
}

interface UseHotelsResult {
  hotels: HotelSummary[];
  total: number;
  totalPages: number;
  page: number;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  loadHotels: (nextPage?: number) => Promise<void>;
  refresh: () => Promise<void>;
  search: (term: string) => Promise<void>;
  clearSearch: () => Promise<void>;
  nextPage: () => Promise<void>;
  previousPage: () => Promise<void>;
}

export function useHotels(options: UseHotelsOptions = {}): UseHotelsResult {
  const { language = 'en', city, limit = 10, sort = 'name' } = options;

  const [hotels, setHotels] = useState<HotelSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHotels = useCallback(
    async (nextPage = 1) => {
      setLoading(true);
      setError(null);

      try {
        const query: HotelListQuery = {
          page: nextPage,
          limit,
          city,
          sort,
          lang: language,
        };

        const response: HotelListResponse = searchTerm.trim()
          ? await searchHotels(searchTerm, query)
          : await getHotels(query);

        setHotels(response.items);
        setTotal(response.total);
        setTotalPages(response.totalPages);
        setPage(response.page);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load hotels. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [city, language, limit, searchTerm, sort],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);

    try {
      await loadHotels(1);
    } finally {
      setRefreshing(false);
    }
  }, [loadHotels]);

  const search = useCallback(async (term: string) => {
    setSearchTerm(term);
  }, []);

  const clearSearch = useCallback(async () => {
    setSearchTerm('');
  }, []);

  const nextPage = useCallback(async () => {
    if (page < totalPages && !loading) {
      await loadHotels(page + 1);
    }
  }, [loadHotels, loading, page, totalPages]);

  const previousPage = useCallback(async () => {
    if (page > 1 && !loading) {
      await loadHotels(page - 1);
    }
  }, [loadHotels, loading, page]);

  useEffect(() => {
    void loadHotels(1);
  }, [loadHotels]);

  return {
    hotels,
    total,
    totalPages,
    page,
    loading,
    refreshing,
    error,
    loadHotels,
    refresh,
    search,
    clearSearch,
    nextPage,
    previousPage,
  };
}

interface UseHotelDetailsResult {
  hotel: HotelDetails | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

export function useHotelDetails(slug: string, language: AppLanguage = 'en'): UseHotelDetailsResult {
  const [hotel, setHotel] = useState<HotelDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDetails = useCallback(async () => {
    if (!slug.trim()) {
      setHotel(null);
      setError('Hotel identifier is missing.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await getHotelDetails(slug, language);
      setHotel(response);
    } catch (err) {
      setHotel(null);
      setError(err instanceof Error ? err.message : 'Unable to load hotel details.');
    } finally {
      setLoading(false);
    }
  }, [slug, language]);

  useEffect(() => {
    void loadDetails();
  }, [loadDetails]);

  return {
    hotel,
    loading,
    error,
    refresh: loadDetails,
  };
}

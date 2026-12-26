const API_BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL || 'http://10.0.2.2:4000/api/v1';

export type HotelRoomImage = {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
};

export type RoomType = {
  id: string;
  name: string;
  description?: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  maxGuests: number;
  bedConfig?: unknown;
  sizeSqm?: number | null;
  images?: HotelRoomImage[];
};

export type Hotel = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  email?: string | null;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  currency?: string;
  priceFromMinor?: number | null;
  roomTypeCount?: number;
  roomTypes?: RoomType[];
};

export type HotelListResponse = {
  language: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Hotel[];
};

async function request<T>(endpoint: string): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`);
  } catch {
    throw new Error(
      'Cannot connect to the hotel server. Check that the backend is running and the API address is correct.',
    );
  }

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('The requested hotel could not be found.');
    }

    throw new Error(`Hotel server request failed with status ${response.status}.`);
  }

  return (await response.json()) as T;
}

export async function getHotels(page = 1, limit = 20): Promise<HotelListResponse> {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });

  return request<HotelListResponse>(`/hotels?${query.toString()}`);
}

export async function getHotelBySlug(slug: string): Promise<Hotel> {
  if (!slug.trim()) {
    throw new Error('A hotel slug is required.');
  }

  return request<Hotel>(`/hotels/${encodeURIComponent(slug)}`);
}

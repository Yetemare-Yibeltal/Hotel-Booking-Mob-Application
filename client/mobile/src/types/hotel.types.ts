export type AppLanguage = 'en' | 'am';

export interface HotelSummary {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  city: string;
  region: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  currency: string;
  priceFromMinor: number | null;
  roomTypeCount: number;
}

export interface HotelListResponse {
  language: AppLanguage;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: HotelSummary[];
}

export interface HotelRoomImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface HotelRoomType {
  id: string;
  name: string;
  description: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  maxGuests: number;
  bedConfig: unknown;
  sizeSqm: number | null;
  images: HotelRoomImage[];
}

export interface HotelDetails {
  language: AppLanguage;
  id: string;
  slug: string;
  name: string;
  description: string | null;
  address: string;
  city: string;
  region: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  checkInTime: string;
  checkOutTime: string;
  currency: string;
  roomTypes: HotelRoomType[];
}

export interface HotelListQuery {
  page?: number;
  limit?: number;
  city?: string;
  q?: string;
  sort?: 'name' | 'newest';
  lang?: AppLanguage;
}

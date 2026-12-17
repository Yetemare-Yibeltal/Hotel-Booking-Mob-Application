import { apiRequest } from '../../services/apiClient';

export interface AvailabilitySearchInput {
  checkInDate: string;
  checkOutDate: string;
  adultCount: number;
  childCount?: number;
  numberOfRooms: number;
}

export interface RoomTypeImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

export interface AvailableRoomType {
  id: string;
  name: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  bedConfig: unknown;
  sizeSqm: number | null;
  images: RoomTypeImage[];
  totalRooms: number;
  bookedRooms: number;
  availableRooms: number;
  requestedRooms: number;
  hasEnoughAdultCapacity: boolean;
  hasEnoughChildCapacity: boolean;
  isAvailable: boolean;
  numberOfNights: number;
  totalPriceMinor: number | null;
  averageNightlyRateMinor: number | null;
  nightlyPrices: Array<{
    date: string;
    pricePerNightMinor: number;
    isSeasonal: boolean;
    seasonalRateName: string | null;
  }>;
}

export interface AvailabilitySearchResponse {
  hotel: {
    id: string;
    slug: string;
    name: string;
    city: string | null;
    country: string;
    currency: string;
    checkInTime: string;
    checkOutTime: string;
  };
  search: AvailabilitySearchInput & {
    childCount: number;
    numberOfNights: number;
  };
  totalRoomTypes: number;
  availableRoomTypes: number;
  roomTypes: AvailableRoomType[];
}

function buildAvailabilityQuery(input: AvailabilitySearchInput): string {
  const params = new URLSearchParams({
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
    adultCount: String(input.adultCount),
    childCount: String(input.childCount ?? 0),
    numberOfRooms: String(input.numberOfRooms),
  });

  return params.toString();
}

export async function searchHotelAvailability(
  hotelSlug: string,
  input: AvailabilitySearchInput,
): Promise<AvailabilitySearchResponse> {
  if (!hotelSlug.trim()) {
    throw new Error('A hotel identifier is required.');
  }

  const query = buildAvailabilityQuery(input);

  return apiRequest<AvailabilitySearchResponse>(
    `/hotels/${encodeURIComponent(hotelSlug)}/availability?${query}`,
  );
}

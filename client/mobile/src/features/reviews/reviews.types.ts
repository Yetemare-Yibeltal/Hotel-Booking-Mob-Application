export interface ReviewHotel {
  id: string;
  name: string;
  slug: string;
}

export interface ReviewBooking {
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
}

export interface Review {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  response: string | null;
  respondedAt: string | null;
  createdAt: string;
  user?: {
    fullName: string;
  };
  respondedBy?: {
    fullName: string;
  } | null;
  hotel?: ReviewHotel;
  booking?: ReviewBooking;
}

export interface ReviewSummary {
  averageRating: number;
  reviewCount: number;
}

export interface CreateReviewPayload {
  bookingId: string;
  rating: number;
  title?: string;
  comment: string;
}

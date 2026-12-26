import { apiRequest } from '../../services/apiClient';
import type { CreateReviewPayload, Review, ReviewSummary } from './reviews.types';

export async function createReview(payload: CreateReviewPayload): Promise<Review> {
  return apiRequest<Review>(
    '/reviews',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    true,
  );
}

export async function getMyReviews(): Promise<Review[]> {
  return apiRequest<Review[]>('/reviews/me', {}, true);
}

export async function getHotelReviews(hotelId: string): Promise<Review[]> {
  return apiRequest<Review[]>(`/hotels/${encodeURIComponent(hotelId)}/reviews`);
}

export async function getHotelReviewSummary(hotelId: string): Promise<ReviewSummary> {
  return apiRequest<ReviewSummary>(`/hotels/${encodeURIComponent(hotelId)}/reviews/summary`);
}

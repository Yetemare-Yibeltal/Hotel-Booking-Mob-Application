import { useCallback, useState } from 'react';

import { createReview, getMyReviews } from './reviews.api';

import type { CreateReviewPayload, Review } from './reviews.types';

export function useMyReviews() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshReviews = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const result = await getMyReviews();
      setReviews(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reviews.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  return {
    reviews,
    isLoading,
    error,
    refreshReviews,
  };
}

export function useCreateReview() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submitReview = useCallback(async (payload: CreateReviewPayload) => {
    setIsSubmitting(true);
    setError(null);

    try {
      return await createReview(payload);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to submit review.';
      setError(message);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  return {
    submitReview,
    isSubmitting,
    error,
  };
}

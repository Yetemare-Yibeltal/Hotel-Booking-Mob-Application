import type { CreateReviewPayload } from '../features/reviews/reviews.types';

export interface ReviewValidationResult {
  valid: boolean;
  errors: {
    rating?: string;
    title?: string;
    comment?: string;
  };
}

export function validateReview(values: CreateReviewPayload): ReviewValidationResult {
  const errors: ReviewValidationResult['errors'] = {};

  if (!Number.isInteger(values.rating) || values.rating < 1 || values.rating > 5) {
    errors.rating = 'Choose a rating from 1 to 5.';
  }

  if (values.title && values.title.trim().length > 150) {
    errors.title = 'Title must be 150 characters or fewer.';
  }

  const comment = values.comment.trim();

  if (!comment) {
    errors.comment = 'Please write a review.';
  } else if (comment.length > 3000) {
    errors.comment = 'Review must be 3000 characters or fewer.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

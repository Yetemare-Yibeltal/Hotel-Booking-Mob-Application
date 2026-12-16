'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type HotelMembership = {
  hotelId?: string;
  hotel?: {
    id?: string;
    name?: string;
  };
};

type ProfileResponse = {
  hotels?: HotelMembership[];
};

type Review = {
  id: string;
  rating: number;
  title?: string | null;
  comment: string;
  response?: string | null;
  respondedAt?: string | null;
  isVisible: boolean;
  createdAt: string;
  user?: {
    id: string;
    fullName?: string | null;
    email?: string | null;
  };
  booking?: {
    bookingReference?: string | null;
    checkInDate?: string | null;
    checkOutDate?: string | null;
  };
  respondedBy?: {
    id: string;
    fullName?: string | null;
  } | null;
};

type ReviewFilter = 'ALL' | 'VISIBLE' | 'HIDDEN' | 'UNANSWERED';

function formatDate(value?: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function getRatingLabel(rating: number) {
  if (rating >= 5) return 'Excellent';
  if (rating >= 4) return 'Very good';
  if (rating >= 3) return 'Good';
  if (rating >= 2) return 'Fair';
  return 'Poor';
}

export default function HotelReviewsPage() {
  const searchParams = useSearchParams();

  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<ReviewFilter>('ALL');
  const [responses, setResponses] = useState<Record<string, string>>({});

  const loadReviews = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) {
      setReviews([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(selectedHotelId)}/reviews`, {
        cache: 'no-store',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load hotel reviews.');
      }

      const items = Array.isArray(data) ? data : (data?.data ?? []);
      setReviews(Array.isArray(items) ? items : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel reviews.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || 'Unable to load your profile.');
        }

        const profile: ProfileResponse = data?.user ?? data;
        const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

        if (!active) return;

        setHotels(memberships);

        const requestedHotelId = searchParams.get('hotelId');
        const selected =
          memberships.find(
            (membership) =>
              membership.hotelId === requestedHotelId || membership.hotel?.id === requestedHotelId,
          ) ?? memberships[0];

        if (selected) {
          setHotelId(selected.hotelId || selected.hotel?.id || '');
        } else {
          setLoading(false);
        }
      } catch (err) {
        if (!active) return;

        setError(err instanceof Error ? err.message : 'Unable to load your hotel profile.');
        setLoading(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    if (hotelId) {
      void loadReviews(hotelId);
    }
  }, [hotelId, loadReviews]);

  const filteredReviews = useMemo(() => {
    switch (filter) {
      case 'VISIBLE':
        return reviews.filter((review) => review.isVisible);
      case 'HIDDEN':
        return reviews.filter((review) => !review.isVisible);
      case 'UNANSWERED':
        return reviews.filter((review) => !review.response?.trim());
      default:
        return reviews;
    }
  }, [filter, reviews]);

  const averageRating = reviews.length
    ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length
    : 0;

  const visibleCount = reviews.filter((review) => review.isVisible).length;
  const hiddenCount = reviews.length - visibleCount;
  const unansweredCount = reviews.filter((review) => !review.response?.trim()).length;

  async function submitResponse(reviewId: string) {
    if (!hotelId) return;

    const responseText = responses[reviewId]?.trim();

    if (!responseText) {
      setError('Please enter a response before submitting.');
      return;
    }

    if (responseText.length > 3000) {
      setError('Responses cannot exceed 3000 characters.');
      return;
    }

    setActionLoading(reviewId);
    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/reviews/${encodeURIComponent(reviewId)}/respond`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ response: responseText }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to submit your response.');
      }

      setNotice('Your response has been published.');
      setResponses((current) => ({ ...current, [reviewId]: '' }));
      await loadReviews(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit your response.');
    } finally {
      setActionLoading(null);
    }
  }

  async function toggleVisibility(review: Review) {
    if (!hotelId) return;

    const action = review.isVisible ? 'hide' : 'show';

    if (!window.confirm(`Are you sure you want to ${action} this review?`)) {
      return;
    }

    setActionLoading(review.id);
    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/reviews/${encodeURIComponent(review.id)}/visibility`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isVisible: !review.isVisible }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to update review visibility.');
      }

      setNotice(
        review.isVisible ? 'Review hidden from public view.' : 'Review is now publicly visible.',
      );
      await loadReviews(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update review visibility.');
    } finally {
      setActionLoading(null);
    }
  }

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-heading">Guest reviews</h1>
          <p className="mt-1 text-sm text-gray-500">
            Read guest feedback, respond professionally, and manage public review visibility.
          </p>
        </div>

        <button
          type="button"
          onClick={() => hotelId && loadReviews(hotelId)}
          disabled={loading || !hotelId}
          className="secondary-button"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {hotels.length > 1 && (
        <div className="dashboard-card p-5">
          <label htmlFor="reviews-hotel" className="mb-2 block text-sm font-medium">
            Select hotel
          </label>

          <select
            id="reviews-hotel"
            value={hotelId}
            onChange={(event) => setHotelId(event.target.value)}
            className="w-full max-w-md rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            {hotels.map((membership) => {
              const id = membership.hotelId || membership.hotel?.id || '';

              return (
                <option key={id} value={id}>
                  {membership.hotel?.name || id}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700"
        >
          {notice}
        </div>
      )}

      {!loading && hotels.length === 0 && !error && (
        <div className="dashboard-card p-6 text-sm text-gray-500">
          No hotel memberships were found for this account.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Total reviews', value: reviews.length },
          { label: 'Average rating', value: `${averageRating.toFixed(1)} / 5` },
          { label: 'Visible reviews', value: visibleCount },
          { label: 'Awaiting response', value: unansweredCount },
        ].map((item) => (
          <div key={item.label} className="dashboard-card p-5">
            <p className="text-sm text-gray-500">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold">{item.value}</p>
          </div>
        ))}
      </section>

      <section className="dashboard-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 p-5">
          <div>
            <h2 className="text-lg font-semibold">Customer feedback</h2>
            <p className="mt-1 text-sm text-gray-500">
              {visibleCount} public · {hiddenCount} hidden · {unansweredCount} unanswered
            </p>
          </div>

          <select
            aria-label="Filter reviews"
            value={filter}
            onChange={(event) => setFilter(event.target.value as ReviewFilter)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All reviews</option>
            <option value="VISIBLE">Public reviews</option>
            <option value="HIDDEN">Hidden reviews</option>
            <option value="UNANSWERED">Awaiting response</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading guest reviews...</div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No reviews found for this filter.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredReviews.map((review) => (
              <article key={review.id} className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {review.user?.fullName || 'Guest'}
                    </h3>
                    {review.user?.email && (
                      <p className="mt-1 text-xs text-gray-500">{review.user.email}</p>
                    )}
                    <p className="mt-1 text-xs text-gray-500">
                      Submitted {formatDate(review.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        review.isVisible
                          ? 'bg-green-50 text-green-700'
                          : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {review.isVisible ? 'Public' : 'Hidden'}
                    </span>
                    <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
                      {review.rating}/5 · {getRatingLabel(review.rating)}
                    </span>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1"
                  aria-label={`${review.rating} out of 5 stars`}
                >
                  {Array.from({ length: 5 }, (_, index) => (
                    <span
                      key={index}
                      className={index < review.rating ? 'text-amber-500' : 'text-gray-300'}
                    >
                      ★
                    </span>
                  ))}
                </div>

                {review.title && <h4 className="font-medium text-gray-900">{review.title}</h4>}

                <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
                  {review.comment}
                </p>

                {review.booking && (
                  <div className="rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
                    <p>
                      Booking reference:{' '}
                      <span className="font-medium text-gray-800">
                        {review.booking.bookingReference || '—'}
                      </span>
                    </p>
                    <p className="mt-1">
                      Stay: {formatDate(review.booking.checkInDate)} –{' '}
                      {formatDate(review.booking.checkOutDate)}
                    </p>
                  </div>
                )}

                {review.response && (
                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                    <p className="text-sm font-semibold text-gray-800">Hotel response</p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                      {review.response}
                    </p>
                    <p className="mt-2 text-xs text-gray-500">
                      {review.respondedBy?.fullName
                        ? `Responded by ${review.respondedBy.fullName}`
                        : 'Hotel staff'}
                      {review.respondedAt ? ` · ${formatDate(review.respondedAt)}` : ''}
                    </p>
                  </div>
                )}

                <div className="space-y-3 border-t border-gray-100 pt-4">
                  <label
                    htmlFor={`response-${review.id}`}
                    className="block text-sm font-medium text-gray-700"
                  >
                    {review.response ? 'Update hotel response' : 'Write a response'}
                  </label>

                  <textarea
                    id={`response-${review.id}`}
                    value={responses[review.id] ?? ''}
                    onChange={(event) =>
                      setResponses((current) => ({
                        ...current,
                        [review.id]: event.target.value,
                      }))
                    }
                    rows={3}
                    maxLength={3000}
                    placeholder="Thank the guest and respond to their feedback..."
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-gray-400">
                      {(responses[review.id] ?? '').length}/3000 characters
                    </span>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => void toggleVisibility(review)}
                        disabled={actionLoading === review.id}
                        className="secondary-button"
                      >
                        {actionLoading === review.id
                          ? 'Please wait...'
                          : review.isVisible
                            ? 'Hide review'
                            : 'Make public'}
                      </button>

                      <button
                        type="button"
                        onClick={() => void submitResponse(review.id)}
                        disabled={actionLoading === review.id || !responses[review.id]?.trim()}
                        className="primary-button"
                      >
                        {actionLoading === review.id
                          ? 'Saving...'
                          : review.response
                            ? 'Update response'
                            : 'Publish response'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

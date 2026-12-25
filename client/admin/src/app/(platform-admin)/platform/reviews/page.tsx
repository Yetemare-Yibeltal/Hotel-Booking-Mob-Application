'use client';

import { useCallback, useEffect, useState } from 'react';

type Review = {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  response: string | null;
  respondedAt: string | null;
  isVisible: boolean;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
  };
  hotel: {
    id: string;
    name: string;
    slug: string;
    city: string;
    country: string;
  };
  booking: {
    id: string;
    bookingReference: string;
    checkInDate: string;
    checkOutDate: string;
  };
  respondedBy: {
    id: string;
    fullName: string;
  } | null;
};

type ReviewResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Review[];
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function visibilityStyle(isVisible: boolean) {
  return isVisible
    ? { background: '#ecfdf5', color: '#047857' }
    : { background: '#fef2f2', color: '#b91c1c' };
}

function Stars({ rating }: { rating: number }) {
  return (
    <span
      aria-label={`${rating} out of 5 stars`}
      style={{ color: '#d97706', letterSpacing: 2, whiteSpace: 'nowrap' }}
    >
      {'★'.repeat(rating)}
      <span style={{ color: '#d1d5db' }}>{'★'.repeat(5 - rating)}</span>
    </span>
  );
}

export default function PlatformReviewsPage() {
  const [data, setData] = useState<ReviewResponse | null>(null);
  const [search, setSearch] = useState('');
  const [rating, setRating] = useState('ALL');
  const [visibility, setVisibility] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState('');
  const [selectedReview, setSelectedReview] = useState<Review | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      setError('');
      setNotice('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (search.trim()) params.set('q', search.trim());
      if (rating !== 'ALL') params.set('rating', rating);
      if (visibility !== 'ALL') params.set('isVisible', visibility);

      const response = await fetch(`/api/platform/reviews?${params.toString()}`, {
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load platform reviews.');
      }

      setData(result as ReviewResponse);

      if (selectedReview) {
        const updated = result.items.find((item: Review) => item.id === selectedReview.id);
        if (updated) setSelectedReview(updated);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load platform reviews.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, rating, visibility, selectedReview]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  const refresh = () => {
    setRefreshing(true);
    void loadReviews();
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeRating = (value: string) => {
    setRating(value);
    setPage(1);
  };

  const changeVisibility = (value: string) => {
    setVisibility(value);
    setPage(1);
  };

  const openReview = async (review: Review) => {
    setSelectedReview(review);

    try {
      const response = await fetch(`/api/platform/reviews/${encodeURIComponent(review.id)}`, {
        cache: 'no-store',
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load review details.');
      }

      setSelectedReview(result as Review);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load review details.');
    }
  };

  const toggleVisibility = async (review: Review) => {
    const nextVisibility = !review.isVisible;
    const action = nextVisibility ? 'make this review visible' : 'hide this review';

    if (!window.confirm(`Are you sure you want to ${action}?`)) return;

    try {
      setUpdatingId(review.id);
      setError('');
      setNotice('');

      const response = await fetch(`/api/platform/reviews/${encodeURIComponent(review.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isVisible: nextVisibility }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to update review visibility.');
      }

      setNotice(
        nextVisibility
          ? 'Review is now publicly visible.'
          : 'Review has been hidden from public display.',
      );

      await loadReviews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update review visibility.');
    } finally {
      setUpdatingId('');
    }
  };

  const averageRating =
    data && data.items.length > 0
      ? data.items.reduce((sum, item) => sum + item.rating, 0) / data.items.length
      : null;

  return (
    <main className="page">
      <div className="header">
        <div>
          <div className="eyebrow">PLATFORM MANAGEMENT</div>
          <h1>Customer Reviews</h1>
          <p>Monitor customer feedback and moderate reviews across all hotels.</p>
        </div>

        <button
          type="button"
          className="refresh"
          onClick={refresh}
          disabled={loading || refreshing}
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      <section className="summary">
        <div className="summary-card">
          <span>Total matching reviews</span>
          <strong>{data ? data.total.toLocaleString() : '—'}</strong>
          <small>Based on current filters</small>
        </div>

        <div className="summary-card">
          <span>Current page average</span>
          <strong>{averageRating !== null ? `${averageRating.toFixed(1)} / 5` : '—'}</strong>
          <small>Average rating on this page</small>
        </div>

        <div className="summary-card">
          <span>Showing</span>
          <strong>{data?.items.length ?? '—'}</strong>
          <small>Reviews per page</small>
        </div>
      </section>

      <section className="filters">
        <input
          type="search"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Search review, customer, booking or hotel..."
          aria-label="Search reviews"
        />

        <select
          value={rating}
          onChange={(event) => changeRating(event.target.value)}
          aria-label="Filter review rating"
        >
          <option value="ALL">All ratings</option>
          <option value="5">5 stars</option>
          <option value="4">4 stars</option>
          <option value="3">3 stars</option>
          <option value="2">2 stars</option>
          <option value="1">1 star</option>
        </select>

        <select
          value={visibility}
          onChange={(event) => changeVisibility(event.target.value)}
          aria-label="Filter review visibility"
        >
          <option value="ALL">All visibility</option>
          <option value="true">Public</option>
          <option value="false">Hidden</option>
        </select>
      </section>

      {error && (
        <div role="alert" className="error">
          {error}
        </div>
      )}

      {notice && (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            marginBottom: 16,
            borderRadius: 8,
            background: '#ecfdf5',
            color: '#047857',
          }}
        >
          {notice}
        </div>
      )}

      <section className="table-section">
        {loading ? (
          <p className="empty">Loading customer reviews...</p>
        ) : data && data.items.length > 0 ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Hotel</th>
                  <th>Rating</th>
                  <th>Review</th>
                  <th>Booking</th>
                  <th>Visibility</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((review) => (
                  <tr key={review.id}>
                    <td>
                      <strong>{review.user.fullName}</strong>
                      <small style={{ display: 'block' }}>{review.user.email}</small>
                    </td>
                    <td>
                      <strong>{review.hotel.name}</strong>
                      <small style={{ display: 'block' }}>
                        {review.hotel.city}, {review.hotel.country}
                      </small>
                    </td>
                    <td>
                      <Stars rating={review.rating} />
                      <small style={{ display: 'block' }}>{review.rating}/5</small>
                    </td>
                    <td style={{ minWidth: 220, maxWidth: 320 }}>
                      <strong>{review.title || 'Customer review'}</strong>
                      <p
                        style={{
                          margin: '5px 0 0',
                          whiteSpace: 'normal',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {review.comment.length > 110
                          ? `${review.comment.slice(0, 110)}…`
                          : review.comment}
                      </p>
                    </td>
                    <td>{review.booking.bookingReference}</td>
                    <td>
                      <span
                        style={{
                          ...visibilityStyle(review.isVisible),
                          display: 'inline-block',
                          padding: '4px 9px',
                          borderRadius: 20,
                          fontSize: 12,
                          fontWeight: 600,
                        }}
                      >
                        {review.isVisible ? 'Public' : 'Hidden'}
                      </span>
                    </td>
                    <td>{formatDate(review.createdAt)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => void openReview(review)}>
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={updatingId === review.id}
                          onClick={() => void toggleVisibility(review)}
                        >
                          {updatingId === review.id
                            ? 'Updating...'
                            : review.isVisible
                              ? 'Hide'
                              : 'Restore'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">No reviews match the current filters.</p>
        )}
      </section>

      {data && (
        <div className="pagination">
          <span>
            Page {data.page} of {Math.max(data.totalPages, 1)} · {data.total.toLocaleString()}{' '}
            reviews
          </span>
          <div>
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= data.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedReview && (
        <div
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedReview(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 20,
            overflowY: 'auto',
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-detail-title"
            style={{
              width: '100%',
              maxWidth: 680,
              maxHeight: '90vh',
              overflowY: 'auto',
              background: 'white',
              color: '#111827',
              borderRadius: 14,
              padding: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <h2 id="review-detail-title">Review details</h2>
              <button type="button" onClick={() => setSelectedReview(null)}>
                Close
              </button>
            </div>

            <div style={{ marginTop: 16 }}>
              <p>
                <strong>Customer:</strong> {selectedReview.user.fullName}
              </p>
              <p>
                <strong>Email:</strong> {selectedReview.user.email}
              </p>
              <p>
                <strong>Hotel:</strong> {selectedReview.hotel.name}
              </p>
              <p>
                <strong>Location:</strong> {selectedReview.hotel.city},{' '}
                {selectedReview.hotel.country}
              </p>
              <p>
                <strong>Booking:</strong> {selectedReview.booking.bookingReference}
              </p>
              <p>
                <strong>Stay:</strong> {formatDate(selectedReview.booking.checkInDate)} –{' '}
                {formatDate(selectedReview.booking.checkOutDate)}
              </p>
              <p>
                <strong>Rating:</strong> <Stars rating={selectedReview.rating} /> (
                {selectedReview.rating}/5)
              </p>
              <p>
                <strong>Title:</strong> {selectedReview.title || '—'}
              </p>
              <p style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                <strong>Comment:</strong>
                {'\n'}
                {selectedReview.comment}
              </p>

              <hr style={{ margin: '20px 0' }} />

              <h3>Hotel response</h3>
              {selectedReview.response ? (
                <>
                  <p style={{ whiteSpace: 'pre-wrap' }}>{selectedReview.response}</p>
                  <p>
                    <strong>Responded by:</strong>{' '}
                    {selectedReview.respondedBy?.fullName || 'Hotel staff'}
                  </p>
                  {selectedReview.respondedAt && (
                    <p>
                      <strong>Response date:</strong> {formatDate(selectedReview.respondedAt)}
                    </p>
                  )}
                </>
              ) : (
                <p>No hotel response has been submitted.</p>
              )}

              <p>
                <strong>Visibility:</strong> {selectedReview.isVisible ? 'Public' : 'Hidden'}
              </p>
              <p>
                <strong>Submitted:</strong> {formatDate(selectedReview.createdAt)}
              </p>

              <button
                type="button"
                disabled={updatingId === selectedReview.id}
                onClick={() => void toggleVisibility(selectedReview)}
              >
                {updatingId === selectedReview.id
                  ? 'Updating...'
                  : selectedReview.isVisible
                    ? 'Hide this review'
                    : 'Restore public visibility'}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

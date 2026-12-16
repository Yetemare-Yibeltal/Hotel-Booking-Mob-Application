'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

type RefundStatus = 'REQUESTED' | 'APPROVED' | 'REJECTED' | 'PROCESSED';

interface HotelMembership {
  hotelId: string;
  hotel?: {
    id: string;
    name: string;
  };
}

interface Refund {
  id: string;
  hotelId: string;
  amountMinor: number;
  currency: string;
  reason: string;
  status: RefundStatus;
  reviewNotes?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
  processedAt?: string | null;
  requestedBy?: {
    name?: string | null;
    email?: string | null;
  };
  reviewedBy?: {
    name?: string | null;
  } | null;
  payment?: {
    paymentReference?: string;
    booking?: {
      bookingReference?: string;
    };
  };
}

interface ProfileResponse {
  hotels?: HotelMembership[];
}

const STATUS_LABELS: Record<RefundStatus, string> = {
  REQUESTED: 'Awaiting review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  PROCESSED: 'Processed',
};

function formatAmount(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value?: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString();
}

function getStatusClass(status: RefundStatus) {
  switch (status) {
    case 'APPROVED':
      return 'bg-blue-50 text-blue-700';
    case 'REJECTED':
      return 'bg-red-50 text-red-700';
    case 'PROCESSED':
      return 'bg-green-50 text-green-700';
    default:
      return 'bg-amber-50 text-amber-700';
  }
}

export default function HotelRefundsPage() {
  const searchParams = useSearchParams();

  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filter, setFilter] = useState<'ALL' | RefundStatus>('ALL');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const loadRefunds = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) {
      setRefunds([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(selectedHotelId)}/refunds`, {
        cache: 'no-store',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load refund requests.');
      }

      setRefunds(Array.isArray(data) ? data : (data?.data ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load refund requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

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
      void loadRefunds(hotelId);
    }
  }, [hotelId, loadRefunds]);

  async function reviewRefund(refundId: string, decision: 'APPROVED' | 'REJECTED') {
    if (!hotelId) return;

    const actionLabel = decision === 'APPROVED' ? 'approve' : 'reject';

    if (!window.confirm(`Are you sure you want to ${actionLabel} this refund?`)) {
      return;
    }

    setActionLoading(refundId);
    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/refunds/${encodeURIComponent(refundId)}/review`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            decision,
            reviewNotes: notes[refundId]?.trim() || undefined,
          }),
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to review refund.');
      }

      setNotice(decision === 'APPROVED' ? 'Refund request approved.' : 'Refund request rejected.');

      await loadRefunds(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to review refund.');
    } finally {
      setActionLoading(null);
    }
  }

  async function markProcessed(refundId: string) {
    if (!hotelId) return;

    const confirmed = window.confirm(
      'Confirm that the refund money has already been returned to the customer. This action only records the completed refund; it does not transfer money.',
    );

    if (!confirmed) return;

    setActionLoading(refundId);
    setError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/refunds/${encodeURIComponent(refundId)}/process`,
        {
          method: 'PATCH',
        },
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to record refund.');
      }

      setNotice('Refund marked as processed.');
      await loadRefunds(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record refund.');
    } finally {
      setActionLoading(null);
    }
  }

  const filteredRefunds =
    filter === 'ALL' ? refunds : refunds.filter((refund) => refund.status === filter);

  const pendingCount = refunds.filter((refund) => refund.status === 'REQUESTED').length;

  const approvedCount = refunds.filter((refund) => refund.status === 'APPROVED').length;

  const processedCount = refunds.filter((refund) => refund.status === 'PROCESSED').length;

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="page-heading">Refund management</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review customer refund requests and record completed refunds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => hotelId && loadRefunds(hotelId)}
          disabled={loading || !hotelId}
          className="secondary-button"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {hotels.length > 1 && (
        <div className="dashboard-card">
          <label htmlFor="refund-hotel" className="mb-2 block text-sm font-medium">
            Select hotel
          </label>

          <select
            id="refund-hotel"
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
          { label: 'Total requests', value: refunds.length },
          { label: 'Awaiting review', value: pendingCount },
          { label: 'Approved', value: approvedCount },
          { label: 'Processed', value: processedCount },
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
            <h2 className="text-lg font-semibold">Refund requests</h2>
            <p className="mt-1 text-sm text-gray-500">
              Inspect each request before making a decision.
            </p>
          </div>

          <select
            aria-label="Filter refund requests"
            value={filter}
            onChange={(event) => setFilter(event.target.value as 'ALL' | RefundStatus)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All statuses</option>
            <option value="REQUESTED">Awaiting review</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="PROCESSED">Processed</option>
          </select>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading refund requests...</div>
        ) : filteredRefunds.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No refund requests found for this filter.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filteredRefunds.map((refund) => (
              <article key={refund.id} className="space-y-4 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold">
                      {formatAmount(refund.amountMinor, refund.currency)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Requested {formatDate(refund.requestedAt)}
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1 text-xs font-medium ${getStatusClass(refund.status)}`}
                  >
                    {STATUS_LABELS[refund.status]}
                  </span>
                </div>

                <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <p className="text-xs text-gray-500">Customer</p>
                    <p className="font-medium">
                      {refund.requestedBy?.name || refund.requestedBy?.email || 'Customer'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Booking reference</p>
                    <p className="font-medium">
                      {refund.payment?.booking?.bookingReference || '—'}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-gray-500">Payment reference</p>
                    <p className="font-medium">{refund.payment?.paymentReference || '—'}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-gray-500">Customer reason</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">{refund.reason}</p>
                </div>

                {refund.reviewNotes && (
                  <div className="rounded-lg bg-gray-50 p-3">
                    <p className="text-xs font-medium text-gray-500">Review notes</p>
                    <p className="mt-1 text-sm">{refund.reviewNotes}</p>
                  </div>
                )}

                {refund.status === 'REQUESTED' && (
                  <div className="space-y-3 border-t border-gray-100 pt-4">
                    <div>
                      <label
                        htmlFor={`notes-${refund.id}`}
                        className="mb-1 block text-xs font-medium text-gray-600"
                      >
                        Review notes (optional)
                      </label>
                      <textarea
                        id={`notes-${refund.id}`}
                        rows={2}
                        maxLength={1000}
                        value={notes[refund.id] || ''}
                        onChange={(event) =>
                          setNotes((current) => ({
                            ...current,
                            [refund.id]: event.target.value,
                          }))
                        }
                        placeholder="Explain the decision..."
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
                      />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={actionLoading === refund.id}
                        onClick={() => reviewRefund(refund.id, 'APPROVED')}
                        className="primary-button"
                      >
                        {actionLoading === refund.id ? 'Saving...' : 'Approve refund'}
                      </button>

                      <button
                        type="button"
                        disabled={actionLoading === refund.id}
                        onClick={() => reviewRefund(refund.id, 'REJECTED')}
                        className="rounded-xl border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                )}

                {refund.status === 'APPROVED' && (
                  <div className="border-t border-gray-100 pt-4">
                    <p className="mb-3 text-sm text-amber-700">
                      Approval is recorded. Only mark this refund processed after the money has
                      actually been returned.
                    </p>

                    <button
                      type="button"
                      disabled={actionLoading === refund.id}
                      onClick={() => markProcessed(refund.id)}
                      className="primary-button"
                    >
                      {actionLoading === refund.id ? 'Saving...' : 'Record refund as processed'}
                    </button>
                  </div>
                )}

                {refund.status === 'PROCESSED' && (
                  <p className="border-t border-gray-100 pt-3 text-xs text-green-700">
                    Recorded as processed on {formatDate(refund.processedAt)}.
                  </p>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

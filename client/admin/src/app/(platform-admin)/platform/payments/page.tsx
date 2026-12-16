'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type Refund = {
  id: string;
  amountMinor: number;
  currency: string;
  status: string;
  requestedAt: string;
};

type Payment = {
  id: string;
  paymentReference: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  paidAt: string | null;
  createdAt: string;
  booking: {
    id: string;
    bookingReference: string;
    status: string;
    checkInDate: string;
    checkOutDate: string;
    user: {
      id: string;
      fullName: string;
      email: string;
    };
    hotel: {
      id: string;
      name: string;
      city: string;
    };
  };
  refunds: Refund[];
};

type PaymentsResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Payment[];
};

const PAYMENT_STATUSES = ['PENDING', 'PAID', 'FAILED', 'CANCELLED'];

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
  }).format(amountMinor / 100);
}

function formatDate(value: string | null) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function statusClasses(status: string) {
  switch (status) {
    case 'PAID':
    case 'PROCESSED':
      return 'bg-green-100 text-green-800';
    case 'PENDING':
    case 'REQUESTED':
      return 'bg-yellow-100 text-yellow-800';
    case 'FAILED':
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'CANCELLED':
      return 'bg-gray-100 text-gray-700';
    case 'APPROVED':
      return 'bg-blue-100 text-blue-800';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses(status)}`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}

export default function PlatformPaymentsPage() {
  const [data, setData] = useState<PaymentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (search.trim()) {
        params.set('q', search.trim());
      }

      if (status) {
        params.set('status', status);
      }

      const response = await fetch(`/api/platform/payments?${params.toString()}`, {
        method: 'GET',
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load platform payments.');
      }

      setData(result as PaymentsResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadPayments();
  }, [loadPayments]);

  function handleSearchChange(value: string) {
    setSearch(value);
    setPage(1);
  }

  function handleStatusChange(value: string) {
    setStatus(value);
    setPage(1);
  }

  const payments = data?.items ?? [];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">Platform administration</p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900">Payments</h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor payments across all hotels on the platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadPayments()}
          disabled={loading}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total matching payments</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{data?.total ?? '—'}</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Current page</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {data ? `${data.page} / ${Math.max(data.totalPages, 1)}` : '—'}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="grid gap-4 md:grid-cols-[1fr_220px]">
          <div>
            <label
              htmlFor="payment-search"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Search payments
            </label>
            <input
              id="payment-search"
              type="search"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder="Payment reference, booking, customer, or hotel..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="payment-status"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Payment status
            </label>
            <select
              id="payment-status"
              value={status}
              onChange={(event) => handleStatusChange(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="">All statuses</option>
              {PAYMENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {item.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Payment records</h2>
          <p className="mt-1 text-sm text-gray-500">
            {data ? `${data.total} matching records` : 'Payment information'}
          </p>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">Loading payments...</div>
        ) : !error && payments.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-medium text-gray-700">No payments found</p>
            <p className="mt-1 text-sm text-gray-500">Try changing your search or status filter.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Payment</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Hotel</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Method</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Refunds</th>
                  <th className="px-5 py-3 font-semibold">Paid date</th>
                  <th className="px-5 py-3 font-semibold">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-gray-900">{payment.paymentReference}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Booking: {payment.booking.bookingReference}
                      </p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">{payment.booking.user.fullName}</p>
                      <p className="mt-1 text-xs text-gray-500">{payment.booking.user.email}</p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-900">{payment.booking.hotel.name}</p>
                      <p className="mt-1 text-xs text-gray-500">{payment.booking.hotel.city}</p>
                    </td>

                    <td className="px-5 py-4 font-semibold text-gray-900">
                      {formatMoney(payment.amountMinor, payment.currency)}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {payment.method.replaceAll('_', ' ')}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={payment.status} />
                    </td>

                    <td className="px-5 py-4">
                      {payment.refunds.length > 0 ? (
                        <div className="space-y-1">
                          {payment.refunds.map((refund) => (
                            <div key={refund.id}>
                              <StatusBadge status={refund.status} />
                              <p className="mt-1 text-xs text-gray-500">
                                {formatMoney(refund.amountMinor, refund.currency)}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </td>

                    <td className="px-5 py-4 text-gray-600">{formatDate(payment.paidAt)}</td>

                    <td className="px-5 py-4">
                      <Link
                        href={`/platform/payments/${payment.id}`}
                        className="font-medium text-blue-600 hover:text-blue-800"
                      >
                        View details
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Showing {payments.length} of {data?.total ?? 0} payments
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-sm text-gray-600">
              Page {data?.page ?? page} of {Math.max(data?.totalPages ?? 1, 1)}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(data?.totalPages ?? current, current + 1))
              }
              disabled={loading || !data || page >= data.totalPages}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

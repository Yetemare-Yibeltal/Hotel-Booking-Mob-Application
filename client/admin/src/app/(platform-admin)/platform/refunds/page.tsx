'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type Refund = {
  id: string;
  amountMinor: number;
  currency: string;
  reason: string;
  status: string;
  requestedAt: string;
  payment?: {
    paymentReference: string;
    booking?: {
      bookingReference: string;
      user?: {
        firstName?: string;
        lastName?: string;
        email?: string;
      };
      hotel?: {
        name: string;
      };
    };
  };
};

type RefundResponse = {
  data?: Refund[];
  items?: Refund[];
  total?: number;
  totalPages?: number;
  page?: number;
  limit?: number;
};

const PAGE_SIZE = 20;

const STATUS_OPTIONS = ['ALL', 'REQUESTED', 'APPROVED', 'REJECTED', 'PROCESSED'];

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
  }).format(amountMinor / 100);
}

function formatDate(value: string) {
  if (!value) return '—';

  return new Date(value).toLocaleDateString('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function statusClass(status: string) {
  switch (status) {
    case 'PROCESSED':
      return 'bg-green-100 text-green-800';
    case 'APPROVED':
      return 'bg-blue-100 text-blue-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'REQUESTED':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export default function PlatformRefundsPage() {
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRefunds = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });

      if (search.trim()) {
        params.set('q', search.trim());
      }

      if (status !== 'ALL') {
        params.set('status', status);
      }

      const response = await fetch(`/api/platform/refunds?${params.toString()}`, {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Failed to load platform refunds.');
      }

      const result: RefundResponse = await response.json();

      setRefunds(result.data ?? result.items ?? []);
      setTotal(result.total ?? 0);
      setTotalPages(result.totalPages ?? Math.max(1, Math.ceil((result.total ?? 0) / PAGE_SIZE)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load refunds.');
      setRefunds([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadRefunds();
    }, 300);

    return () => clearTimeout(timeout);
  }, [loadRefunds]);

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  return (
    <main className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Refund Management</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review and monitor refund requests across all hotels.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Total refunds</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{total.toLocaleString()}</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Current page</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {page} / {totalPages}
          </p>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search refund, payment, booking, customer or hotel..."
            className="min-w-0 flex-1 rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500"
          />

          <select
            value={status}
            onChange={(event) => changeStatus(event.target.value)}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm outline-none focus:border-blue-500"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option === 'ALL' ? 'All statuses' : option}
              </option>
            ))}
          </select>
        </div>

        {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left text-sm">
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Refund</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Hotel</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Booking</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-gray-500">
                    Loading refunds...
                  </td>
                </tr>
              ) : refunds.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-gray-500">
                    No refunds found.
                  </td>
                </tr>
              ) : (
                refunds.map((refund) => {
                  const customer = refund.payment?.booking?.user;
                  const customerName = [customer?.firstName, customer?.lastName]
                    .filter(Boolean)
                    .join(' ');

                  return (
                    <tr key={refund.id} className="hover:bg-gray-50">
                      <td className="px-4 py-4 font-mono text-xs text-gray-700">
                        {refund.id.slice(0, 8)}
                      </td>

                      <td className="px-4 py-4">
                        <p className="font-medium text-gray-900">{customerName || '—'}</p>
                        <p className="text-xs text-gray-500">{customer?.email || ''}</p>
                      </td>

                      <td className="px-4 py-4 text-gray-700">
                        {refund.payment?.booking?.hotel?.name || '—'}
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-gray-700">
                        {refund.payment?.paymentReference || '—'}
                      </td>

                      <td className="px-4 py-4 font-mono text-xs text-gray-700">
                        {refund.payment?.booking?.bookingReference || '—'}
                      </td>

                      <td className="px-4 py-4 font-semibold text-gray-900">
                        {formatMoney(refund.amountMinor, refund.currency)}
                      </td>

                      <td className="px-4 py-4 text-gray-600">{formatDate(refund.requestedAt)}</td>

                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(refund.status)}`}
                        >
                          {refund.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <Link
                          href={`/platform/refunds/${refund.id}`}
                          className="font-medium text-blue-600 hover:text-blue-800"
                        >
                          View details
                        </Link>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 pt-4">
          <p className="text-sm text-gray-500">{total.toLocaleString()} refund records</p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="text-sm text-gray-600">
              {page} / {totalPages}
            </span>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}

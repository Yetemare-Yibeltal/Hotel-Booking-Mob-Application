'use client';

import { useCallback, useEffect, useState } from 'react';

type Overview = {
  metrics?: {
    totalUsers?: number;
    activeUsers?: number;
    inactiveUsers?: number;
    totalHotels?: number;
    totalBookings?: number;
    totalPayments?: number;
    totalRefunds?: number;
  };
  activeUsers?: number;
  inactiveUsers?: number;
  totalHotels?: number;
  totalBookings?: number;
  totalPayments?: number;
  totalRefunds?: number;
  bookingsByStatus?: Array<{ status: string; count: number }>;
  paymentsByStatus?: Array<{ status: string; count: number }>;
  refundsByStatus?: Array<{ status: string; count: number }>;
  hotelsByStatus?: Array<{ status: string; count: number }>;
  paidTotalsByCurrency?: Array<{ currency: string; amountMinor: number }>;
};

function MetricCard({ label, value }: { label: string; value?: number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900">{(value ?? 0).toLocaleString()}</p>
    </div>
  );
}

function Breakdown({
  title,
  items,
}: {
  title: string;
  items?: Array<{ status: string; count: number }>;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-gray-900">{title}</h2>

      {!items?.length ? (
        <p className="mt-4 text-sm text-gray-500">No records available.</p>
      ) : (
        <div className="mt-4 space-y-4">
          {items.map((item) => {
            const count = item.count ?? 0;
            const maximum = Math.max(...items.map((entry) => entry.count ?? 0), 1);
            const percentage = (count / maximum) * 100;

            return (
              <div key={item.status}>
                <div className="mb-1 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700">
                    {item.status.replaceAll('_', ' ')}
                  </span>
                  <span className="text-gray-500">{count.toLocaleString()}</span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function PlatformAnalyticsPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/platform/overview', {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Unable to load platform analytics.');
      }

      const result = await response.json();

      setOverview(result.overview ?? result.data ?? result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  if (loading) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-500">Loading platform analytics...</p>
      </main>
    );
  }

  if (error || !overview) {
    return (
      <main className="space-y-4 p-6">
        <h1 className="text-2xl font-bold text-gray-900">Platform Analytics</h1>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Analytics data is unavailable.'}
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </main>
    );
  }

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">
            Overview of activity across the hotel booking platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Refresh data
        </button>
      </div>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total users" value={overview.metrics?.totalUsers} />
        <MetricCard label="Active users" value={overview.metrics?.activeUsers} />
        <MetricCard label="Inactive users" value={overview.metrics?.inactiveUsers} />
        <MetricCard label="Total hotels" value={overview.metrics?.totalHotels} />
        <MetricCard label="Total bookings" value={overview.metrics?.totalBookings} />
        <MetricCard label="Total payments" value={overview.metrics?.totalPayments} />
        <MetricCard label="Total refunds" value={overview.metrics?.totalRefunds} />
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Breakdown title="Hotels by status" items={overview.hotelsByStatus} />

        <Breakdown title="Bookings by status" items={overview.bookingsByStatus} />

        <Breakdown title="Payments by status" items={overview.paymentsByStatus} />

        <Breakdown title="Refunds by status" items={overview.refundsByStatus} />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-gray-900">Paid totals by currency</h2>

        {!overview.paidTotalsByCurrency?.length ? (
          <p className="mt-4 text-sm text-gray-500">No paid payment totals available.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-3">Currency</th>
                  <th className="px-3 py-3 text-right">Paid amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {overview.paidTotalsByCurrency.map((item) => (
                  <tr key={item.currency}>
                    <td className="px-3 py-3 font-medium text-gray-900">{item.currency}</td>
                    <td className="px-3 py-3 text-right font-semibold text-gray-900">
                      {new Intl.NumberFormat('en', {
                        style: 'currency',
                        currency: item.currency,
                      }).format((item.amountMinor ?? 0) / 100)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-gray-400">
        Analytics are based on the platform overview data currently returned by the backend.
      </p>
    </main>
  );
}

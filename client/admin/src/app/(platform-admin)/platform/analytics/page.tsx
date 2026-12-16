'use client';

import { useCallback, useEffect, useState } from 'react';

type StatusCount = {
  status: string;
  count: number;
};

type PaidTotal = {
  currency: string;
  amountMinor: number;
};

type Overview = {
  generatedAt: string;
  metrics: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalHotels: number;
    totalBookings: number;
    totalPayments: number;
    totalRefunds: number;
  };
  hotelsByStatus: StatusCount[];
  bookingsByStatus: StatusCount[];
  paymentsByStatus: StatusCount[];
  refundsByStatus: StatusCount[];
  paidTotalsByCurrency: PaidTotal[];
};

function formatNumber(value: number) {
  return new Intl.NumberFormat('en').format(value ?? 0);
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
  }).format(amountMinor / 100);
}

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description?: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-2 text-3xl font-bold text-gray-900">{formatNumber(value)}</p>
      {description && <p className="mt-1 text-xs text-gray-500">{description}</p>}
    </div>
  );
}

function StatusBreakdown({ title, items }: { title: string; items: StatusCount[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const sortedItems = [...items].sort((a, b) => b.count - a.count);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">{title}</h2>
        <span className="text-sm text-gray-500">{formatNumber(total)} total</span>
      </div>

      {sortedItems.length === 0 ? (
        <p className="py-5 text-center text-sm text-gray-500">No records available.</p>
      ) : (
        <div className="space-y-4">
          {sortedItems.map((item) => {
            const percentage = total > 0 ? (item.count / total) * 100 : 0;

            return (
              <div key={item.status}>
                <div className="mb-1 flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-700">{item.status.replaceAll('_', ' ')}</span>
                  <span className="text-sm font-semibold text-gray-900">
                    {formatNumber(item.count)}
                  </span>
                </div>

                <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                <p className="mt-1 text-right text-xs text-gray-400">{percentage.toFixed(1)}%</p>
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

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load platform analytics.');
      }

      const data = result.data ?? result;

      if (!data.metrics) {
        throw new Error('The analytics response has an unexpected format.');
      }

      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load platform analytics.');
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
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">Platform-wide operational statistics.</p>
        </div>

        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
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

  const metrics = overview.metrics;

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Analytics</h1>
          <p className="mt-1 text-sm text-gray-500">
            Real-time overview of the multi-hotel booking platform.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadAnalytics()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Refresh analytics
        </button>
      </div>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Platform overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Total users"
            value={metrics.totalUsers}
            description={`${formatNumber(metrics.activeUsers)} active users`}
          />

          <MetricCard
            label="Total hotels"
            value={metrics.totalHotels}
            description="Registered hotels"
          />

          <MetricCard
            label="Total bookings"
            value={metrics.totalBookings}
            description="All booking records"
          />

          <MetricCard
            label="Total payments"
            value={metrics.totalPayments}
            description="All payment records"
          />

          <MetricCard
            label="Total refunds"
            value={metrics.totalRefunds}
            description="All refund records"
          />

          <MetricCard
            label="Active users"
            value={metrics.activeUsers}
            description="Currently active accounts"
          />

          <MetricCard
            label="Inactive users"
            value={metrics.inactiveUsers}
            description="Currently inactive accounts"
          />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Financial overview
        </h2>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="font-semibold text-gray-900">Paid payment totals</h3>

          <p className="mt-1 text-sm text-gray-500">
            Successful payment amounts grouped by currency.
          </p>

          {overview.paidTotalsByCurrency.length === 0 ? (
            <p className="py-6 text-sm text-gray-500">No paid payment totals available.</p>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {overview.paidTotalsByCurrency.map((item) => (
                <div key={item.currency} className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">{item.currency}</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {formatMoney(item.amountMinor, item.currency)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">
          Status distribution
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <StatusBreakdown title="Hotels by status" items={overview.hotelsByStatus} />

          <StatusBreakdown title="Bookings by status" items={overview.bookingsByStatus} />

          <StatusBreakdown title="Payments by status" items={overview.paymentsByStatus} />

          <StatusBreakdown title="Refunds by status" items={overview.refundsByStatus} />
        </div>
      </section>

      <p className="text-xs text-gray-400">
        Data generated: {new Date(overview.generatedAt).toLocaleString()}
      </p>
    </main>
  );
}

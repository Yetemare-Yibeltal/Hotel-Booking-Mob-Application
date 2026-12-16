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

type PlatformOverview = {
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
  recentBookings: Array<{
    id: string;
    bookingReference: string;
    status: string;
    checkInDate: string;
    checkOutDate: string;
    totalAmountMinor: number;
    currency: string;
    createdAt: string;
    hotel: {
      id: string;
      name: string;
      city: string;
    };
    user: {
      id: string;
      fullName: string;
      email: string;
      phone: string | null;
    };
  }>;
  recentHotels: Array<{
    id: string;
    name: string;
    slug: string;
    city: string;
    status: string;
    createdAt: string;
  }>;
  recentUsers: Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
    createdAt: string;
  }>;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatMoney(amountMinor: number, currency: string) {
  const amount = amountMinor / 100;

  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toFixed(2)} ${currency}`;
  }
}

function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function StatusBreakdown({ title, items }: { title: string; items: StatusCount[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>

      {items.length === 0 ? (
        <p className="mt-5 text-sm text-gray-500">No records available.</p>
      ) : (
        <div className="mt-5 space-y-4">
          {items.map((item) => {
            const percentage = total > 0 ? (item.count / total) * 100 : 0;

            return (
              <div key={item.status}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-sm text-gray-600">{titleCase(item.status)}</span>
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

function MetricCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-gray-500">{label}</p>
      <p className="mt-3 text-3xl font-bold tracking-tight text-gray-900">{formatNumber(value)}</p>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

export default function PlatformReportsPage() {
  const [data, setData] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/platform/overview', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load platform reports.');
      }

      setData(result as PlatformOverview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReports();
  }, [loadReports]);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-blue-600" />
          <p className="mt-4 text-sm text-gray-500">Loading platform reports...</p>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <h2 className="font-semibold text-red-800">Unable to load reports</h2>
        <p className="mt-2 text-sm text-red-700">
          {error || 'The platform overview returned no data.'}
        </p>
        <button
          type="button"
          onClick={() => void loadReports()}
          className="mt-4 rounded-lg bg-red-700 px-4 py-2 text-sm font-medium text-white hover:bg-red-800"
        >
          Try again
        </button>
      </div>
    );
  }

  const { metrics } = data;

  return (
    <main className="space-y-7 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Platform Reports</h1>
          <p className="mt-1 text-sm text-gray-500">
            Platform-wide operational and financial reporting.
          </p>
          <p className="mt-2 text-xs text-gray-400">Generated: {formatDate(data.generatedAt)}</p>
        </div>

        <button
          type="button"
          onClick={() => void loadReports()}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Refresh reports
        </button>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Platform overview</h2>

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
            label="Active users"
            value={metrics.activeUsers}
            description="Users not marked inactive"
          />
          <MetricCard
            label="Inactive users"
            value={metrics.inactiveUsers}
            description="Users currently inactive"
          />
          <MetricCard
            label="Total refunds"
            value={metrics.totalRefunds}
            description="All refund records"
          />
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Financial reports</h2>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h3 className="font-semibold text-gray-900">Paid revenue by currency</h3>
          <p className="mt-1 text-sm text-gray-500">
            Aggregated payments with PAID status. Amounts are stored in santim and displayed in
            their respective currencies.
          </p>

          {data.paidTotalsByCurrency.length === 0 ? (
            <p className="mt-5 text-sm text-gray-500">No paid payments have been recorded yet.</p>
          ) : (
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.paidTotalsByCurrency.map((item) => (
                <div key={item.currency} className="rounded-lg bg-gray-50 p-4">
                  <p className="text-sm text-gray-500">{item.currency}</p>
                  <p className="mt-2 break-words text-2xl font-bold text-gray-900">
                    {formatMoney(item.amountMinor, item.currency)}
                  </p>
                  <p className="mt-1 text-xs text-gray-400">Paid payment total</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Status reports</h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <StatusBreakdown title="Hotels by status" items={data.hotelsByStatus} />
          <StatusBreakdown title="Bookings by status" items={data.bookingsByStatus} />
          <StatusBreakdown title="Payments by status" items={data.paymentsByStatus} />
          <StatusBreakdown title="Refunds by status" items={data.refundsByStatus} />
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">Recent bookings</h2>
          <p className="mt-1 text-sm text-gray-500">Latest booking records across all hotels.</p>
        </div>

        {data.recentBookings.length === 0 ? (
          <p className="p-5 text-sm text-gray-500">No bookings found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3">Reference</th>
                  <th className="px-5 py-3">Customer</th>
                  <th className="px-5 py-3">Hotel</th>
                  <th className="px-5 py-3">Check-in</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-900">
                      {booking.bookingReference}
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{booking.user.fullName}</p>
                      <p className="text-xs text-gray-500">{booking.user.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="font-medium text-gray-800">{booking.hotel.name}</p>
                      <p className="text-xs text-gray-500">{booking.hotel.city}</p>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-gray-600">
                      {formatDate(booking.checkInDate)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-medium text-gray-800">
                      {formatMoney(booking.totalAmountMinor, booking.currency)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4">
                      <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                        {titleCase(booking.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900">Recent hotels</h2>
          </div>

          <div className="divide-y divide-gray-100">
            {data.recentHotels.length === 0 ? (
              <p className="p-5 text-sm text-gray-500">No hotels found.</p>
            ) : (
              data.recentHotels.map((hotel) => (
                <div key={hotel.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{hotel.name}</p>
                    <p className="mt-1 text-xs text-gray-500">
                      {hotel.city} · {formatDate(hotel.createdAt)}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs text-gray-700">
                    {titleCase(hotel.status)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900">Recent users</h2>
          </div>

          <div className="divide-y divide-gray-100">
            {data.recentUsers.length === 0 ? (
              <p className="p-5 text-sm text-gray-500">No users found.</p>
            ) : (
              data.recentUsers.map((user) => (
                <div key={user.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{user.fullName}</p>
                    <p className="truncate text-xs text-gray-500">{user.email}</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Joined {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                      user.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

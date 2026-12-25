'use client';

import { useCallback, useEffect, useState } from 'react';

type ReportData = {
  generatedAt?: string;
  metrics?: {
    totalUsers?: number;
    activeUsers?: number;
    inactiveUsers?: number;
    totalHotels?: number;
    totalBookings?: number;
    totalPayments?: number;
    totalRefunds?: number;
  };
  hotelsByStatus?: Array<{ status: string; count: number }>;
  bookingsByStatus?: Array<{ status: string; count: number }>;
  paymentsByStatus?: Array<{ status: string; count: number }>;
  refundsByStatus?: Array<{ status: string; count: number }>;
  paidTotalsByCurrency?: Array<{
    currency: string;
    amountMinor: number;
  }>;
};

function formatNumber(value?: number) {
  return (value ?? 0).toLocaleString();
}

function formatCurrency(currency: string, amountMinor: number) {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
    }).format(amountMinor / 100);
  } catch {
    return `${currency} ${(amountMinor / 100).toLocaleString()}`;
  }
}

function ReportSection({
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
        <p className="mt-4 text-sm text-gray-500">No report data available.</p>
      ) : (
        <div className="mt-4 divide-y divide-gray-100">
          {items.map((item) => (
            <div key={item.status} className="flex items-center justify-between gap-4 py-3">
              <span className="text-sm font-medium text-gray-700">
                {item.status.replaceAll('_', ' ')}
              </span>
              <span className="text-sm font-semibold text-gray-900">
                {formatNumber(item.count)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function downloadCsv(data: ReportData) {
  const rows: string[][] = [
    ['Platform Report'],
    ['Generated At', data.generatedAt ?? new Date().toISOString()],
    [],
    ['Metric', 'Value'],
    ['Total Users', String(data.metrics?.totalUsers ?? 0)],
    ['Active Users', String(data.metrics?.activeUsers ?? 0)],
    ['Inactive Users', String(data.metrics?.inactiveUsers ?? 0)],
    ['Total Hotels', String(data.metrics?.totalHotels ?? 0)],
    ['Total Bookings', String(data.metrics?.totalBookings ?? 0)],
    ['Total Payments', String(data.metrics?.totalPayments ?? 0)],
    ['Total Refunds', String(data.metrics?.totalRefunds ?? 0)],
    [],
  ];

  const addSection = (title: string, items?: Array<{ status: string; count: number }>) => {
    rows.push([title], ['Status', 'Count']);

    for (const item of items ?? []) {
      rows.push([item.status, String(item.count)]);
    }

    rows.push([]);
  };

  addSection('Hotels by Status', data.hotelsByStatus);
  addSection('Bookings by Status', data.bookingsByStatus);
  addSection('Payments by Status', data.paymentsByStatus);
  addSection('Refunds by Status', data.refundsByStatus);

  rows.push(['Paid Totals by Currency'], ['Currency', 'Amount']);

  for (const item of data.paidTotalsByCurrency ?? []) {
    rows.push([item.currency, String(item.amountMinor / 100)]);
  }

  const csv = rows
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], {
    type: 'text/csv;charset=utf-8;',
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `platform-report-${new Date().toISOString().slice(0, 10)}.csv`;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export default function PlatformReportsPage() {
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/platform/overview', {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Unable to load platform reports.');
      }

      const result = await response.json();
      setReport(result.overview ?? result.data ?? result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  if (loading) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-500">Loading platform reports...</p>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="space-y-4 p-6">
        <h1 className="text-2xl font-bold text-gray-900">Platform Reports</h1>

        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || 'Report data is unavailable.'}
        </div>

        <button
          type="button"
          onClick={() => void loadReport()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </main>
    );
  }

  const metrics = report.metrics;

  const cards = [
    { label: 'Total users', value: metrics?.totalUsers },
    { label: 'Active users', value: metrics?.activeUsers },
    { label: 'Inactive users', value: metrics?.inactiveUsers },
    { label: 'Total hotels', value: metrics?.totalHotels },
    { label: 'Total bookings', value: metrics?.totalBookings },
    { label: 'Total payments', value: metrics?.totalPayments },
    { label: 'Total refunds', value: metrics?.totalRefunds },
  ];

  return (
    <main className="space-y-6 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Reports</h1>
          <p className="mt-1 text-sm text-gray-500">
            Consolidated operational and financial reports across the platform.
          </p>
          {report.generatedAt && (
            <p className="mt-2 text-xs text-gray-400">
              Generated: {new Date(report.generatedAt).toLocaleString()}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void loadReport()}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Refresh
          </button>

          <button
            type="button"
            onClick={() => downloadCsv(report)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Export CSV
          </button>
        </div>
      </div>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Platform Summary</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">{card.label}</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{formatNumber(card.value)}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-4 text-lg font-semibold text-gray-900">Operational Reports</h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ReportSection title="Hotels by Status" items={report.hotelsByStatus} />
          <ReportSection title="Bookings by Status" items={report.bookingsByStatus} />
          <ReportSection title="Payments by Status" items={report.paymentsByStatus} />
          <ReportSection title="Refunds by Status" items={report.refundsByStatus} />
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-gray-900">Financial Reports</h2>
        <p className="mt-1 text-sm text-gray-500">Successfully paid amounts grouped by currency.</p>

        {!report.paidTotalsByCurrency?.length ? (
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
                {report.paidTotalsByCurrency.map((item) => (
                  <tr key={item.currency}>
                    <td className="px-3 py-3 font-medium text-gray-900">{item.currency}</td>
                    <td className="px-3 py-3 text-right font-semibold text-gray-900">
                      {formatCurrency(item.currency, item.amountMinor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-gray-400">
        Reports reflect the aggregate data currently supplied by the platform overview API.
      </p>
    </main>
  );
}

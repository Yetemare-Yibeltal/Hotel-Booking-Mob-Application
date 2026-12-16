'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

type ApplicationStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

type HotelApplication = {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  status: ApplicationStatus;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  currency: string;
  createdAt: string;
  counts: {
    staff: number;
    rooms: number;
    roomTypes: number;
  };
};

type ApplicationResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  statusCounts: {
    status: ApplicationStatus;
    count: number;
  }[];
  items: HotelApplication[];
};

const statuses = [
  { value: 'ALL', label: 'All applications' },
  { value: 'PENDING_APPROVAL', label: 'Pending review' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
];

const statusStyles: Record<ApplicationStatus, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function formatStatus(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

export default function HotelApplicationsPage() {
  const [data, setData] = useState<ApplicationResponse | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '15',
      });

      if (search.trim()) {
        params.set('q', search.trim());
      }

      if (status !== 'ALL') {
        params.set('status', status);
      }

      const response = await fetch(`/api/platform/hotel-applications?${params.toString()}`, {
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load hotel applications.');
      }

      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadApplications();
    }, 300);

    return () => clearTimeout(timer);
  }, [loadApplications]);

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  function changeSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  const pendingCount =
    data?.statusCounts.find((item) => item.status === 'PENDING_APPROVAL')?.count ?? 0;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-slate-500">Platform administration</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Hotel applications</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review and monitor hotels applying to join the platform.
          </p>
        </div>

        <Link
          href="/platform/hotels"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          View all hotels
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Applications found</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{data?.total ?? '—'}</p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-800">Pending review</p>
          <p className="mt-2 text-3xl font-bold text-amber-900">{data ? pendingCount : '—'}</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search hotel name, email, phone or city..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <select
            value={status}
            onChange={(event) => changeStatus(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm outline-none focus:border-blue-500"
          >
            {statuses.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadApplications()}
            className="font-semibold underline"
          >
            Try again
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Application records</h2>
          <p className="mt-1 text-sm text-slate-500">
            Hotel registration records and their current review status.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Hotel</th>
                <th className="px-5 py-3 font-semibold">Contact</th>
                <th className="px-5 py-3 font-semibold">Location</th>
                <th className="px-5 py-3 font-semibold">Resources</th>
                <th className="px-5 py-3 font-semibold">Submitted</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Action</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    Loading hotel applications...
                  </td>
                </tr>
              )}

              {!loading && !error && data?.items.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    No hotel applications found.
                  </td>
                </tr>
              )}

              {!loading &&
                data?.items.map((hotel) => (
                  <tr key={hotel.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-900">{hotel.name}</p>
                      <p className="mt-1 text-xs text-slate-500">{hotel.slug}</p>
                    </td>

                    <td className="px-5 py-4">
                      <p className="text-slate-700">{hotel.email || 'No email'}</p>
                      <p className="mt-1 text-xs text-slate-500">{hotel.phone || 'No phone'}</p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      {[hotel.city, hotel.region, hotel.country].filter(Boolean).join(', ')}
                    </td>

                    <td className="px-5 py-4 text-slate-600">
                      <p>{hotel.counts.rooms} rooms</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {hotel.counts.staff} staff · {hotel.counts.roomTypes} room types
                      </p>
                    </td>

                    <td className="px-5 py-4 text-slate-600">{formatDate(hotel.createdAt)}</td>

                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[hotel.status]}`}
                      >
                        {formatStatus(hotel.status)}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <Link
                        href={`/platform/hotel-applications/${hotel.id}`}
                        className="font-semibold text-blue-600 hover:text-blue-800"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col gap-3 border-t border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-500">
            {data ? `Showing ${data.items.length} of ${data.total} applications` : ' '}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => current - 1)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <span className="px-2 text-sm text-slate-600">
              Page {data?.page ?? page} of {data?.totalPages ?? 1}
            </span>

            <button
              type="button"
              disabled={loading || !data || page >= data.totalPages}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Filter,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';

type HotelOption = {
  id: string;
  name: string;
};

type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'NO_SHOW';

type Booking = {
  id: string;
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  totalAmountMinor: number;
  currency: string;
  status: BookingStatus;
  createdAt: string;
  user?: {
    id?: string;
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
  };
  roomType?: {
    id?: string;
    name?: string;
  };
  payments?: Array<{
    paymentReference: string;
    method: string;
    status: string;
    amountMinor: number;
    currency: string;
    createdAt: string;
    paidAt?: string | null;
  }>;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type BookingResponse = {
  hotel?: {
    id?: string;
    name?: string;
  };
  items?: Booking[];
  pagination?: Pagination;
};

const DEFAULT_PAGINATION: Pagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

const STATUS_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CHECKED_IN', label: 'Checked in' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'NO_SHOW', label: 'No show' },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function extractHotels(payload: unknown): HotelOption[] {
  if (!isRecord(payload)) return [];

  const user = isRecord(payload.user) ? payload.user : payload;

  const possibleLists = [
    user.hotels,
    payload.hotels,
    user.hotelMemberships,
    payload.hotelMemberships,
  ];

  const result: HotelOption[] = [];

  for (const list of possibleLists) {
    if (!Array.isArray(list)) continue;

    for (const item of list) {
      if (!isRecord(item)) continue;

      if (item.isActive === false) continue;

      const hotel = isRecord(item.hotel) ? item.hotel : item;

      const id = getString(hotel.id);
      const name = getString(hotel.name);

      if (id && name && !result.some((existing) => existing.id === id)) {
        result.push({ id, name });
      }
    }
  }

  return result;
}

function formatDate(value: string): string {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatMoney(amountMinor: number, currency: string): string {
  const amount = Number(amountMinor);

  if (!Number.isFinite(amount)) return '—';

  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

function statusClasses(status: BookingStatus): string {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-emerald-50 text-emerald-700 ring-emerald-200';
    case 'CHECKED_IN':
      return 'bg-blue-50 text-blue-700 ring-blue-200';
    case 'COMPLETED':
      return 'bg-slate-100 text-slate-700 ring-slate-200';
    case 'PENDING':
      return 'bg-amber-50 text-amber-700 ring-amber-200';
    case 'CANCELLED':
      return 'bg-rose-50 text-rose-700 ring-rose-200';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 ring-red-200';
    case 'NO_SHOW':
      return 'bg-orange-50 text-orange-700 ring-orange-200';
    default:
      return 'bg-slate-100 text-slate-700 ring-slate-200';
  }
}

function statusLabel(status: BookingStatus): string {
  return status
    .toLowerCase()
    .replaceAll('_', ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function BookingsPage() {
  const [hotels, setHotels] = useState<HotelOption[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [pagination, setPagination] = useState<Pagination>(DEFAULT_PAGINATION);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [checkInFrom, setCheckInFrom] = useState('');
  const [checkInTo, setCheckInTo] = useState('');

  const [loadingHotels, setLoadingHotels] = useState(true);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [error, setError] = useState('');
  const [hotelError, setHotelError] = useState('');

  const selectedHotel = useMemo(
    () => hotels.find((hotel) => hotel.id === selectedHotelId),
    [hotels, selectedHotelId],
  );

  const loadHotels = useCallback(async () => {
    setLoadingHotels(true);
    setHotelError('');

    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message = isRecord(payload)
          ? getString(payload.message, 'Unable to load your account.')
          : 'Unable to load your account.';

        throw new Error(message);
      }

      if (isRecord(payload)) {
        const roles = Array.isArray(payload.roles) ? payload.roles : [];

        if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
          window.location.replace('/platform/overview');
          return;
        }
      }

      const availableHotels = extractHotels(payload);

      setHotels(availableHotels);

      setSelectedHotelId((current) => {
        if (current && availableHotels.some((hotel) => hotel.id === current)) {
          return current;
        }

        return availableHotels[0]?.id ?? '';
      });

      if (availableHotels.length === 0) {
        setHotelError('No active hotel memberships were found for this account.');
      }
    } catch (err) {
      setHotelError(err instanceof Error ? err.message : 'Unable to load your hotel memberships.');
    } finally {
      setLoadingHotels(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!selectedHotelId) {
      setBookings([]);
      setPagination(DEFAULT_PAGINATION);
      return;
    }

    setLoadingBookings(true);
    setError('');

    try {
      const params = new URLSearchParams();

      params.set('page', String(pagination.page));
      params.set('limit', String(pagination.limit));

      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (checkInFrom) params.set('checkInFrom', checkInFrom);
      if (checkInTo) params.set('checkInTo', checkInTo);

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(selectedHotelId)}/bookings?${params.toString()}`,
        {
          method: 'GET',
          headers: { Accept: 'application/json' },
          cache: 'no-store',
        },
      );

      const payload: unknown = await response.json();

      if (!response.ok) {
        const message = isRecord(payload)
          ? getString(payload.message, 'Unable to load bookings.')
          : 'Unable to load bookings.';

        throw new Error(message);
      }

      if (!isRecord(payload)) {
        throw new Error('The server returned an unexpected bookings response.');
      }

      const data = payload as BookingResponse;

      setBookings(Array.isArray(data.items) ? data.items : []);

      if (data.pagination) {
        setPagination((current) => ({
          page: Number(data.pagination?.page) || current.page,
          limit: Number(data.pagination?.limit) || current.limit,
          total: Number(data.pagination?.total) || 0,
          totalPages: Number(data.pagination?.totalPages) || 0,
          hasNextPage: Boolean(data.pagination?.hasNextPage),
          hasPreviousPage: Boolean(data.pagination?.hasPreviousPage),
        }));
      } else {
        setPagination((current) => ({
          ...current,
          total: Array.isArray(data.items) ? data.items.length : 0,
          totalPages: 1,
          hasNextPage: false,
          hasPreviousPage: false,
        }));
      }
    } catch (err) {
      setBookings([]);
      setError(err instanceof Error ? err.message : 'Unable to retrieve hotel bookings.');
    } finally {
      setLoadingBookings(false);
    }
  }, [selectedHotelId, pagination.page, pagination.limit, search, status, checkInFrom, checkInTo]);

  useEffect(() => {
    void loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
    }, 350);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  useEffect(() => {
    setPagination((current) => ({ ...current, page: 1 }));
  }, [selectedHotelId, search, status, checkInFrom, checkInTo]);

  const pendingCount = useMemo(
    () => bookings.filter((booking) => booking.status === 'PENDING').length,
    [bookings],
  );

  const confirmedCount = useMemo(
    () =>
      bookings.filter(
        (booking) => booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN',
      ).length,
    [bookings],
  );

  const clearFilters = () => {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setCheckInFrom('');
    setCheckInTo('');
    setPagination((current) => ({ ...current, page: 1 }));
  };

  const changePage = (nextPage: number) => {
    setPagination((current) => ({
      ...current,
      page: Math.max(1, nextPage),
    }));
  };

  const hasFilters = searchInput !== '' || status !== '' || checkInFrom !== '' || checkInTo !== '';

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-500">
              <Building2 className="h-4 w-4" />
              Hotel operations
              <span className="text-slate-300">/</span>
              Bookings
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Bookings management
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View reservations, guest information, stay dates, and booking statuses.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              void loadBookings();
              void loadHotels();
            }}
            disabled={loadingBookings || loadingHotels}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${loadingBookings || loadingHotels ? 'animate-spin' : ''}`}
            />
            Refresh
          </button>
        </header>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <label htmlFor="hotel-select" className="mb-2 block text-sm font-semibold text-slate-700">
            Select hotel
          </label>

          <div className="relative max-w-xl">
            <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <select
              id="hotel-select"
              value={selectedHotelId}
              onChange={(event) => {
                setSelectedHotelId(event.target.value);
                setPagination((current) => ({ ...current, page: 1 }));
              }}
              disabled={loadingHotels || hotels.length === 0}
              className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm font-medium text-slate-800 outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-200 disabled:cursor-not-allowed disabled:bg-slate-100"
            >
              {loadingHotels && <option value="">Loading hotels...</option>}

              {!loadingHotels && hotels.length === 0 && (
                <option value="">No available hotels</option>
              )}

              {hotels.map((hotel) => (
                <option key={hotel.id} value={hotel.id}>
                  {hotel.name}
                </option>
              ))}
            </select>
          </div>

          {selectedHotel && (
            <p className="mt-2 text-xs text-slate-500">
              Showing reservations for {selectedHotel.name}.
            </p>
          )}
        </section>

        {hotelError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
          >
            {hotelError}
          </div>
        )}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total matching bookings</span>
              <ClipboardList className="h-5 w-5 text-slate-400" />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              {loadingBookings ? '—' : pagination.total}
            </p>
            <p className="mt-1 text-xs text-slate-500">Based on the current filters</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Pending on this page</span>
              <Clock3 className="h-5 w-5 text-amber-500" />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              {loadingBookings ? '—' : pendingCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">Awaiting further processing</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Confirmed / checked in</span>
              <Users className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="mt-3 text-3xl font-bold tracking-tight text-slate-950">
              {loadingBookings ? '—' : confirmedCount}
            </p>
            <p className="mt-1 text-xs text-slate-500">On the current page</p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4 sm:p-5">
            <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
              <div>
                <h2 className="text-lg font-bold text-slate-950">Reservation records</h2>
                <p className="mt-1 text-sm text-slate-500">
                  Search and filter reservations for the selected hotel.
                </p>
              </div>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-2 self-start rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                  Clear filters
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <div className="relative xl:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search reference, guest, email, or phone..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition placeholder:text-slate-400 focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                />
              </div>

              <div className="relative">
                <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                  className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  aria-label="Filter by booking status"
                >
                  {STATUS_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2 md:col-span-2 xl:col-span-4 xl:grid-cols-4">
                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-500">
                    Check-in from
                  </span>
                  <input
                    type="date"
                    value={checkInFrom}
                    onChange={(event) => setCheckInFrom(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-slate-500">Check-in to</span>
                  <input
                    type="date"
                    min={checkInFrom || undefined}
                    value={checkInTo}
                    onChange={(event) => setCheckInTo(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400 focus:ring-2 focus:ring-slate-100"
                  />
                </label>

                <div className="flex items-end text-xs text-slate-500 xl:col-span-2">
                  <CalendarDays className="mr-2 h-4 w-4 shrink-0" />
                  Date filters apply to the booking check-in date.
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
            >
              <p className="font-semibold">Unable to load bookings</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={() => void loadBookings()}
                className="mt-3 font-semibold underline underline-offset-2"
              >
                Try again
              </button>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead className="bg-slate-50">
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-4 font-semibold">Booking</th>
                  <th className="px-5 py-4 font-semibold">Guest</th>
                  <th className="px-5 py-4 font-semibold">Room</th>
                  <th className="px-5 py-4 font-semibold">Stay dates</th>
                  <th className="px-5 py-4 font-semibold">Guests</th>
                  <th className="px-5 py-4 font-semibold">Total</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {loadingBookings && (
                  <tr>
                    <td colSpan={7} className="px-5 py-14 text-center">
                      <RefreshCw className="mx-auto h-6 w-6 animate-spin text-slate-400" />
                      <p className="mt-3 text-sm text-slate-500">Loading reservation records...</p>
                    </td>
                  </tr>
                )}

                {!loadingBookings && !error && bookings.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-16 text-center">
                      <ClipboardList className="mx-auto h-9 w-9 text-slate-300" />
                      <p className="mt-3 font-semibold text-slate-700">No bookings found</p>
                      <p className="mt-1 text-sm text-slate-500">
                        Try changing your search or filters.
                      </p>
                    </td>
                  </tr>
                )}

                {!loadingBookings &&
                  bookings.map((booking) => (
                    <tr key={booking.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">{booking.bookingReference}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          Created {formatDate(booking.createdAt)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {booking.user?.fullName || 'Guest'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {booking.user?.email || 'No email provided'}
                        </p>
                        {booking.user?.phone && (
                          <p className="mt-1 text-xs text-slate-500">{booking.user.phone}</p>
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-medium text-slate-800">
                          {booking.roomType?.name || 'Room'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {booking.numberOfRooms} room
                          {booking.numberOfRooms === 1 ? '' : 's'}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm font-medium text-slate-800">
                          {formatDate(booking.checkInDate)}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          to {formatDate(booking.checkOutDate)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="text-sm text-slate-800">
                          {booking.adultCount} adult
                          {booking.adultCount === 1 ? '' : 's'}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">{booking.childCount} children</p>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-900">
                          {formatMoney(booking.totalAmountMinor, booking.currency)}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusClasses(
                            booking.status,
                          )}`}
                        >
                          {statusLabel(booking.status)}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <footer className="flex flex-col gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-sm text-slate-500">
              {pagination.total === 0
                ? 'No records'
                : `Showing ${(pagination.page - 1) * pagination.limit + 1}–${Math.min(
                    pagination.page * pagination.limit,
                    pagination.total,
                  )} of ${pagination.total} bookings`}
            </p>

            <div className="flex items-center gap-2">
              <label htmlFor="page-size" className="text-xs text-slate-500">
                Rows
              </label>

              <select
                id="page-size"
                value={pagination.limit}
                onChange={(event) => {
                  const nextLimit = Number(event.target.value);

                  setPagination((current) => ({
                    ...current,
                    page: 1,
                    limit: nextLimit,
                  }));
                }}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-slate-400"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>

              <button
                type="button"
                onClick={() => changePage(pagination.page - 1)}
                disabled={!pagination.hasPreviousPage || loadingBookings}
                aria-label="Previous page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <span className="min-w-20 text-center text-sm font-medium text-slate-700">
                Page {pagination.page}
                {pagination.totalPages > 0 ? ` of ${pagination.totalPages}` : ''}
              </span>

              <button
                type="button"
                onClick={() => changePage(pagination.page + 1)}
                disabled={!pagination.hasNextPage || loadingBookings}
                aria-label="Next page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </footer>
        </section>

        <p className="text-xs leading-5 text-slate-400">
          Booking information is restricted to authorized members of the selected hotel. This page
          currently provides reservation viewing and filtering; booking status changes are handled
          separately through authorized staff workflows.
        </p>
      </div>
    </main>
  );
}

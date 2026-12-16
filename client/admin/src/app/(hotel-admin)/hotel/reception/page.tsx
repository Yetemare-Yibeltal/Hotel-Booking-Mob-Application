'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  CalendarDays,
  CheckCircle2,
  Clock3,
  LogIn,
  LogOut,
  LoaderCircle,
  RefreshCw,
  Search,
  UserRound,
  X,
} from 'lucide-react';

interface HotelMembership {
  role: string;
  hotel: {
    id: string;
    name: string;
    slug: string;
  };
}

interface ProfileResponse {
  hotels?: HotelMembership[];
}

interface BookingPayment {
  paymentReference: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  createdAt: string;
  paidAt: string | null;
}

interface Booking {
  id: string;
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  nightlyRateMinor: number;
  totalAmountMinor: number;
  currency: string;
  status: string;
  specialRequests: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
  };
  roomType: {
    id: string;
    name: string;
  };
  payments: BookingPayment[];
}

interface BookingListResponse {
  hotel?: {
    id: string;
    name: string;
    slug: string;
  };
  items: Booking[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

interface Room {
  id: string;
  hotelId: string;
  roomTypeId: string;
  roomNumber: string;
  floor: number | null;
  status: string;
  roomType: {
    id: string;
    name: string;
    nameAm?: string | null;
    basePriceMinor: number;
    currency: string;
    maxAdults: number;
    maxChildren: number;
    bedConfig?: string | null;
    sizeSqm?: number | null;
  };
}

interface RoomAssignment {
  id: string;
  releasedAt: string | null;
  releaseReason: string | null;
  room: {
    id: string;
    roomNumber: string;
    floor: number | null;
    status: string;
    roomType: {
      id: string;
      name: string;
      nameAm?: string | null;
    };
  };
  assignedBy: {
    id: string;
    fullName: string;
    email: string | null;
  };
}

interface AssignmentResponse {
  booking: {
    id: string;
    bookingReference: string;
    checkInDate: string;
    checkOutDate: string;
    numberOfRooms: number;
    status: string;
  };
  assignments: RoomAssignment[];
  activeAssignmentCount: number;
}

interface ApiErrorResponse {
  message?: string | string[];
}

const styles = {
  card: 'rounded-2xl border border-gray-200 bg-white p-5 shadow-sm',
  muted: 'text-sm text-gray-500',
  primaryButton:
    'inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50',
  secondaryButton:
    'inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50',
  input:
    'w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100',
};

async function readError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as ApiErrorResponse;

    if (Array.isArray(data.message)) {
      return data.message.join(', ');
    }

    if (data.message) {
      return data.message;
    }
  } catch {
    // The server did not return JSON.
  }

  return `Request failed (${response.status}).`;
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function formatMoney(amountMinor: number, currency: string): string {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function statusClass(status: string): string {
  switch (status) {
    case 'CONFIRMED':
      return 'bg-blue-50 text-blue-700';
    case 'CHECKED_IN':
      return 'bg-green-50 text-green-700';
    case 'COMPLETED':
      return 'bg-gray-100 text-gray-700';
    case 'PENDING':
      return 'bg-amber-50 text-amber-700';
    case 'CANCELLED':
    case 'REJECTED':
    case 'NO_SHOW':
      return 'bg-red-50 text-red-700';
    default:
      return 'bg-gray-100 text-gray-600';
  }
}

export default function ReceptionPage() {
  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(true);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [assignmentData, setAssignmentData] = useState<AssignmentResponse | null>(null);
  const [loadingAssignments, setLoadingAssignments] = useState(false);

  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);

  const [actionLoading, setActionLoading] = useState(false);
  const [pageError, setPageError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const selectedBooking = useMemo(
    () => bookings.find((booking) => booking.id === selectedBookingId) ?? null,
    [bookings, selectedBookingId],
  );

  const activeAssignments = useMemo(
    () => assignmentData?.assignments.filter((assignment) => assignment.releasedAt === null) ?? [],
    [assignmentData],
  );

  const historicalAssignments = useMemo(
    () => assignmentData?.assignments.filter((assignment) => assignment.releasedAt !== null) ?? [],
    [assignmentData],
  );

  const availableRooms = useMemo(() => {
    if (!selectedBooking) {
      return [];
    }

    return rooms.filter(
      (room) => room.roomTypeId === selectedBooking.roomType.id && room.status === 'AVAILABLE',
    );
  }, [rooms, selectedBooking]);

  const loadProfile = useCallback(async () => {
    setLoadingProfile(true);
    setPageError('');

    try {
      const response = await fetch('/api/auth/me');

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const profile = (await response.json()) as ProfileResponse;
      const availableMemberships = profile.hotels ?? [];

      setMemberships(availableMemberships);

      if (availableMemberships.length === 0) {
        setPageError('Your account does not have an active hotel membership.');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const requestedHotelId = params.get('hotelId');

      const initialMembership =
        availableMemberships.find((membership) => membership.hotel.id === requestedHotelId) ??
        availableMemberships[0];

      setHotelId(initialMembership.hotel.id);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to load your profile.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const loadBookings = useCallback(async () => {
    if (!hotelId) {
      return;
    }

    setLoadingBookings(true);
    setPageError('');

    try {
      const params = new URLSearchParams({
        page: '1',
        limit: '50',
      });

      if (search.trim()) {
        params.set('search', search.trim());
      }

      if (statusFilter) {
        params.set('status', statusFilter);
      }

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/bookings?${params.toString()}`,
      );

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const result = (await response.json()) as BookingListResponse;
      const nextBookings = result.items ?? [];

      setBookings(nextBookings);

      setSelectedBookingId((current) => {
        if (current && nextBookings.some((booking) => booking.id === current)) {
          return current;
        }

        return nextBookings[0]?.id ?? '';
      });
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to load bookings.');
      setBookings([]);
      setSelectedBookingId('');
    } finally {
      setLoadingBookings(false);
    }
  }, [hotelId, search, statusFilter]);

  const loadRooms = useCallback(async () => {
    if (!hotelId) {
      return;
    }

    setLoadingRooms(true);

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}/rooms`);

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      const result = (await response.json()) as Room[];
      setRooms(Array.isArray(result) ? result : []);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to load rooms.');
      setRooms([]);
    } finally {
      setLoadingRooms(false);
    }
  }, [hotelId]);

  const loadAssignments = useCallback(
    async (bookingId: string) => {
      if (!hotelId || !bookingId) {
        setAssignmentData(null);
        return;
      }

      setLoadingAssignments(true);
      setAssignmentData(null);
      setSelectedRoomIds([]);

      try {
        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(bookingId)}/room-assignments`,
        );

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        if (!response.ok) {
          throw new Error(await readError(response));
        }

        const result = (await response.json()) as AssignmentResponse;
        setAssignmentData(result);
      } catch (error) {
        setPageError(error instanceof Error ? error.message : 'Unable to load room assignments.');
      } finally {
        setLoadingAssignments(false);
      }
    },
    [hotelId],
  );

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    if (!hotelId) {
      return;
    }

    setSelectedBookingId('');
    setAssignmentData(null);
    setBookings([]);
    setRooms([]);

    void loadBookings();
    void loadRooms();
  }, [hotelId, loadBookings, loadRooms]);

  useEffect(() => {
    if (selectedBookingId) {
      void loadAssignments(selectedBookingId);
    } else {
      setAssignmentData(null);
      setSelectedRoomIds([]);
    }
  }, [selectedBookingId, loadAssignments]);

  const refreshAll = async () => {
    setActionMessage('');
    await Promise.all([loadBookings(), loadRooms()]);

    if (selectedBookingId) {
      await loadAssignments(selectedBookingId);
    }
  };

  const toggleRoom = (roomId: string) => {
    setSelectedRoomIds((current) => {
      if (current.includes(roomId)) {
        return current.filter((id) => id !== roomId);
      }

      if (selectedBooking && current.length >= selectedBooking.numberOfRooms) {
        return current;
      }

      return [...current, roomId];
    });
  };

  const assignRooms = async () => {
    if (!hotelId || !selectedBooking) {
      return;
    }

    if (selectedRoomIds.length !== selectedBooking.numberOfRooms) {
      setPageError(`Select exactly ${selectedBooking.numberOfRooms} room(s) before assigning.`);
      return;
    }

    setActionLoading(true);
    setPageError('');
    setActionMessage('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(selectedBooking.id)}/room-assignments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            roomIds: selectedRoomIds,
          }),
        },
      );

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      setSelectedRoomIds([]);
      setActionMessage('Rooms assigned successfully.');

      await Promise.all([loadAssignments(selectedBooking.id), loadRooms()]);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Unable to assign rooms.');
    } finally {
      setActionLoading(false);
    }
  };

  const updateBookingStatus = async (status: 'CHECKED_IN' | 'COMPLETED') => {
    if (!hotelId || !selectedBooking) {
      return;
    }

    const actionName = status === 'CHECKED_IN' ? 'check in' : 'check out';

    const confirmed = window.confirm(
      `Are you sure you want to ${actionName} booking ${selectedBooking.bookingReference}?`,
    );

    if (!confirmed) {
      return;
    }

    setActionLoading(true);
    setPageError('');
    setActionMessage('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(selectedBooking.id)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status }),
        },
      );

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      if (!response.ok) {
        throw new Error(await readError(response));
      }

      setActionMessage(
        status === 'CHECKED_IN'
          ? 'Guest checked in successfully. Assigned rooms are now occupied.'
          : 'Guest checked out successfully. Assigned rooms have been moved to cleaning.',
      );

      await Promise.all([loadBookings(), loadRooms(), loadAssignments(selectedBooking.id)]);
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : `Unable to ${actionName} this booking.`,
      );
    } finally {
      setActionLoading(false);
    }
  };

  const canAssign = selectedBooking?.status === 'CONFIRMED' && activeAssignments.length === 0;

  const canCheckIn =
    selectedBooking?.status === 'CONFIRMED' &&
    activeAssignments.length === selectedBooking.numberOfRooms;

  const canCheckOut =
    selectedBooking?.status === 'CHECKED_IN' &&
    activeAssignments.length === selectedBooking.numberOfRooms;

  if (loadingProfile) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center gap-3 text-gray-500">
        <LoaderCircle className="h-5 w-5 animate-spin" />
        Loading reception...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Reception</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage arrivals, room assignments, check-ins, and check-outs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            className={`${styles.input} min-w-[190px]`}
            value={hotelId}
            onChange={(event) => {
              const nextHotelId = event.target.value;
              setHotelId(nextHotelId);

              const url = new URL(window.location.href);
              url.searchParams.set('hotelId', nextHotelId);
              window.history.replaceState({}, '', url.toString());
            }}
          >
            {memberships.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => void refreshAll()}
            disabled={loadingBookings || loadingRooms || actionLoading}
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {pageError && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">{pageError}</div>
          <button type="button" aria-label="Dismiss error" onClick={() => setPageError('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {actionMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <div className="flex-1">{actionMessage}</div>
          <button type="button" aria-label="Dismiss message" onClick={() => setActionMessage('')}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Total bookings',
            value: bookings.length,
            icon: CalendarDays,
          },
          {
            label: 'Confirmed',
            value: bookings.filter((item) => item.status === 'CONFIRMED').length,
            icon: CheckCircle2,
          },
          {
            label: 'Currently checked in',
            value: bookings.filter((item) => item.status === 'CHECKED_IN').length,
            icon: LogIn,
          },
          {
            label: 'Completed',
            value: bookings.filter((item) => item.status === 'COMPLETED').length,
            icon: LogOut,
          },
        ].map((stat) => {
          const Icon = stat.icon;

          return (
            <div key={stat.label} className={styles.card}>
              <div className="flex items-center justify-between">
                <p className={styles.muted}>{stat.label}</p>
                <Icon className="h-5 w-5 text-gray-400" />
              </div>
              <p className="mt-3 text-2xl font-bold text-gray-900">{stat.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.5fr)]">
        <section className={`${styles.card} min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Bookings</h2>
              <p className={styles.muted}>Select a booking to manage its arrival or departure.</p>
            </div>

            {loadingBookings && <LoaderCircle className="h-5 w-5 animate-spin text-gray-400" />}
          </div>

          <div className="mt-4 space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                className={`${styles.input} pl-9`}
                placeholder="Search reference, guest, or phone..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void loadBookings();
                  }
                }}
              />
            </div>

            <div className="flex gap-2">
              <select
                className={styles.input}
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
              >
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="CHECKED_IN">Checked in</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REJECTED">Rejected</option>
                <option value="NO_SHOW">No show</option>
              </select>

              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => void loadBookings()}
                disabled={loadingBookings}
              >
                Search
              </button>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            {loadingBookings && bookings.length === 0 ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-gray-500">
                <LoaderCircle className="h-4 w-4 animate-spin" />
                Loading bookings...
              </div>
            ) : bookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-200 px-4 py-10 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-gray-300" />
                <p className="mt-3 text-sm font-medium text-gray-700">No bookings found</p>
                <p className="mt-1 text-xs text-gray-500">
                  Try changing your search or status filter.
                </p>
              </div>
            ) : (
              bookings.map((booking) => (
                <button
                  key={booking.id}
                  type="button"
                  onClick={() => {
                    setSelectedBookingId(booking.id);
                    setPageError('');
                    setActionMessage('');
                  }}
                  className={`w-full rounded-xl border p-4 text-left transition ${
                    selectedBookingId === booking.id
                      ? 'border-blue-400 bg-blue-50/60 ring-1 ring-blue-100'
                      : 'border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">
                        {booking.user.fullName}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">{booking.bookingReference}</p>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${statusClass(booking.status)}`}
                    >
                      {booking.status.replaceAll('_', ' ')}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-gray-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {formatDate(booking.checkInDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <BedDouble className="h-3.5 w-3.5" />
                      {booking.numberOfRooms} room(s)
                    </span>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        <section className="min-w-0 space-y-5">
          {!selectedBooking ? (
            <div className={`${styles.card} py-16 text-center`}>
              <UserRound className="mx-auto h-10 w-10 text-gray-300" />
              <h2 className="mt-3 font-semibold text-gray-800">Select a booking</h2>
              <p className="mt-1 text-sm text-gray-500">
                Booking details and reception actions will appear here.
              </p>
            </div>
          ) : (
            <>
              <div className={styles.card}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Booking reference
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-gray-900">
                      {selectedBooking.bookingReference}
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">{selectedBooking.roomType.name}</p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusClass(selectedBooking.status)}`}
                  >
                    {selectedBooking.status.replaceAll('_', ' ')}
                  </span>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className={styles.muted}>Check-in date</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatDate(selectedBooking.checkInDate)}
                    </p>
                  </div>
                  <div>
                    <p className={styles.muted}>Check-out date</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {formatDate(selectedBooking.checkOutDate)}
                    </p>
                  </div>
                  <div>
                    <p className={styles.muted}>Rooms requested</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {selectedBooking.numberOfRooms}
                    </p>
                  </div>
                  <div>
                    <p className={styles.muted}>Guests</p>
                    <p className="mt-1 font-semibold text-gray-900">
                      {selectedBooking.adultCount} adults, {selectedBooking.childCount} children
                    </p>
                  </div>
                </div>
              </div>

              <div className={styles.card}>
                <div className="flex items-center gap-2">
                  <UserRound className="h-5 w-5 text-gray-400" />
                  <h3 className="font-semibold text-gray-900">Guest information</h3>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <p className={styles.muted}>Full name</p>
                    <p className="font-medium text-gray-900">{selectedBooking.user.fullName}</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <p className={styles.muted}>Email</p>
                      <p className="break-all text-sm text-gray-800">
                        {selectedBooking.user.email || 'Not provided'}
                      </p>
                    </div>
                    <div>
                      <p className={styles.muted}>Phone</p>
                      <p className="text-sm text-gray-800">
                        {selectedBooking.user.phone || 'Not provided'}
                      </p>
                    </div>
                  </div>

                  {selectedBooking.specialRequests && (
                    <div className="rounded-xl bg-gray-50 p-3">
                      <p className={styles.muted}>Special requests</p>
                      <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
                        {selectedBooking.specialRequests}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className={styles.card}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <BedDouble className="h-5 w-5 text-gray-400" />
                    <h3 className="font-semibold text-gray-900">Room assignments</h3>
                  </div>

                  {loadingAssignments && (
                    <LoaderCircle className="h-4 w-4 animate-spin text-gray-400" />
                  )}
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  {activeAssignments.length} of {selectedBooking.numberOfRooms} required room(s)
                  assigned.
                </p>

                {!loadingAssignments && activeAssignments.length > 0 && (
                  <div className="mt-4 space-y-2">
                    {activeAssignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-green-100 bg-green-50/50 p-3"
                      >
                        <div>
                          <p className="font-semibold text-gray-900">
                            Room {assignment.room.roomNumber}
                          </p>
                          <p className="text-xs text-gray-500">
                            {assignment.room.roomType.name}
                            {assignment.room.floor !== null
                              ? ` · Floor ${assignment.room.floor}`
                              : ''}
                          </p>
                        </div>
                        <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-green-700">
                          {assignment.room.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {!loadingAssignments && activeAssignments.length === 0 && (
                  <p className="mt-4 rounded-xl bg-gray-50 p-4 text-sm text-gray-500">
                    No active room assignments for this booking.
                  </p>
                )}

                {historicalAssignments.length > 0 && (
                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-400">
                      Previous assignments
                    </p>
                    <div className="space-y-2">
                      {historicalAssignments.map((assignment) => (
                        <div
                          key={assignment.id}
                          className="flex items-center justify-between gap-3 rounded-lg bg-gray-50 p-3 text-sm"
                        >
                          <div>
                            <p className="font-medium text-gray-700">
                              Room {assignment.room.roomNumber}
                            </p>
                            <p className="text-xs text-gray-500">
                              {assignment.releaseReason || 'Released'}
                            </p>
                          </div>
                          <span className="text-xs text-gray-500">
                            {assignment.releasedAt ? formatDate(assignment.releasedAt) : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {canAssign && (
                  <div className="mt-5 border-t border-gray-100 pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-gray-900">Assign rooms</h4>
                        <p className="text-xs text-gray-500">
                          Select {selectedBooking.numberOfRooms} available room(s) of type{' '}
                          {selectedBooking.roomType.name}.
                        </p>
                      </div>

                      {loadingRooms && (
                        <LoaderCircle className="h-4 w-4 animate-spin text-gray-400" />
                      )}
                    </div>

                    {availableRooms.length === 0 ? (
                      <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">
                        No available rooms of this room type were found.
                      </p>
                    ) : (
                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {availableRooms.map((room) => {
                          const checked = selectedRoomIds.includes(room.id);

                          return (
                            <label
                              key={room.id}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                                checked
                                  ? 'border-blue-400 bg-blue-50'
                                  : 'border-gray-200 hover:bg-gray-50'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleRoom(room.id)}
                                disabled={
                                  !checked &&
                                  selectedRoomIds.length >= selectedBooking.numberOfRooms
                                }
                                className="h-4 w-4 accent-blue-600"
                              />
                              <span className="min-w-0">
                                <span className="block text-sm font-semibold text-gray-900">
                                  Room {room.roomNumber}
                                </span>
                                <span className="block text-xs text-gray-500">
                                  {room.floor !== null
                                    ? `Floor ${room.floor}`
                                    : 'Floor not specified'}
                                </span>
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-gray-500">
                        {selectedRoomIds.length} / {selectedBooking.numberOfRooms} selected
                      </p>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={() => void assignRooms()}
                        disabled={
                          actionLoading || selectedRoomIds.length !== selectedBooking.numberOfRooms
                        }
                      >
                        {actionLoading && <LoaderCircle className="h-4 w-4 animate-spin" />}
                        Assign selected rooms
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className={styles.card}>
                <div className="flex items-center gap-2">
                  <Clock3 className="h-5 w-5 text-gray-400" />
                  <h3 className="font-semibold text-gray-900">Reception actions</h3>
                </div>

                <p className="mt-1 text-sm text-gray-500">
                  Check-in and check-out are validated by the server against the booking status and
                  room assignment state.
                </p>

                <div className="mt-5 flex flex-wrap gap-3">
                  {selectedBooking.status === 'CONFIRMED' && (
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => void updateBookingStatus('CHECKED_IN')}
                      disabled={actionLoading || loadingAssignments || !canCheckIn}
                    >
                      {actionLoading ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <LogIn className="h-4 w-4" />
                      )}
                      Check in guest
                    </button>
                  )}

                  {selectedBooking.status === 'CHECKED_IN' && (
                    <button
                      type="button"
                      className={styles.primaryButton}
                      onClick={() => void updateBookingStatus('COMPLETED')}
                      disabled={actionLoading || loadingAssignments || !canCheckOut}
                    >
                      {actionLoading ? (
                        <LoaderCircle className="h-4 w-4 animate-spin" />
                      ) : (
                        <LogOut className="h-4 w-4" />
                      )}
                      Check out guest
                    </button>
                  )}

                  {selectedBooking.status === 'COMPLETED' && (
                    <span className="inline-flex items-center gap-2 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-600">
                      <CheckCircle2 className="h-4 w-4" />
                      Stay completed
                    </span>
                  )}

                  {!['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(selectedBooking.status) && (
                    <span className="rounded-xl bg-gray-50 px-4 py-2.5 text-sm text-gray-500">
                      No reception actions are available for this booking status.
                    </span>
                  )}
                </div>

                {selectedBooking.status === 'CONFIRMED' && !canCheckIn && (
                  <p className="mt-3 text-xs text-amber-700">
                    Assign all {selectedBooking.numberOfRooms} required room(s) before checking in
                    this guest.
                  </p>
                )}

                {selectedBooking.status === 'CHECKED_IN' && !canCheckOut && (
                  <p className="mt-3 text-xs text-amber-700">
                    The booking must have all required active room assignments before checkout.
                  </p>
                )}
              </div>

              <div className={styles.card}>
                <h3 className="font-semibold text-gray-900">Payment information</h3>

                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className={styles.muted}>Booking total</span>
                  <span className="text-lg font-bold text-gray-900">
                    {formatMoney(selectedBooking.totalAmountMinor, selectedBooking.currency)}
                  </span>
                </div>

                <div className="mt-4 border-t border-gray-100 pt-4">
                  {selectedBooking.payments.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No payment records are attached to this booking.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedBooking.payments.map((payment) => (
                        <div
                          key={payment.paymentReference}
                          className="flex flex-wrap items-center justify-between gap-3"
                        >
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {payment.method.replaceAll('_', ' ')}
                            </p>
                            <p className="text-xs text-gray-500">
                              {payment.paymentReference} · {payment.status}
                            </p>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">
                            {formatMoney(payment.amountMinor, payment.currency)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}

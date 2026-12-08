'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Eye,
  Filter,
  LoaderCircle,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';

type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'NO_SHOW';

interface HotelMembership {
  role: string;
  hotel: {
    id: string;
    slug: string;
    name: string;
    nameAm?: string | null;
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

interface Reservation {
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
  status: BookingStatus;
  specialRequests: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  roomType: {
    id: string;
    name: string;
  };
  payments: BookingPayment[];
}

interface ReservationsResponse {
  hotel: {
    id: string;
    name: string;
    slug: string;
  };
  items: Reservation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'CHECKED_IN', label: 'Checked in' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
  { value: 'REJECTED', label: 'Rejected' },
  { value: 'NO_SHOW', label: 'No show' },
];

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function formatMoney(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function statusStyle(status: BookingStatus) {
  const styles: Record<BookingStatus, { background: string; color: string }> = {
    PENDING: { background: '#fff7e6', color: '#a15c00' },
    CONFIRMED: { background: '#e8f5ee', color: '#187346' },
    CHECKED_IN: { background: '#e8f0ff', color: '#2456a6' },
    COMPLETED: { background: '#e9f7f4', color: '#087968' },
    CANCELLED: { background: '#f2f3f5', color: '#5f6872' },
    REJECTED: { background: '#fff0ef', color: '#b42318' },
    NO_SHOW: { background: '#fcebea', color: '#a12c2c' },
  };

  return styles[status] ?? styles.PENDING;
}

function statusLabel(status: BookingStatus) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 16,
        padding: '12px 0',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <span style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</span>
      <strong style={{ fontSize: 13, textAlign: 'right', overflowWrap: 'anywhere' }}>
        {value || '—'}
      </strong>
    </div>
  );
}

export default function HotelReservationsPage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [hotelName, setHotelName] = useState('');

  const [items, setItems] = useState<Reservation[]>([]);
  const [pagination, setPagination] = useState<ReservationsResponse['pagination'] | null>(null);

  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [checkInFrom, setCheckInFrom] = useState('');
  const [checkInTo, setCheckInTo] = useState('');

  const [selectedBooking, setSelectedBooking] = useState<Reservation | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedHotel = useMemo(
    () => hotels.find((membership) => membership.hotel.id === hotelId),
    [hotels, hotelId],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      setInitializing(true);
      setError('');

      try {
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          cache: 'no-store',
        });

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Unable to load your hotel account.');
        }

        const profile = (await response.json()) as ProfileResponse;
        const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

        if (!active) return;

        setHotels(memberships);

        const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');

        const selectedMembership =
          memberships.find((membership) => membership.hotel.id === requestedHotelId) ??
          memberships[0];

        if (selectedMembership) {
          setHotelId(selectedMembership.hotel.id);
          setHotelName(selectedMembership.hotel.name);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Unable to initialize reservations.');
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const loadReservations = useCallback(
    async (signal?: AbortSignal) => {
      if (!hotelId) return;

      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '20',
        });

        if (search) params.set('search', search);
        if (status) params.set('status', status);
        if (checkInFrom) params.set('checkInFrom', checkInFrom);
        if (checkInTo) params.set('checkInTo', checkInTo);

        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}/bookings?${params.toString()}`,
          {
            method: 'GET',
            cache: 'no-store',
            signal,
          },
        );

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load hotel reservations.');
        }

        const result = data as ReservationsResponse;

        setItems(Array.isArray(result.items) ? result.items : []);
        setPagination(result.pagination ?? null);
        setHotelName(result.hotel?.name || selectedHotel?.hotel.name || 'Hotel');
      } catch (cause) {
        if (cause instanceof Error && cause.name === 'AbortError') return;

        setError(cause instanceof Error ? cause.message : 'Unable to retrieve reservations.');
        setItems([]);
        setPagination(null);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [hotelId, page, search, status, checkInFrom, checkInTo, selectedHotel],
  );

  useEffect(() => {
    if (!hotelId || initializing) return;

    const controller = new AbortController();
    void loadReservations(controller.signal);

    return () => controller.abort();
  }, [hotelId, initializing, loadReservations]);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setStatus('');
    setCheckInFrom('');
    setCheckInTo('');
    setPage(1);
  }

  function changeHotel(nextHotelId: string) {
    if (!nextHotelId || nextHotelId === hotelId) return;

    window.location.assign(`/hotel/reservations?hotelId=${encodeURIComponent(nextHotelId)}`);
  }

  const firstItem =
    pagination && pagination.total > 0 ? (pagination.page - 1) * pagination.limit + 1 : 0;

  const lastItem = pagination ? Math.min(pagination.page * pagination.limit, pagination.total) : 0;

  if (initializing) {
    return (
      <div className="loading-screen">
        <LoaderCircle className="animate-spin" size={28} />
        <p>Loading hotel reservations...</p>
      </div>
    );
  }

  if (hotels.length === 0) {
    return (
      <section className="dashboard-card" style={{ padding: 32 }}>
        <AlertCircle size={28} />
        <h2>No hotel workspace available</h2>
        <p>Your account does not have an active hotel membership.</p>
      </section>
    );
  }

  return (
    <div>
      <div
        className="page-heading"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <span style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 700 }}>
            HOTEL OPERATIONS
          </span>
          <h1>Reservations</h1>
          <p>Manage guest reservations and review booking details.</p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={() => void loadReservations()}
          disabled={loading}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {hotels.length > 1 && (
        <div
          className="hotel-selector-card"
          style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 12 }}
        >
          <CalendarDays size={20} />
          <div style={{ flex: 1 }}>
            <strong>{hotelName || 'Select hotel'}</strong>
            <p style={{ margin: '3px 0 0', color: 'var(--muted)', fontSize: 12 }}>
              Current hotel workspace
            </p>
          </div>
          <div style={{ position: 'relative' }}>
            <select
              aria-label="Select hotel"
              value={hotelId}
              onChange={(event) => changeHotel(event.target.value)}
              style={{
                appearance: 'none',
                padding: '10px 34px 10px 12px',
                border: '1px solid var(--border)',
                borderRadius: 9,
                background: 'white',
                maxWidth: 220,
              }}
            >
              {hotels.map((membership) => (
                <option key={membership.hotel.id} value={membership.hotel.id}>
                  {membership.hotel.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              style={{ position: 'absolute', right: 10, top: 12, pointerEvents: 'none' }}
            />
          </div>
        </div>
      )}

      <div
        className="dashboard-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          marginBottom: 20,
        }}
      >
        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Total matching reservations</span>
          <strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>
            {pagination?.total ?? '—'}
          </strong>
        </article>
        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Current page</span>
          <strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>
            {pagination ? `${pagination.page} / ${Math.max(pagination.totalPages, 1)}` : '—'}
          </strong>
        </article>
        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Showing records</span>
          <strong style={{ display: 'block', fontSize: 27, marginTop: 8 }}>
            {pagination ? `${firstItem}–${lastItem}` : '—'}
          </strong>
        </article>
      </div>

      <section className="dashboard-card" style={{ padding: 20, marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            marginBottom: 16,
          }}
        >
          <Filter size={18} />
          <h2 style={{ margin: 0, fontSize: 16 }}>Find reservations</h2>
        </div>

        <form onSubmit={submitSearch}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <label>
              <span style={{ display: 'block', fontSize: 12, marginBottom: 7 }}>
                Guest or booking reference
              </span>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: 12,
                    color: 'var(--muted)',
                  }}
                />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Name, email, phone, reference"
                  maxLength={100}
                  style={{
                    width: '100%',
                    padding: '10px 10px 10px 34px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                  }}
                />
              </div>
            </label>

            <label>
              <span style={{ display: 'block', fontSize: 12, marginBottom: 7 }}>
                Booking status
              </span>
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'white',
                }}
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span style={{ display: 'block', fontSize: 12, marginBottom: 7 }}>Check-in from</span>
              <input
                type="date"
                value={checkInFrom}
                onChange={(event) => {
                  setCheckInFrom(event.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
            </label>

            <label>
              <span style={{ display: 'block', fontSize: 12, marginBottom: 7 }}>Check-in to</span>
              <input
                type="date"
                value={checkInTo}
                min={checkInFrom || undefined}
                onChange={(event) => {
                  setCheckInTo(event.target.value);
                  setPage(1);
                }}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                }}
              />
            </label>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="secondary-button" disabled={loading}>
                <Search size={15} />
                Search
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={resetFilters}
                title="Clear all filters"
              >
                <X size={15} />
                Clear
              </button>
            </div>
          </div>
        </form>
      </section>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 14,
            marginBottom: 18,
            background: '#fff0ef',
            color: '#a12c2c',
            borderRadius: 10,
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '18px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 16 }}>Reservation records</h2>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: '5px 0 0' }}>
              {pagination ? `${pagination.total} matching reservations` : 'Loading records'}
            </p>
          </div>
          {loading && <LoaderCircle size={19} className="animate-spin" />}
        </div>

        {items.length === 0 && !loading ? (
          <div style={{ textAlign: 'center', padding: '48px 20px' }}>
            <CalendarDays size={32} style={{ color: 'var(--muted)', marginBottom: 12 }} />
            <h3 style={{ margin: '0 0 7px' }}>No reservations found</h3>
            <p style={{ color: 'var(--muted)', fontSize: 13 }}>
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 850,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ background: 'var(--background)', textAlign: 'left' }}>
                  {[
                    'Booking reference',
                    'Guest',
                    'Room type',
                    'Stay',
                    'Guests',
                    'Total',
                    'Status',
                    'Details',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '13px 14px',
                        color: 'var(--muted)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((booking) => {
                  const badge = statusStyle(booking.status);

                  return (
                    <tr key={booking.id} style={{ borderTop: '1px solid var(--border)' }}>
                      <td style={{ padding: 14, fontWeight: 700 }}>
                        {booking.bookingReference}
                        <span
                          style={{
                            display: 'block',
                            color: 'var(--muted)',
                            fontSize: 11,
                            fontWeight: 400,
                            marginTop: 4,
                          }}
                        >
                          {formatDateTime(booking.createdAt)}
                        </span>
                      </td>
                      <td style={{ padding: 14 }}>
                        <strong>{booking.user.fullName}</strong>
                        <span
                          style={{
                            display: 'block',
                            color: 'var(--muted)',
                            fontSize: 11,
                            marginTop: 4,
                          }}
                        >
                          {booking.user.email}
                        </span>
                      </td>
                      <td style={{ padding: 14 }}>{booking.roomType.name}</td>
                      <td style={{ padding: 14, whiteSpace: 'nowrap' }}>
                        {formatDate(booking.checkInDate)}
                        <span style={{ display: 'block', color: 'var(--muted)', margin: '4px 0' }}>
                          to
                        </span>
                        {formatDate(booking.checkOutDate)}
                      </td>
                      <td style={{ padding: 14, whiteSpace: 'nowrap' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Users size={14} />
                          {booking.adultCount + booking.childCount}
                        </span>
                        <span style={{ color: 'var(--muted)', fontSize: 11 }}>
                          {booking.numberOfRooms} room(s)
                        </span>
                      </td>
                      <td style={{ padding: 14, fontWeight: 700, whiteSpace: 'nowrap' }}>
                        {formatMoney(booking.totalAmountMinor, booking.currency)}
                      </td>
                      <td style={{ padding: 14 }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '5px 9px',
                            borderRadius: 20,
                            fontSize: 11,
                            fontWeight: 700,
                            background: badge.background,
                            color: badge.color,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {statusLabel(booking.status)}
                        </span>
                      </td>
                      <td style={{ padding: 14 }}>
                        <button
                          type="button"
                          className="secondary-button"
                          style={{ padding: '7px 10px' }}
                          onClick={() => setSelectedBooking(booking)}
                        >
                          <Eye size={14} />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            padding: '15px 20px',
            borderTop: '1px solid var(--border)',
          }}
        >
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            {pagination
              ? `Showing ${firstItem}–${lastItem} of ${pagination.total}`
              : 'No pagination data'}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="secondary-button"
              disabled={!pagination?.hasPreviousPage || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              <ArrowLeft size={15} />
              Previous
            </button>
            <button
              type="button"
              className="secondary-button"
              disabled={!pagination?.hasNextPage || loading}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {selectedBooking && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedBooking(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(15, 28, 35, 0.48)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="reservation-detail-title"
            style={{
              background: 'white',
              width: 'min(520px, 100%)',
              height: '100%',
              overflowY: 'auto',
              padding: 24,
              boxShadow: '-10px 0 35px rgba(0,0,0,0.12)',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div>
                <span style={{ color: 'var(--primary)', fontSize: 11, fontWeight: 700 }}>
                  RESERVATION DETAILS
                </span>
                <h2 id="reservation-detail-title" style={{ margin: '5px 0 0', fontSize: 20 }}>
                  {selectedBooking.bookingReference}
                </h2>
              </div>
              <button
                type="button"
                className="secondary-button"
                aria-label="Close reservation details"
                onClick={() => setSelectedBooking(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{ marginBottom: 18 }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '6px 10px',
                  borderRadius: 20,
                  fontSize: 12,
                  fontWeight: 700,
                  ...statusStyle(selectedBooking.status),
                }}
              >
                {statusLabel(selectedBooking.status)}
              </span>
            </div>

            <h3 style={{ fontSize: 14 }}>Guest information</h3>
            <DetailRow label="Full name" value={selectedBooking.user.fullName} />
            <DetailRow label="Email" value={selectedBooking.user.email} />
            <DetailRow label="Phone" value={selectedBooking.user.phone || 'Not provided'} />

            <h3 style={{ fontSize: 14, marginTop: 24 }}>Stay information</h3>
            <DetailRow label="Room type" value={selectedBooking.roomType.name} />
            <DetailRow label="Check-in" value={formatDate(selectedBooking.checkInDate)} />
            <DetailRow label="Check-out" value={formatDate(selectedBooking.checkOutDate)} />
            <DetailRow label="Rooms reserved" value={String(selectedBooking.numberOfRooms)} />
            <DetailRow label="Adults" value={String(selectedBooking.adultCount)} />
            <DetailRow label="Children" value={String(selectedBooking.childCount)} />

            <h3 style={{ fontSize: 14, marginTop: 24 }}>Price information</h3>
            <DetailRow
              label="Nightly rate"
              value={formatMoney(selectedBooking.nightlyRateMinor, selectedBooking.currency)}
            />
            <DetailRow
              label="Total booking value"
              value={formatMoney(selectedBooking.totalAmountMinor, selectedBooking.currency)}
            />

            <h3 style={{ fontSize: 14, marginTop: 24 }}>Payment records</h3>
            {selectedBooking.payments.length === 0 ? (
              <p style={{ color: 'var(--muted)', fontSize: 13 }}>
                No payment records are attached to this reservation.
              </p>
            ) : (
              selectedBooking.payments.map((payment) => (
                <div
                  key={payment.paymentReference}
                  style={{
                    padding: 12,
                    marginTop: 9,
                    border: '1px solid var(--border)',
                    borderRadius: 9,
                  }}
                >
                  <strong style={{ fontSize: 13 }}>{payment.paymentReference}</strong>
                  <DetailRow label="Method" value={payment.method.replaceAll('_', ' ')} />
                  <DetailRow label="Payment status" value={payment.status} />
                  <DetailRow
                    label="Amount"
                    value={formatMoney(payment.amountMinor, payment.currency)}
                  />
                  <DetailRow label="Created" value={formatDateTime(payment.createdAt)} />
                  {payment.paidAt && (
                    <DetailRow label="Paid at" value={formatDateTime(payment.paidAt)} />
                  )}
                </div>
              ))
            )}

            <h3 style={{ fontSize: 14, marginTop: 24 }}>Additional information</h3>
            <DetailRow label="Special requests" value={selectedBooking.specialRequests || 'None'} />
            <DetailRow
              label="Cancellation reason"
              value={selectedBooking.cancellationReason || 'Not applicable'}
            />
            <DetailRow label="Created" value={formatDateTime(selectedBooking.createdAt)} />
            <DetailRow label="Last updated" value={formatDateTime(selectedBooking.updatedAt)} />

            <p style={{ marginTop: 22, fontSize: 12, color: 'var(--muted)', lineHeight: 1.6 }}>
              This panel displays the reservation information returned by the hotel API. Reservation
              status changes and payment actions are handled through their dedicated authorized
              workflows.
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Users,
  UserRound,
  X,
} from 'lucide-react';

type Hotel = {
  id: string;
  name: string;
  slug?: string;
};

type Guest = {
  id?: string;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
};

type Booking = {
  id: string;
  bookingReference?: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  totalAmountMinor: number;
  currency: string;
  status: string;
  createdAt?: string;
  user?: Guest | null;
  roomType?: {
    id?: string;
    name?: string;
  } | null;
};

type GuestRecord = {
  key: string;
  guest: Guest;
  bookings: Booking[];
  totalSpentMinor: number;
  latestBookingDate: string;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const PAGE_SIZE = 10;

const statusStyles: Record<string, { color: string; background: string }> = {
  PENDING: { color: '#b7791f', background: '#fef3c7' },
  CONFIRMED: { color: '#2563eb', background: '#dbeafe' },
  CHECKED_IN: { color: '#047857', background: '#d1fae5' },
  COMPLETED: { color: '#475569', background: '#e2e8f0' },
  CANCELLED: { color: '#b91c1c', background: '#fee2e2' },
  REJECTED: { color: '#b91c1c', background: '#fee2e2' },
  NO_SHOW: { color: '#7c3aed', background: '#ede9fe' },
};

function getBookings(payload: unknown): Booking[] {
  if (Array.isArray(payload)) return payload as Booking[];

  if (!payload || typeof payload !== 'object') return [];

  const data = payload as Record<string, unknown>;

  if (Array.isArray(data.items)) return data.items as Booking[];
  if (Array.isArray(data.bookings)) return data.bookings as Booking[];

  if (data.data && typeof data.data === 'object') {
    const nested = data.data as Record<string, unknown>;
    if (Array.isArray(nested.items)) return nested.items as Booking[];
    if (Array.isArray(nested.bookings)) return nested.bookings as Booking[];
  }

  return [];
}

function formatDate(value?: string) {
  if (!value) return '—';

  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatMoney(amountMinor: number, currency = 'ETB') {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format((Number(amountMinor) || 0) / 100);
}

function getInitials(name?: string | null) {
  if (!name?.trim()) return 'GU';

  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

function getStatusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getGuestKey(guest?: Guest | null) {
  if (guest?.id) return `id:${guest.id}`;
  if (guest?.email) return `email:${guest.email.toLowerCase()}`;
  if (guest?.phone) return `phone:${guest.phone}`;
  return `name:${guest?.fullName?.toLowerCase() || 'unknown'}`;
}

export default function GuestsPage() {
  const router = useRouter();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selectedGuest, setSelectedGuest] = useState<GuestRecord | null>(null);

  const loadGuests = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const authResponse = await fetch('/api/auth/me', {
        cache: 'no-store',
      });

      if (authResponse.status === 401) {
        router.replace('/login');
        return;
      }

      if (!authResponse.ok) {
        throw new Error('Unable to load your account information.');
      }

      const authPayload = await authResponse.json();
      const profile = authPayload.user ?? authPayload;
      const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

      const activeMembership = memberships.find(
        (membership: { isActive?: boolean; hotel?: Hotel }) =>
          membership.isActive !== false && membership.hotel?.id,
      );

      if (!activeMembership?.hotel) {
        setHotel(null);
        setBookings([]);
        setError('No active hotel membership was found for this account.');
        return;
      }

      const selectedHotel = activeMembership.hotel as Hotel;
      setHotel(selectedHotel);

      const bookingsResponse = await fetch(
        `/api/hotels/${selectedHotel.id}/bookings?page=1&limit=100`,
        { cache: 'no-store' },
      );

      if (bookingsResponse.status === 401) {
        router.replace('/login');
        return;
      }

      if (bookingsResponse.status === 403) {
        throw new Error('You do not have permission to view guest information for this hotel.');
      }

      if (!bookingsResponse.ok) {
        throw new Error('Unable to load the hotel booking records.');
      }

      const bookingsPayload = await bookingsResponse.json();
      setBookings(getBookings(bookingsPayload));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong while loading guests.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadGuests();
  }, [loadGuests]);

  const guests = useMemo<GuestRecord[]>(() => {
    const grouped = new Map<string, GuestRecord>();

    for (const booking of bookings) {
      const guest = booking.user ?? {};
      const key = getGuestKey(guest);
      const existing = grouped.get(key);

      if (existing) {
        existing.bookings.push(booking);
        existing.totalSpentMinor +=
          booking.status !== 'CANCELLED' && booking.status !== 'REJECTED'
            ? Number(booking.totalAmountMinor) || 0
            : 0;

        const bookingDate = booking.createdAt || booking.checkInDate;
        if (bookingDate > existing.latestBookingDate) {
          existing.latestBookingDate = bookingDate;
        }
      } else {
        grouped.set(key, {
          key,
          guest,
          bookings: [booking],
          totalSpentMinor:
            booking.status !== 'CANCELLED' && booking.status !== 'REJECTED'
              ? Number(booking.totalAmountMinor) || 0
              : 0,
          latestBookingDate: booking.createdAt || booking.checkInDate,
        });
      }
    }

    return Array.from(grouped.values()).sort(
      (a, b) => new Date(b.latestBookingDate).getTime() - new Date(a.latestBookingDate).getTime(),
    );
  }, [bookings]);

  const filteredGuests = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return guests.filter((record) => {
      const matchesSearch =
        !normalizedSearch ||
        record.guest.fullName?.toLowerCase().includes(normalizedSearch) ||
        record.guest.email?.toLowerCase().includes(normalizedSearch) ||
        record.guest.phone?.toLowerCase().includes(normalizedSearch) ||
        record.bookings.some((booking) =>
          booking.bookingReference?.toLowerCase().includes(normalizedSearch),
        );

      const matchesStatus =
        statusFilter === 'ALL' ||
        record.bookings.some((booking) => booking.status === statusFilter);

      return matchesSearch && matchesStatus;
    });
  }, [guests, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredGuests.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const visibleGuests = filteredGuests.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeBookings = bookings.filter((booking) =>
    ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status),
  ).length;

  const checkedInBookings = bookings.filter((booking) => booking.status === 'CHECKED_IN').length;

  const repeatGuests = guests.filter((record) => record.bookings.length > 1).length;

  const openGuest = (record: GuestRecord) => {
    setSelectedGuest(record);
  };

  const closeGuest = () => {
    setSelectedGuest(null);
  };

  const cardStyle: CSSProperties = {
    border: '1px solid var(--border)',
    borderRadius: 14,
    background: 'var(--card, var(--background))',
    padding: 20,
  };

  const mutedText: CSSProperties = {
    color: 'var(--muted)',
    fontSize: 13,
  };

  const inputStyle: CSSProperties = {
    width: '100%',
    minWidth: 0,
    height: 42,
    border: '1px solid var(--border)',
    borderRadius: 9,
    background: 'var(--background)',
    color: 'inherit',
    padding: '0 12px',
    outline: 'none',
  };

  const tableCell: CSSProperties = {
    padding: '15px 16px',
    borderBottom: '1px solid var(--border)',
    textAlign: 'left',
    verticalAlign: 'middle',
    fontSize: 13,
  };

  return (
    <main style={{ padding: '28px 30px', maxWidth: 1500, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 24,
        }}
      >
        <div>
          <div style={mutedText}>Hotel Operations / Guests</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Guest Management</h1>
          <p style={{ ...mutedText, margin: 0 }}>
            {hotel?.name
              ? `Manage guest information and booking history for ${hotel.name}.`
              : 'View your hotel guests and their booking history.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadGuests()}
          disabled={loading}
          style={{
            height: 40,
            padding: '0 14px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            border: '1px solid var(--border)',
            borderRadius: 9,
            background: 'var(--background)',
            color: 'inherit',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontWeight: 600,
          }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: 14,
            marginBottom: 20,
            borderRadius: 10,
            border: '1px solid #fecaca',
            background: '#fef2f2',
            color: '#991b1b',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 14,
          marginBottom: 24,
        }}
      >
        {[
          {
            label: 'Total Guests',
            value: guests.length,
            icon: Users,
            detail: 'Unique guests with bookings',
          },
          {
            label: 'Active Bookings',
            value: activeBookings,
            icon: CalendarDays,
            detail: 'Pending, confirmed and checked in',
          },
          {
            label: 'Currently Checked In',
            value: checkedInBookings,
            icon: UserRound,
            detail: 'Guests currently staying',
          },
          {
            label: 'Returning Guests',
            value: repeatGuests,
            icon: Users,
            detail: 'Guests with multiple bookings',
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <section key={item.label} style={cardStyle}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 16,
                }}
              >
                <span style={mutedText}>{item.label}</span>
                <span
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 9,
                    background: 'var(--accent, rgba(20, 184, 166, .10))',
                    color: 'var(--primary, #0d9488)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon size={17} />
                </span>
              </div>
              <div style={{ fontSize: 27, fontWeight: 750 }}>{loading ? '—' : item.value}</div>
              <div style={{ ...mutedText, marginTop: 5 }}>{item.detail}</div>
            </section>
          );
        })}
      </div>

      <section style={cardStyle}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Guest Directory</h2>
            <p style={{ ...mutedText, margin: '5px 0 0' }}>
              Search guests and open their booking history.
            </p>
          </div>

          <span style={{ ...mutedText, fontWeight: 600 }}>
            {filteredGuests.length} guest{filteredGuests.length === 1 ? '' : 's'}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(220px, 1fr) minmax(170px, 220px)',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: 13,
                color: 'var(--muted)',
              }}
            />
            <input
              aria-label="Search guests"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, phone or booking reference..."
              style={{ ...inputStyle, paddingLeft: 38 }}
            />
          </div>

          <select
            aria-label="Filter by booking status"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            style={inputStyle}
          >
            <option value="ALL">All booking statuses</option>
            <option value="PENDING">Pending</option>
            <option value="CONFIRMED">Confirmed</option>
            <option value="CHECKED_IN">Checked In</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="REJECTED">Rejected</option>
            <option value="NO_SHOW">No Show</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              minWidth: 760,
            }}
          >
            <thead>
              <tr style={{ background: 'var(--muted-bg, rgba(148,163,184,.08))' }}>
                {['Guest', 'Contact', 'Bookings', 'Latest Booking', 'Booking Value', 'Action'].map(
                  (heading) => (
                    <th
                      key={heading}
                      style={{
                        ...tableCell,
                        fontSize: 11,
                        fontWeight: 700,
                        color: 'var(--muted)',
                        textTransform: 'uppercase',
                        letterSpacing: '.04em',
                      }}
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ ...tableCell, textAlign: 'center', padding: 38 }}>
                    Loading guest records...
                  </td>
                </tr>
              ) : visibleGuests.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ ...tableCell, textAlign: 'center', padding: 42 }}>
                    <Users
                      size={28}
                      style={{ display: 'block', margin: '0 auto 10px', color: 'var(--muted)' }}
                    />
                    <div style={{ fontWeight: 650, marginBottom: 5 }}>No guests found</div>
                    <span style={mutedText}>
                      {search || statusFilter !== 'ALL'
                        ? 'Try changing your search or filter.'
                        : 'Guest records will appear here when bookings are made.'}
                    </span>
                  </td>
                </tr>
              ) : (
                visibleGuests.map((record) => {
                  const guest = record.guest;
                  const currency = record.bookings[0]?.currency || 'ETB';

                  return (
                    <tr key={record.key}>
                      <td style={tableCell}>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 11,
                            minWidth: 180,
                          }}
                        >
                          <div
                            style={{
                              width: 38,
                              height: 38,
                              flexShrink: 0,
                              borderRadius: '50%',
                              display: 'grid',
                              placeItems: 'center',
                              background: 'var(--accent, rgba(20,184,166,.12))',
                              color: 'var(--primary, #0d9488)',
                              fontWeight: 750,
                              fontSize: 12,
                            }}
                          >
                            {getInitials(guest.fullName)}
                          </div>
                          <div>
                            <div style={{ fontWeight: 650 }}>{guest.fullName || 'Guest'}</div>
                            <div style={mutedText}>
                              {record.bookings.length > 1 ? 'Returning guest' : 'Guest'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td style={tableCell}>
                        <div style={{ display: 'grid', gap: 6 }}>
                          {guest.email ? (
                            <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                              <Mail size={13} color="var(--muted)" />
                              {guest.email}
                            </span>
                          ) : (
                            <span style={mutedText}>No email</span>
                          )}
                          {guest.phone ? (
                            <span style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                              <Phone size={13} color="var(--muted)" />
                              {guest.phone}
                            </span>
                          ) : (
                            <span style={mutedText}>No phone</span>
                          )}
                        </div>
                      </td>

                      <td style={tableCell}>
                        <span style={{ fontWeight: 650 }}>{record.bookings.length}</span>
                      </td>

                      <td style={tableCell}>{formatDate(record.latestBookingDate)}</td>

                      <td style={tableCell}>
                        <span style={{ fontWeight: 650 }}>
                          {formatMoney(record.totalSpentMinor, currency)}
                        </span>
                      </td>

                      <td style={tableCell}>
                        <button
                          type="button"
                          onClick={() => openGuest(record)}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 8,
                            padding: '7px 11px',
                            background: 'var(--background)',
                            color: 'inherit',
                            cursor: 'pointer',
                            fontSize: 12,
                            fontWeight: 650,
                          }}
                        >
                          View details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            borderTop: '1px solid var(--border)',
            paddingTop: 15,
            marginTop: 4,
          }}
        >
          <span style={mutedText}>
            {filteredGuests.length === 0
              ? 'Showing 0 guests'
              : `Showing ${(safePage - 1) * PAGE_SIZE + 1}–${Math.min(
                  safePage * PAGE_SIZE,
                  filteredGuests.length,
                )} of ${filteredGuests.length}`}
          </span>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              style={{
                ...paginationButton,
                opacity: safePage <= 1 ? 0.45 : 1,
              }}
            >
              <ChevronLeft size={15} />
              Previous
            </button>
            <span style={{ ...mutedText, minWidth: 65, textAlign: 'center' }}>
              Page {safePage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              style={{
                ...paginationButton,
                opacity: safePage >= totalPages ? 0.45 : 1,
              }}
            >
              Next
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </section>

      {selectedGuest && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeGuest();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(15, 23, 42, .52)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Guest details"
            style={{
              width: 'min(560px, 100%)',
              height: '100%',
              overflowY: 'auto',
              background: 'var(--background)',
              color: 'inherit',
              padding: 25,
              boxShadow: '-12px 0 35px rgba(0,0,0,.15)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 24,
              }}
            >
              <div>
                <div style={mutedText}>Guest profile</div>
                <h2 style={{ fontSize: 21, fontWeight: 750, margin: '5px 0 0' }}>Guest Details</h2>
              </div>
              <button
                type="button"
                aria-label="Close guest details"
                onClick={closeGuest}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 9,
                  border: '1px solid var(--border)',
                  background: 'var(--background)',
                  color: 'inherit',
                  cursor: 'pointer',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                <X size={17} />
              </button>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                padding: 17,
                border: '1px solid var(--border)',
                borderRadius: 12,
                marginBottom: 20,
              }}
            >
              <div
                style={{
                  width: 52,
                  height: 52,
                  flexShrink: 0,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  background: 'var(--accent, rgba(20,184,166,.12))',
                  color: 'var(--primary, #0d9488)',
                  fontSize: 16,
                  fontWeight: 750,
                }}
              >
                {getInitials(selectedGuest.guest.fullName)}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 17, fontWeight: 750 }}>
                  {selectedGuest.guest.fullName || 'Guest'}
                </div>
                <div style={{ ...mutedText, marginTop: 4 }}>
                  {selectedGuest.bookings.length} booking
                  {selectedGuest.bookings.length === 1 ? '' : 's'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gap: 13, marginBottom: 25 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Mail size={16} color="var(--muted)" />
                <span style={{ fontSize: 13 }}>
                  {selectedGuest.guest.email || 'No email provided'}
                </span>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Phone size={16} color="var(--muted)" />
                <span style={{ fontSize: 13 }}>
                  {selectedGuest.guest.phone || 'No phone provided'}
                </span>
              </div>
            </div>

            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 12 }}>Booking History</h3>

            <div style={{ display: 'grid', gap: 12 }}>
              {[...selectedGuest.bookings]
                .sort(
                  (a, b) =>
                    new Date(b.createdAt || b.checkInDate).getTime() -
                    new Date(a.createdAt || a.checkInDate).getTime(),
                )
                .map((booking) => {
                  const style = statusStyles[booking.status] || {
                    color: '#475569',
                    background: '#e2e8f0',
                  };

                  return (
                    <article
                      key={booking.id}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: 11,
                        padding: 15,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 10,
                          alignItems: 'flex-start',
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 14 }}>
                            {booking.bookingReference || 'Booking'}
                          </div>
                          <div style={{ ...mutedText, marginTop: 4 }}>
                            {booking.roomType?.name || 'Room type not specified'}
                          </div>
                        </div>
                        <span
                          style={{
                            borderRadius: 20,
                            padding: '5px 9px',
                            fontSize: 11,
                            fontWeight: 700,
                            color: style.color,
                            background: style.background,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {getStatusLabel(booking.status)}
                        </span>
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: 12,
                          marginBottom: 12,
                        }}
                      >
                        <div>
                          <div style={mutedText}>Check-in</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                            {formatDate(booking.checkInDate)}
                          </div>
                        </div>
                        <div>
                          <div style={mutedText}>Check-out</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                            {formatDate(booking.checkOutDate)}
                          </div>
                        </div>
                        <div>
                          <div style={mutedText}>Guests</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                            {booking.adultCount} adults, {booking.childCount} children
                          </div>
                        </div>
                        <div>
                          <div style={mutedText}>Rooms</div>
                          <div style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                            {booking.numberOfRooms}
                          </div>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          borderTop: '1px solid var(--border)',
                          paddingTop: 11,
                          fontSize: 13,
                        }}
                      >
                        <span style={mutedText}>Booking total</span>
                        <strong>{formatMoney(booking.totalAmountMinor, booking.currency)}</strong>
                      </div>
                    </article>
                  );
                })}
            </div>
          </aside>
        </div>
      )}
    </main>
  );
}

const paginationButton: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  border: '1px solid var(--border)',
  borderRadius: 8,
  background: 'var(--background)',
  color: 'inherit',
  padding: '7px 10px',
  fontSize: 12,
  fontWeight: 600,
  cursor: 'pointer',
};

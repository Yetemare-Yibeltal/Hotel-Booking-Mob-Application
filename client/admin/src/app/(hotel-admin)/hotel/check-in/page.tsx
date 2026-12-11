'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Mail,
  Phone,
  RefreshCw,
  Search,
  Users,
  ArrowRight,
  LogIn,
} from 'lucide-react';

type Booking = {
  id: string;
  bookingReference?: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  status: string;
  user?: {
    fullName?: string | null;
    email?: string | null;
    phone?: string | null;
  } | null;
  roomType?: {
    name?: string;
  } | null;
};

type Hotel = {
  id: string;
  name: string;
};

type Filter = 'ALL' | 'EXPECTED' | 'CHECKED_IN';

function localDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function extractBookings(payload: unknown): Booking[] {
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

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function statusStyle(status: string) {
  if (status === 'CHECKED_IN') {
    return { color: '#047857', background: '#d1fae5' };
  }

  return { color: '#1d4ed8', background: '#dbeafe' };
}

const cardStyle: CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 13,
  background: 'var(--card, var(--background))',
  padding: 19,
};

export default function CheckInPage() {
  const router = useRouter();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDate, setSelectedDate] = useState(localDateString);
  const [filter, setFilter] = useState<Filter>('ALL');

  const loadBookings = useCallback(async () => {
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
        throw new Error('Unable to verify your account.');
      }

      const authPayload = await authResponse.json();
      const profile = authPayload.user ?? authPayload;
      const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

      const membership = memberships.find(
        (item: { isActive?: boolean; hotel?: Hotel }) => item.isActive !== false && item.hotel?.id,
      );

      if (!membership?.hotel) {
        setHotel(null);
        setBookings([]);
        throw new Error('No active hotel membership was found.');
      }

      const selectedHotel = membership.hotel as Hotel;
      setHotel(selectedHotel);

      const response = await fetch(`/api/hotels/${selectedHotel.id}/bookings?page=1&limit=100`, {
        cache: 'no-store',
      });

      if (response.status === 401) {
        router.replace('/login');
        return;
      }

      if (response.status === 403) {
        throw new Error('You do not have permission to view hotel bookings.');
      }

      if (!response.ok) {
        throw new Error('Unable to load reservation records.');
      }

      setBookings(extractBookings(await response.json()));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load check-in information.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const arrivals = useMemo(() => {
    return bookings
      .filter((booking) => booking.status === 'CONFIRMED' || booking.status === 'CHECKED_IN')
      .filter((booking) => booking.checkInDate.slice(0, 10) === selectedDate)
      .filter((booking) => {
        if (filter === 'EXPECTED') return booking.status === 'CONFIRMED';
        if (filter === 'CHECKED_IN') return booking.status === 'CHECKED_IN';
        return true;
      })
      .filter((booking) => {
        const query = search.trim().toLowerCase();
        if (!query) return true;

        return (
          booking.user?.fullName?.toLowerCase().includes(query) ||
          booking.user?.email?.toLowerCase().includes(query) ||
          booking.user?.phone?.toLowerCase().includes(query) ||
          booking.bookingReference?.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => a.checkInDate.localeCompare(b.checkInDate));
  }, [bookings, selectedDate, filter, search]);

  const expectedCount = bookings.filter(
    (booking) =>
      booking.status === 'CONFIRMED' && booking.checkInDate.slice(0, 10) === selectedDate,
  ).length;

  const checkedInCount = bookings.filter(
    (booking) =>
      booking.status === 'CHECKED_IN' && booking.checkInDate.slice(0, 10) === selectedDate,
  ).length;

  const totalGuests = arrivals.reduce(
    (total, booking) =>
      total + (Number(booking.adultCount) || 0) + (Number(booking.childCount) || 0),
    0,
  );

  const inputStyle: CSSProperties = {
    width: '100%',
    height: 42,
    padding: '0 12px',
    border: '1px solid var(--border)',
    borderRadius: 9,
    background: 'var(--background)',
    color: 'inherit',
    outline: 'none',
  };

  const tabStyle = (active: boolean): CSSProperties => ({
    border: `1px solid ${active ? 'var(--primary, #0d9488)' : 'var(--border)'}`,
    borderRadius: 8,
    padding: '9px 13px',
    background: active ? 'var(--accent, rgba(20,184,166,.10))' : 'var(--background)',
    color: active ? 'var(--primary, #0d9488)' : 'inherit',
    fontWeight: 650,
    fontSize: 12,
    cursor: 'pointer',
  });

  return (
    <main
      style={{
        maxWidth: 1450,
        margin: '0 auto',
        padding: '28px 30px',
      }}
    >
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
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Hotel Operations / Check-in</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Check-in Management</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
            {hotel?.name || 'Manage arrivals and current hotel check-ins.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBookings()}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            height: 40,
            padding: '0 14px',
            border: '1px solid var(--border)',
            borderRadius: 9,
            background: 'var(--background)',
            color: 'inherit',
            cursor: 'pointer',
            fontWeight: 650,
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
            border: '1px solid #fecaca',
            borderRadius: 10,
            background: '#fef2f2',
            color: '#991b1b',
            padding: 14,
            marginBottom: 20,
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
          marginBottom: 22,
        }}
      >
        {[
          {
            label: 'Expected Arrivals',
            value: expectedCount,
            icon: Clock,
            description: 'Confirmed reservations',
          },
          {
            label: 'Already Checked In',
            value: checkedInCount,
            icon: CheckCircle2,
            description: 'Arrivals processed',
          },
          {
            label: 'Guests in Arrival List',
            value: totalGuests,
            icon: Users,
            description: 'Adults and children',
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
                }}
              >
                <span style={{ color: 'var(--muted)', fontSize: 13 }}>{item.label}</span>
                <Icon size={18} color="var(--primary, #0d9488)" />
              </div>
              <div style={{ fontSize: 27, fontWeight: 750, marginTop: 12 }}>
                {loading ? '—' : item.value}
              </div>
              <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 5 }}>
                {item.description}
              </div>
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
            <h2 style={{ fontSize: 17, fontWeight: 750, margin: 0 }}>Arrival Schedule</h2>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: '5px 0 0' }}>
              Confirmed arrivals and guests already checked in.
            </p>
          </div>

          <div style={{ width: 190 }}>
            <input
              aria-label="Select arrival date"
              type="date"
              value={selectedDate}
              onChange={(event) => setSelectedDate(event.target.value)}
              style={inputStyle}
            />
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 8,
            flexWrap: 'wrap',
            marginBottom: 15,
          }}
        >
          <button type="button" onClick={() => setFilter('ALL')} style={tabStyle(filter === 'ALL')}>
            All arrivals
          </button>
          <button
            type="button"
            onClick={() => setFilter('EXPECTED')}
            style={tabStyle(filter === 'EXPECTED')}
          >
            Expected
          </button>
          <button
            type="button"
            onClick={() => setFilter('CHECKED_IN')}
            style={tabStyle(filter === 'CHECKED_IN')}
          >
            Checked in
          </button>
        </div>

        <div style={{ position: 'relative', marginBottom: 18 }}>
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
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search guest name, contact or booking reference..."
            aria-label="Search arrivals"
            style={{ ...inputStyle, paddingLeft: 38 }}
          />
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 45, color: 'var(--muted)' }}>
            Loading arrival schedule...
          </div>
        ) : arrivals.length === 0 ? (
          <div
            style={{
              textAlign: 'center',
              padding: 45,
              border: '1px dashed var(--border)',
              borderRadius: 10,
            }}
          >
            <CalendarDays size={28} style={{ margin: '0 auto 12px', color: 'var(--muted)' }} />
            <div style={{ fontWeight: 700, marginBottom: 5 }}>No arrivals found</div>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: 0 }}>
              No matching confirmed or checked-in reservations for {formatDate(selectedDate)}.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 12 }}>
            {arrivals.map((booking) => {
              const checkedIn = booking.status === 'CHECKED_IN';
              const badge = statusStyle(booking.status);

              return (
                <article
                  key={booking.id}
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 11,
                    padding: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 18,
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 220, flex: 1 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        marginBottom: 9,
                      }}
                    >
                      <div
                        style={{
                          width: 38,
                          height: 38,
                          borderRadius: '50%',
                          background: 'var(--accent, rgba(20,184,166,.12))',
                          color: 'var(--primary, #0d9488)',
                          display: 'grid',
                          placeItems: 'center',
                          fontWeight: 750,
                        }}
                      >
                        {(booking.user?.fullName || 'G')
                          .trim()
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join('')
                          .toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>
                          {booking.user?.fullName || 'Guest'}
                        </div>
                        <div style={{ color: 'var(--muted)', fontSize: 11 }}>
                          {booking.bookingReference || booking.id}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '8px 16px',
                        color: 'var(--muted)',
                        fontSize: 12,
                      }}
                    >
                      <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <CalendarDays size={13} />
                        {formatDate(booking.checkInDate)}
                      </span>
                      <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                        <Users size={13} />
                        {booking.adultCount} adults, {booking.childCount} children
                      </span>
                      <span>
                        {booking.numberOfRooms} room(s) ·{' '}
                        {booking.roomType?.name || 'Room type not specified'}
                      </span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        gap: '7px 16px',
                        marginTop: 10,
                        color: 'var(--muted)',
                        fontSize: 12,
                      }}
                    >
                      {booking.user?.email && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Mail size={12} />
                          {booking.user.email}
                        </span>
                      )}
                      {booking.user?.phone && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                          <Phone size={12} />
                          {booking.user.phone}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <span
                      style={{
                        padding: '6px 10px',
                        borderRadius: 20,
                        background: badge.background,
                        color: badge.color,
                        fontSize: 11,
                        fontWeight: 750,
                      }}
                    >
                      {checkedIn ? 'Checked In' : 'Expected'}
                    </span>

                    <button
                      type="button"
                      onClick={() => router.push(`/hotel/reservations/${booking.id}`)}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 7,
                        border: '1px solid var(--border)',
                        borderRadius: 8,
                        padding: '8px 11px',
                        background: 'var(--background)',
                        color: 'inherit',
                        fontSize: 12,
                        fontWeight: 650,
                        cursor: 'pointer',
                      }}
                    >
                      View reservation
                      <ArrowRight size={14} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <p
        style={{
          color: 'var(--muted)',
          fontSize: 12,
          lineHeight: 1.6,
          marginTop: 15,
        }}
      >
        This screen currently displays arrival information only. It does not change reservation
        status or assign physical rooms.
      </p>
    </main>
  );
}

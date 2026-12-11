'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  RefreshCw,
  Search,
  BedDouble,
  Users,
  CheckCircle2,
  AlertTriangle,
  Ban,
} from 'lucide-react';

type Hotel = {
  id: string;
  name: string;
};

type RoomType = {
  id: string;
  name: string;
  nameAm?: string | null;
  basePriceMinor?: number;
  currency?: string;
};

type PhysicalRoom = {
  id: string;
  roomTypeId: string;
  roomNumber: string;
  status: string;
  roomType?: RoomType;
};

type Booking = {
  id: string;
  bookingReference?: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  status: string;
  roomType?: {
    id: string;
    name?: string;
  } | null;
  roomTypeId?: string;
};

type AvailabilityRow = {
  roomType: RoomType;
  totalRooms: number;
  unavailableRooms: number;
  sellableRooms: number;
  bookedRooms: number;
  availableRooms: number;
};

type DateRange = {
  checkIn: string;
  checkOut: string;
};

const ACTIVE_BOOKING_STATUSES = new Set(['PENDING', 'CONFIRMED', 'CHECKED_IN']);

const UNSELLABLE_ROOM_STATUSES = new Set(['MAINTENANCE', 'OUT_OF_SERVICE']);

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function initialDateRange(): DateRange {
  const checkIn = new Date();
  checkIn.setDate(checkIn.getDate() + 1);

  const checkOut = new Date(checkIn);
  checkOut.setDate(checkOut.getDate() + 1);

  return {
    checkIn: localDateString(checkIn),
    checkOut: localDateString(checkOut),
  };
}

function extractArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return [];

  const data = payload as Record<string, unknown>;

  for (const key of ['items', 'rooms', 'roomTypes', 'bookings', 'data']) {
    if (Array.isArray(data[key])) return data[key] as T[];
  }

  if (data.data && typeof data.data === 'object') {
    const nested = data.data as Record<string, unknown>;

    for (const key of ['items', 'rooms', 'roomTypes', 'bookings']) {
      if (Array.isArray(nested[key])) return nested[key] as T[];
    }
  }

  return [];
}

function formatMoney(amountMinor?: number, currency?: string) {
  if (typeof amountMinor !== 'number') return '—';

  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency || ''}`;
  }
}

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(`${value.slice(0, 10)}T00:00:00`);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

const panelStyle: CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 13,
  background: 'var(--card, var(--background))',
  padding: 19,
};

export default function AvailabilityPage() {
  const router = useRouter();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<PhysicalRoom[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [dates, setDates] = useState<DateRange>(initialDateRange);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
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
        throw new Error('No active hotel membership was found.');
      }

      const selectedHotel = membership.hotel as Hotel;
      setHotel(selectedHotel);

      const endpoints = [
        `/api/hotels/${selectedHotel.id}/room-types`,
        `/api/hotels/${selectedHotel.id}/rooms`,
        `/api/hotels/${selectedHotel.id}/bookings?page=1&limit=100`,
      ];

      const responses = await Promise.all(
        endpoints.map((endpoint) => fetch(endpoint, { cache: 'no-store' })),
      );

      if (responses.some((response) => response.status === 401)) {
        router.replace('/login');
        return;
      }

      if (responses.some((response) => response.status === 403)) {
        throw new Error('You do not have permission to view hotel inventory.');
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error('Unable to load room types, physical rooms, or bookings.');
      }

      const [roomTypePayload, roomPayload, bookingPayload] = await Promise.all(
        responses.map((response) => response.json()),
      );

      setRoomTypes(extractArray<RoomType>(roomTypePayload));
      setRooms(extractArray<PhysicalRoom>(roomPayload));
      setBookings(extractArray<Booking>(bookingPayload));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load availability information.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const dateError = useMemo(() => {
    if (!dates.checkIn || !dates.checkOut) {
      return 'Select both check-in and check-out dates.';
    }

    if (dates.checkOut <= dates.checkIn) {
      return 'Check-out must be after check-in.';
    }

    return '';
  }, [dates]);

  const availabilityRows = useMemo<AvailabilityRow[]>(() => {
    if (dateError) return [];

    return roomTypes.map((roomType) => {
      const typeRooms = rooms.filter((room) => room.roomTypeId === roomType.id);

      const totalRooms = typeRooms.length;

      const unavailableRooms = typeRooms.filter((room) =>
        UNSELLABLE_ROOM_STATUSES.has((room.status || '').toUpperCase()),
      ).length;

      const sellableRooms = Math.max(totalRooms - unavailableRooms, 0);

      const bookedRooms = bookings
        .filter((booking) => {
          const status = (booking.status || '').toUpperCase();

          if (!ACTIVE_BOOKING_STATUSES.has(status)) return false;

          const bookingCheckIn = booking.checkInDate?.slice(0, 10);
          const bookingCheckOut = booking.checkOutDate?.slice(0, 10);

          const overlaps = bookingCheckIn < dates.checkOut && bookingCheckOut > dates.checkIn;

          const bookingRoomTypeId = booking.roomTypeId || booking.roomType?.id;

          return overlaps && bookingRoomTypeId === roomType.id;
        })
        .reduce((total, booking) => total + Math.max(Number(booking.numberOfRooms) || 0, 0), 0);

      return {
        roomType,
        totalRooms,
        unavailableRooms,
        sellableRooms,
        bookedRooms,
        availableRooms: Math.max(sellableRooms - bookedRooms, 0),
      };
    });
  }, [roomTypes, rooms, bookings, dates, dateError]);

  const visibleRows = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return availabilityRows;

    return availabilityRows.filter((row) =>
      `${row.roomType.name} ${row.roomType.nameAm || ''}`.toLowerCase().includes(query),
    );
  }, [availabilityRows, search]);

  const totals = useMemo(
    () =>
      availabilityRows.reduce(
        (result, row) => ({
          total: result.total + row.totalRooms,
          sellable: result.sellable + row.sellableRooms,
          unavailable: result.unavailable + row.unavailableRooms,
          booked: result.booked + row.bookedRooms,
          available: result.available + row.availableRooms,
        }),
        {
          total: 0,
          sellable: 0,
          unavailable: 0,
          booked: 0,
          available: 0,
        },
      ),
    [availabilityRows],
  );

  const inputStyle: CSSProperties = {
    width: '100%',
    height: 42,
    padding: '0 11px',
    border: '1px solid var(--border)',
    borderRadius: 9,
    background: 'var(--background)',
    color: 'inherit',
    outline: 'none',
  };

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
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Hotel Operations / Availability</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Room Availability</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
            {hotel?.name || 'Check room inventory and reservation demand.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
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
            padding: 14,
            marginBottom: 18,
            border: '1px solid #fecaca',
            borderRadius: 10,
            background: '#fef2f2',
            color: '#991b1b',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <section style={{ ...panelStyle, marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            marginBottom: 15,
          }}
        >
          <CalendarDays size={18} color="var(--primary, #0d9488)" />
          <h2 style={{ fontSize: 16, fontWeight: 750, margin: 0 }}>Search availability</h2>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 14,
          }}
        >
          <label style={{ fontSize: 12, fontWeight: 650 }}>
            Check-in date
            <input
              type="date"
              value={dates.checkIn}
              onChange={(event) =>
                setDates((current) => ({
                  ...current,
                  checkIn: event.target.value,
                }))
              }
              style={{ ...inputStyle, display: 'block', marginTop: 7 }}
            />
          </label>

          <label style={{ fontSize: 12, fontWeight: 650 }}>
            Check-out date
            <input
              type="date"
              min={dates.checkIn}
              value={dates.checkOut}
              onChange={(event) =>
                setDates((current) => ({
                  ...current,
                  checkOut: event.target.value,
                }))
              }
              style={{ ...inputStyle, display: 'block', marginTop: 7 }}
            />
          </label>

          <label style={{ fontSize: 12, fontWeight: 650 }}>
            Search room type
            <div style={{ position: 'relative', marginTop: 7 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: 13,
                  color: 'var(--muted)',
                }}
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Room type name..."
                style={{ ...inputStyle, paddingLeft: 34 }}
              />
            </div>
          </label>
        </div>

        {dateError && (
          <p style={{ color: '#dc2626', fontSize: 12, margin: '12px 0 0' }}>{dateError}</p>
        )}

        {!dateError && (
          <p style={{ color: 'var(--muted)', fontSize: 12, margin: '12px 0 0' }}>
            Availability from {formatDate(dates.checkIn)} to {formatDate(dates.checkOut)}. The
            check-out date is not counted as an occupied night.
          </p>
        )}
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
          gap: 13,
          marginBottom: 20,
        }}
      >
        {[
          {
            label: 'Total Physical Rooms',
            value: totals.total,
            icon: BedDouble,
          },
          {
            label: 'Sellable Inventory',
            value: totals.sellable,
            icon: CheckCircle2,
          },
          {
            label: 'Booked Rooms',
            value: totals.booked,
            icon: Users,
          },
          {
            label: 'Available Rooms',
            value: totals.available,
            icon: CheckCircle2,
          },
          {
            label: 'Maintenance / Out of Service',
            value: totals.unavailable,
            icon: Ban,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <section key={item.label} style={panelStyle}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>{item.label}</span>
                <Icon size={17} color="var(--primary, #0d9488)" />
              </div>
              <div style={{ fontSize: 25, fontWeight: 750, marginTop: 12 }}>
                {loading || dateError ? '—' : item.value}
              </div>
            </section>
          );
        })}
      </div>

      <section style={panelStyle}>
        <div style={{ marginBottom: 17 }}>
          <h2 style={{ fontSize: 17, fontWeight: 750, margin: 0 }}>Availability by Room Type</h2>
          <p style={{ color: 'var(--muted)', fontSize: 12, margin: '5px 0 0' }}>
            Physical inventory compared with overlapping active reservations.
          </p>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--muted)' }}>
            Loading room availability...
          </div>
        ) : dateError ? (
          <div style={{ padding: 25, color: 'var(--muted)', textAlign: 'center' }}>
            Correct the selected date range to view availability.
          </div>
        ) : visibleRows.length === 0 ? (
          <div style={{ padding: 35, textAlign: 'center' }}>
            <AlertTriangle size={26} style={{ margin: '0 auto 10px', color: 'var(--muted)' }} />
            <div style={{ fontWeight: 700 }}>No room types found</div>
            <p style={{ color: 'var(--muted)', fontSize: 12 }}>
              Add room types and physical rooms to this hotel, or adjust your search.
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 700,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[
                    'Room Type',
                    'Total Rooms',
                    'Unavailable',
                    'Sellable',
                    'Booked',
                    'Available',
                    'Base Price',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: 'left',
                        padding: '12px 10px',
                        color: 'var(--muted)',
                        fontSize: 11,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleRows.map((row) => {
                  const availabilityPercent =
                    row.sellableRooms > 0 ? (row.availableRooms / row.sellableRooms) * 100 : 0;

                  return (
                    <tr key={row.roomType.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '15px 10px', fontWeight: 700 }}>
                        {row.roomType.name}
                        {row.roomType.nameAm && (
                          <div
                            style={{
                              color: 'var(--muted)',
                              fontSize: 11,
                              fontWeight: 400,
                              marginTop: 3,
                            }}
                          >
                            {row.roomType.nameAm}
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '15px 10px' }}>{row.totalRooms}</td>
                      <td style={{ padding: '15px 10px' }}>{row.unavailableRooms}</td>
                      <td style={{ padding: '15px 10px' }}>{row.sellableRooms}</td>
                      <td style={{ padding: '15px 10px' }}>{row.bookedRooms}</td>
                      <td style={{ padding: '15px 10px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 6,
                            padding: '5px 9px',
                            borderRadius: 20,
                            background: row.availableRooms > 0 ? '#dcfce7' : '#fee2e2',
                            color: row.availableRooms > 0 ? '#166534' : '#991b1b',
                            fontWeight: 750,
                            fontSize: 12,
                          }}
                        >
                          {row.availableRooms}
                        </span>
                        <div
                          style={{
                            height: 4,
                            width: 85,
                            background: 'var(--border)',
                            borderRadius: 5,
                            marginTop: 7,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${availabilityPercent}%`,
                              background: 'var(--primary, #0d9488)',
                              borderRadius: 5,
                            }}
                          />
                        </div>
                      </td>
                      <td style={{ padding: '15px 10px', whiteSpace: 'nowrap' }}>
                        {formatMoney(row.roomType.basePriceMinor, row.roomType.currency)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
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
        Availability is calculated from the physical room inventory and overlapping PENDING,
        CONFIRMED, and CHECKED_IN bookings. It is an administrative estimate, not a replacement for
        the backend's transactional booking-availability check.
      </p>
    </main>
  );
}

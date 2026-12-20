'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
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
    slug: string;
    name: string;
    nameAm?: string | null;
  };
}

interface ProfileResponse {
  hotels?: HotelMembership[];
}

interface Reservation {
  id: string;
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  status: string;
  currency: string;
  totalAmountMinor: number;
  user?: {
    fullName?: string;
    email?: string;
  };
  roomType?: {
    id: string;
    name: string;
  };
}

interface HotelRoom {
  id: string;
  hotelId: string;
  roomTypeId: string;
  roomNumber: string;
  floor?: number | null;
  status: string;
  roomType?: {
    id: string;
    name: string;
  };
}

interface RoomAssignment {
  id: string;
  roomId: string;
  bookingId: string;
  createdAt: string;
  releasedAt?: string | null;
  releaseReason?: string | null;
  room?: {
    id: string;
    roomNumber: string;
    floor?: number | null;
    status?: string;
    roomType?: {
      name: string;
    };
  };
  assignedBy?: {
    fullName?: string;
    email?: string;
  };
}

interface AssignmentResponse {
  booking?: Reservation;
  assignments?: RoomAssignment[];
  activeAssignmentCount?: number;
}

const TERMINAL_STATUSES = ['CANCELLED', 'COMPLETED', 'REJECTED', 'NO_SHOW'];

const ASSIGNABLE_STATUSES = ['CONFIRMED', 'CHECKED_IN'];

function getItems<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === 'object') {
    const value = data as Record<string, unknown>;

    if (Array.isArray(value.items)) return value.items as T[];
    if (Array.isArray(value.results)) return value.results as T[];
    if (Array.isArray(value.data)) return value.data as T[];
    if (Array.isArray(value.rooms)) return value.rooms as T[];
    if (Array.isArray(value.bookings)) return value.bookings as T[];
  }

  return [];
}

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    window.location.assign('/login');
    throw new Error('Your session has expired. Please sign in again.');
  }

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'message' in data
        ? String(data.message)
        : 'The request could not be completed.';

    throw new Error(message);
  }

  return data as T;
}

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: currency || 'USD',
    maximumFractionDigits: 2,
  }).format((amountMinor || 0) / 100);
}

function statusStyle(status: string): React.CSSProperties {
  const normalized = status.toUpperCase();

  if (normalized === 'CONFIRMED' || normalized === 'CHECKED_IN') {
    return {
      color: '#15803d',
      background: '#dcfce7',
    };
  }

  if (normalized === 'PENDING') {
    return {
      color: '#a16207',
      background: '#fef9c3',
    };
  }

  if (TERMINAL_STATUSES.includes(normalized)) {
    return {
      color: '#64748b',
      background: '#f1f5f9',
    };
  }

  return {
    color: '#475569',
    background: '#f1f5f9',
  };
}

const cardStyle: React.CSSProperties = {
  background: 'var(--card, #ffffff)',
  border: '1px solid var(--border, #e5e7eb)',
  borderRadius: 14,
  padding: 20,
};

const buttonStyle: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  borderRadius: 9,
  padding: '10px 15px',
  border: '1px solid var(--border, #e5e7eb)',
  background: 'var(--background, #ffffff)',
  color: 'var(--foreground, #111827)',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
};

export default function RoomAssignmentPage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [bookings, setBookings] = useState<Reservation[]>([]);
  const [rooms, setRooms] = useState<HotelRoom[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState('');
  const [assignments, setAssignments] = useState<RoomAssignment[]>([]);
  const [selectedRoomIds, setSelectedRoomIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [assignmentLoading, setAssignmentLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [releaseReason, setReleaseReason] = useState('');

  const selectedHotel = hotels.find((item) => item.hotel.id === hotelId);
  const selectedBooking = bookings.find((booking) => booking.id === selectedBookingId);

  const loadHotelProfile = useCallback(async () => {
    setInitializing(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        cache: 'no-store',
      });

      const profile = await readResponse<ProfileResponse>(response);
      const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

      setHotels(memberships);

      setHotelId((current) => {
        if (current && memberships.some((item) => item.hotel.id === current)) {
          return current;
        }

        return memberships[0]?.hotel.id ?? '';
      });

      if (memberships.length === 0) {
        setError('Your account does not have an active hotel membership.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your hotel account.');
    } finally {
      setInitializing(false);
    }
  }, []);

  const loadHotelData = useCallback(async () => {
    if (!hotelId) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const basePath = `/api/hotels/${encodeURIComponent(hotelId)}`;

      const [bookingsResponse, roomsResponse] = await Promise.all([
        fetch(`${basePath}/bookings?page=1&limit=100`, {
          method: 'GET',
          cache: 'no-store',
        }),
        fetch(`${basePath}/rooms?page=1&limit=100`, {
          method: 'GET',
          cache: 'no-store',
        }),
      ]);

      const [bookingsData, roomsData] = await Promise.all([
        readResponse<unknown>(bookingsResponse),
        readResponse<unknown>(roomsResponse),
      ]);

      setBookings(getItems<Reservation>(bookingsData));
      setRooms(getItems<HotelRoom>(roomsData));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reservations and rooms.');
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  const loadAssignments = useCallback(async () => {
    if (!hotelId || !selectedBookingId) {
      setAssignments([]);
      return;
    }

    setAssignmentLoading(true);
    setError('');
    setSelectedRoomIds([]);

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(selectedBookingId)}/room-assignments`,
        {
          method: 'GET',
          cache: 'no-store',
        },
      );

      const data = await readResponse<AssignmentResponse>(response);

      setAssignments(Array.isArray(data.assignments) ? data.assignments : []);
    } catch (err) {
      setAssignments([]);
      setError(err instanceof Error ? err.message : 'Unable to load room assignment history.');
    } finally {
      setAssignmentLoading(false);
    }
  }, [hotelId, selectedBookingId]);

  useEffect(() => {
    void loadHotelProfile();
  }, [loadHotelProfile]);

  useEffect(() => {
    if (hotelId) {
      setSelectedBookingId('');
      setAssignments([]);
      void loadHotelData();
    }
  }, [hotelId, loadHotelData]);

  useEffect(() => {
    if (selectedBookingId) {
      void loadAssignments();
    } else {
      setAssignments([]);
      setSelectedRoomIds([]);
    }
  }, [selectedBookingId, loadAssignments]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      if (!term) return true;

      return (
        booking.bookingReference?.toLowerCase().includes(term) ||
        booking.user?.fullName?.toLowerCase().includes(term) ||
        booking.user?.email?.toLowerCase().includes(term) ||
        booking.roomType?.name?.toLowerCase().includes(term)
      );
    });
  }, [bookings, search]);

  const activeAssignments = assignments.filter((assignment) => !assignment.releasedAt);

  const availableRooms = useMemo(() => {
    if (!selectedBooking?.roomType?.id) return [];

    const assignedRoomIds = new Set(activeAssignments.map((assignment) => assignment.roomId));

    return rooms.filter(
      (room) =>
        room.roomTypeId === selectedBooking.roomType?.id &&
        room.status === 'AVAILABLE' &&
        !assignedRoomIds.has(room.id),
    );
  }, [rooms, selectedBooking, activeAssignments]);

  const canAssign =
    !!selectedBooking &&
    ASSIGNABLE_STATUSES.includes(selectedBooking.status) &&
    selectedRoomIds.length === selectedBooking.numberOfRooms &&
    activeAssignments.length === 0;

  const canRelease =
    !!selectedBooking &&
    TERMINAL_STATUSES.includes(selectedBooking.status) &&
    activeAssignments.length > 0;

  function toggleRoom(roomId: string) {
    setSelectedRoomIds((current) => {
      if (current.includes(roomId)) {
        return current.filter((id) => id !== roomId);
      }

      if (selectedBooking && current.length >= selectedBooking.numberOfRooms) {
        return current;
      }

      return [...current, roomId];
    });
  }

  async function handleAssign() {
    if (!selectedBooking || !canAssign || !hotelId) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(selectedBooking.id)}/room-assignments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            roomIds: selectedRoomIds,
          }),
        },
      );

      await readResponse<unknown>(response);

      setSuccess(
        `Successfully assigned ${selectedRoomIds.length} room(s) to ${selectedBooking.bookingReference}.`,
      );

      setSelectedRoomIds([]);
      await Promise.all([loadAssignments(), loadHotelData()]);
    } catch (err) {
      const assignmentError =
        err instanceof Error ? err.message : 'Unable to assign rooms.';

      setSelectedRoomIds([]);

      await Promise.allSettled([loadAssignments(), loadHotelData()]);

      setError(
        `${assignmentError} Room availability and assignment history have been refreshed. Please review the available rooms and try again if appropriate.`,
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRelease() {
    if (!selectedBooking || !canRelease || !hotelId) return;

    const confirmed = window.confirm(
      `Release all active room assignments for booking ${selectedBooking.bookingReference}?`,
    );

    if (!confirmed) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/bookings/${encodeURIComponent(selectedBooking.id)}/room-assignments/release`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            releaseReason: releaseReason.trim() || undefined,
          }),
        },
      );

      const result = await readResponse<{
        releasedCount?: number;
      }>(response);

      setSuccess(
        `Released ${result.releasedCount ?? activeAssignments.length} room assignment(s).`,
      );

      setReleaseReason('');
      await Promise.all([loadAssignments(), loadHotelData()]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to release rooms.');
    } finally {
      setSaving(false);
    }
  }

  if (initializing) {
    return (
      <div style={{ padding: 32, display: 'flex', alignItems: 'center', gap: 10 }}>
        <LoaderCircle size={20} className="animate-spin" />
        Loading hotel account...
      </div>
    );
  }

  return (
    <main style={{ padding: '28px 24px 48px', maxWidth: 1500, margin: '0 auto' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: 12,
                background: 'var(--muted, #f1f5f9)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <BedDouble size={22} />
            </div>
            <div>
              <h1 style={{ fontSize: 25, fontWeight: 750, margin: 0 }}>Room Assignment</h1>
              <p
                style={{
                  color: 'var(--muted-foreground, #64748b)',
                  fontSize: 13,
                  margin: '5px 0 0',
                }}
              >
                Assign physical rooms to confirmed guest reservations.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadHotelData()}
          disabled={!hotelId || loading}
          style={buttonStyle}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: 13,
            borderRadius: 10,
            background: '#fef2f2',
            color: '#b91c1c',
            marginBottom: 18,
            fontSize: 13,
          }}
        >
          <AlertCircle size={18} />
          <span style={{ flex: 1 }}>{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 13,
            borderRadius: 10,
            background: '#f0fdf4',
            color: '#15803d',
            marginBottom: 18,
            fontSize: 13,
          }}
        >
          <CheckCircle2 size={18} />
          {success}
        </div>
      )}

      <section style={{ ...cardStyle, marginBottom: 20 }}>
        <label
          htmlFor="hotel-select"
          style={{
            display: 'block',
            fontSize: 12,
            fontWeight: 700,
            marginBottom: 8,
          }}
        >
          SELECT HOTEL
        </label>

        <div style={{ position: 'relative', maxWidth: 480 }}>
          <select
            id="hotel-select"
            value={hotelId}
            onChange={(event) => setHotelId(event.target.value)}
            style={{
              width: '100%',
              appearance: 'none',
              padding: '12px 38px 12px 12px',
              borderRadius: 9,
              border: '1px solid var(--border, #e5e7eb)',
              background: 'var(--background, #ffffff)',
              color: 'var(--foreground, #111827)',
              fontSize: 14,
            }}
          >
            {hotels.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>
          <ChevronDown
            size={16}
            style={{
              position: 'absolute',
              right: 12,
              top: 13,
              pointerEvents: 'none',
            }}
          />
        </div>
        {selectedHotel && (
          <p style={{ fontSize: 12, color: 'var(--muted-foreground, #64748b)', margin: '8px 0 0' }}>
            Your role: {selectedHotel.role.replaceAll('_', ' ')}
          </p>
        )}
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))',
          gap: 14,
          marginBottom: 20,
        }}
      >
        {[
          { label: 'Reservations loaded', value: bookings.length, icon: ClipboardList },
          { label: 'Physical rooms', value: rooms.length, icon: BedDouble },
          {
            label: 'Available rooms',
            value: rooms.filter((room) => room.status === 'AVAILABLE').length,
            icon: CheckCircle2,
          },
          { label: 'Active assignments', value: activeAssignments.length, icon: UserRound },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div key={item.label} style={cardStyle}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <span style={{ color: 'var(--muted-foreground, #64748b)', fontSize: 12 }}>
                  {item.label}
                </span>
                <Icon size={18} color="var(--muted-foreground, #64748b)" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 750, marginTop: 10 }}>{item.value}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))',
          gap: 20,
          alignItems: 'start',
        }}
      >
        <section style={cardStyle}>
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Select a reservation</h2>
            <p
              style={{ color: 'var(--muted-foreground, #64748b)', fontSize: 12, margin: '6px 0 0' }}
            >
              Choose a confirmed or checked-in booking.
            </p>
          </div>

          <div style={{ position: 'relative', marginBottom: 14 }}>
            <Search
              size={16}
              style={{
                position: 'absolute',
                left: 12,
                top: 12,
                color: 'var(--muted-foreground, #64748b)',
              }}
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search reference, guest or room type..."
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '11px 12px 11px 36px',
                border: '1px solid var(--border, #e5e7eb)',
                borderRadius: 9,
                background: 'var(--background, #ffffff)',
                color: 'var(--foreground, #111827)',
                fontSize: 13,
              }}
            />
          </div>

          {loading ? (
            <div
              style={{
                padding: 28,
                textAlign: 'center',
                color: 'var(--muted-foreground, #64748b)',
              }}
            >
              <LoaderCircle size={20} className="animate-spin" style={{ margin: '0 auto 8px' }} />
              Loading reservations...
            </div>
          ) : filteredBookings.length === 0 ? (
            <div
              style={{
                padding: 25,
                textAlign: 'center',
                color: 'var(--muted-foreground, #64748b)',
                fontSize: 13,
              }}
            >
              No reservations found.
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 9, maxHeight: 560, overflowY: 'auto' }}>
              {filteredBookings.map((booking) => {
                const active = booking.id === selectedBookingId;

                return (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => {
                      setSelectedBookingId(booking.id);
                      setError('');
                      setSuccess('');
                    }}
                    style={{
                      textAlign: 'left',
                      padding: 13,
                      borderRadius: 10,
                      border: active
                        ? '2px solid var(--primary, #2563eb)'
                        : '1px solid var(--border, #e5e7eb)',
                      background: active ? 'var(--muted, #f8fafc)' : 'var(--background, #ffffff)',
                      color: 'var(--foreground, #111827)',
                      cursor: 'pointer',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <strong style={{ fontSize: 13 }}>{booking.bookingReference}</strong>
                      <span
                        style={{
                          ...statusStyle(booking.status),
                          borderRadius: 20,
                          padding: '4px 8px',
                          fontSize: 10,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {booking.status.replaceAll('_', ' ')}
                      </span>
                    </div>

                    <div style={{ fontSize: 13, fontWeight: 600, marginTop: 9 }}>
                      {booking.user?.fullName || 'Guest'}
                    </div>

                    <div
                      style={{
                        fontSize: 12,
                        color: 'var(--muted-foreground, #64748b)',
                        marginTop: 5,
                      }}
                    >
                      {booking.roomType?.name || 'Room type unavailable'}
                    </div>

                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--muted-foreground, #64748b)',
                        marginTop: 8,
                      }}
                    >
                      {formatDate(booking.checkInDate)} – {formatDate(booking.checkOutDate)}
                      {' · '}
                      {booking.numberOfRooms} room(s)
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <div style={{ display: 'grid', gap: 20 }}>
          <section style={cardStyle}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 15px' }}>
              Reservation details
            </h2>

            {!selectedBooking ? (
              <div
                style={{
                  padding: 20,
                  textAlign: 'center',
                  color: 'var(--muted-foreground, #64748b)',
                  fontSize: 13,
                }}
              >
                Select a reservation to manage its room assignments.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 15 }}>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Booking reference
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {selectedBooking.bookingReference}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Guest
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {selectedBooking.user?.fullName || 'Guest'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Room type
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {selectedBooking.roomType?.name || '—'}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Total amount
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {formatMoney(selectedBooking.totalAmountMinor, selectedBooking.currency)}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Check-in
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {formatDate(selectedBooking.checkInDate)}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Check-out
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {formatDate(selectedBooking.checkOutDate)}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Required rooms
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {selectedBooking.numberOfRooms}
                    </strong>
                  </div>
                  <div>
                    <div style={{ fontSize: 11, color: 'var(--muted-foreground, #64748b)' }}>
                      Guests
                    </div>
                    <strong style={{ display: 'block', marginTop: 5, fontSize: 13 }}>
                      {selectedBooking.adultCount} adults · {selectedBooking.childCount} children
                    </strong>
                  </div>
                </div>

                {!ASSIGNABLE_STATUSES.includes(selectedBooking.status) &&
                  !TERMINAL_STATUSES.includes(selectedBooking.status) && (
                    <div
                      style={{
                        marginTop: 16,
                        padding: 12,
                        borderRadius: 9,
                        background: '#fffbeb',
                        color: '#92400e',
                        fontSize: 12,
                      }}
                    >
                      Room assignment is available after the reservation is confirmed.
                    </div>
                  )}
              </>
            )}
          </section>

          <section style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: 12,
                marginBottom: 15,
              }}
            >
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>
                  Physical room selection
                </h2>
                <p
                  style={{
                    fontSize: 12,
                    color: 'var(--muted-foreground, #64748b)',
                    margin: '6px 0 0',
                  }}
                >
                  Only available rooms of the reservation&apos;s room type are shown.
                </p>
              </div>
              {selectedBooking && (
                <span style={{ fontSize: 12, fontWeight: 700, whiteSpace: 'nowrap' }}>
                  {selectedRoomIds.length}/{selectedBooking.numberOfRooms} selected
                </span>
              )}
            </div>

            {!selectedBooking ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                Select a reservation first.
              </p>
            ) : activeAssignments.length > 0 ? (
              <div
                style={{
                  padding: 13,
                  borderRadius: 9,
                  background: '#f0fdf4',
                  color: '#166534',
                  fontSize: 13,
                }}
              >
                This booking already has {activeAssignments.length} active room assignment(s).
              </div>
            ) : !ASSIGNABLE_STATUSES.includes(selectedBooking.status) ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                This reservation is not currently eligible for room assignment.
              </p>
            ) : availableRooms.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                No available physical rooms match this reservation&apos;s room type.
              </p>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(125px, 1fr))',
                  gap: 9,
                }}
              >
                {availableRooms.map((room) => {
                  const checked = selectedRoomIds.includes(room.id);

                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => toggleRoom(room.id)}
                      style={{
                        padding: 13,
                        borderRadius: 10,
                        border: checked
                          ? '2px solid var(--primary, #2563eb)'
                          : '1px solid var(--border, #e5e7eb)',
                        background: checked
                          ? 'var(--muted, #eff6ff)'
                          : 'var(--background, #ffffff)',
                        color: 'var(--foreground, #111827)',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                        }}
                      >
                        <BedDouble size={17} />
                        <span
                          style={{
                            width: 17,
                            height: 17,
                            display: 'grid',
                            placeItems: 'center',
                            borderRadius: 5,
                            border: checked ? 'none' : '1px solid var(--border, #cbd5e1)',
                            background: checked ? 'var(--primary, #2563eb)' : 'transparent',
                            color: '#ffffff',
                          }}
                        >
                          {checked ? '✓' : ''}
                        </span>
                      </div>
                      <strong style={{ display: 'block', fontSize: 14, marginTop: 11 }}>
                        Room {room.roomNumber}
                      </strong>
                      <span
                        style={{
                          display: 'block',
                          fontSize: 11,
                          color: 'var(--muted-foreground, #64748b)',
                          marginTop: 4,
                        }}
                      >
                        Floor {room.floor ?? '—'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {selectedBooking &&
              ASSIGNABLE_STATUSES.includes(selectedBooking.status) &&
              activeAssignments.length === 0 && (
                <div style={{ marginTop: 17 }}>
                  <button
                    type="button"
                    onClick={() => void handleAssign()}
                    disabled={!canAssign || saving}
                    style={{
                      ...buttonStyle,
                      width: '100%',
                      background: canAssign ? 'var(--primary, #2563eb)' : 'var(--muted, #e2e8f0)',
                      color: canAssign ? '#ffffff' : 'var(--muted-foreground, #64748b)',
                      border: 'none',
                      opacity: saving ? 0.7 : 1,
                      cursor: canAssign && !saving ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {saving ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}
                    Assign selected rooms
                  </button>
                  {selectedRoomIds.length !== selectedBooking.numberOfRooms && (
                    <p
                      style={{
                        fontSize: 11,
                        color: 'var(--muted-foreground, #64748b)',
                        margin: '8px 0 0',
                      }}
                    >
                      Select exactly {selectedBooking.numberOfRooms} physical room(s) to continue.
                    </p>
                  )}
                </div>
              )}
          </section>

          <section style={cardStyle}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 15,
              }}
            >
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0 }}>Assignment history</h2>
                <p
                  style={{
                    fontSize: 12,
                    color: 'var(--muted-foreground, #64748b)',
                    margin: '6px 0 0',
                  }}
                >
                  Current and previously released physical rooms.
                </p>
              </div>
              {assignmentLoading && <LoaderCircle size={17} className="animate-spin" />}
            </div>

            {!selectedBooking ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                Select a reservation to view its assignment history.
              </p>
            ) : assignmentLoading ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                Loading assignment history...
              </p>
            ) : assignments.length === 0 ? (
              <p style={{ fontSize: 13, color: 'var(--muted-foreground, #64748b)' }}>
                No physical rooms have been assigned to this reservation yet.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    style={{
                      padding: 13,
                      border: '1px solid var(--border, #e5e7eb)',
                      borderRadius: 9,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <strong style={{ fontSize: 13 }}>
                        Room {assignment.room?.roomNumber || 'Unknown'}
                      </strong>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          color: assignment.releasedAt ? '#64748b' : '#15803d',
                        }}
                      >
                        {assignment.releasedAt ? 'RELEASED' : 'ACTIVE'}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--muted-foreground, #64748b)',
                        marginTop: 6,
                      }}
                    >
                      Floor {assignment.room?.floor ?? '—'}
                      {' · '}
                      Assigned {formatDate(assignment.createdAt)}
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--muted-foreground, #64748b)',
                        marginTop: 5,
                      }}
                    >
                      Assigned by:{' '}
                      {assignment.assignedBy?.fullName ||
                        assignment.assignedBy?.email ||
                        'Staff member'}
                    </div>
                    {assignment.releasedAt && (
                      <div
                        style={{
                          fontSize: 11,
                          color: 'var(--muted-foreground, #64748b)',
                          marginTop: 5,
                        }}
                      >
                        Released {formatDate(assignment.releasedAt)}
                        {assignment.releaseReason ? ` · ${assignment.releaseReason}` : ''}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {canRelease && (
              <div
                style={{
                  marginTop: 17,
                  paddingTop: 16,
                  borderTop: '1px solid var(--border, #e5e7eb)',
                }}
              >
                <label
                  htmlFor="release-reason"
                  style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 7 }}
                >
                  Release reason (optional)
                </label>
                <textarea
                  id="release-reason"
                  value={releaseReason}
                  onChange={(event) => setReleaseReason(event.target.value)}
                  maxLength={500}
                  rows={2}
                  placeholder="Explain why these rooms are being released..."
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    padding: 10,
                    border: '1px solid var(--border, #e5e7eb)',
                    borderRadius: 9,
                    resize: 'vertical',
                    background: 'var(--background, #ffffff)',
                    color: 'var(--foreground, #111827)',
                    fontSize: 12,
                  }}
                />
                <button
                  type="button"
                  onClick={() => void handleRelease()}
                  disabled={saving}
                  style={{
                    ...buttonStyle,
                    width: '100%',
                    marginTop: 10,
                    color: '#b91c1c',
                    borderColor: '#fecaca',
                    background: '#fef2f2',
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? <LoaderCircle size={16} className="animate-spin" /> : <X size={16} />}
                  Release assigned rooms
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

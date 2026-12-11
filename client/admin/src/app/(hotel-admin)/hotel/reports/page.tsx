'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  CalendarDays,
  BedDouble,
  Users,
  ClipboardList,
  TrendingUp,
  CheckCircle2,
  Clock,
  XCircle,
  Download,
} from 'lucide-react';

type Hotel = { id: string; name: string };

type Booking = {
  id: string;
  bookingReference?: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  totalAmountMinor?: number;
  currency?: string;
  status: string;
  createdAt?: string;
  user?: { fullName?: string | null } | null;
  roomType?: { id: string; name?: string } | null;
};

type Room = {
  id: string;
  roomTypeId: string;
  roomNumber: string;
  status: string;
};

type RoomType = {
  id: string;
  name: string;
};

type Period = '7' | '30' | '90' | 'all';

function getDate(value?: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function localDate(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function extractArray<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (!payload || typeof payload !== 'object') return [];

  const data = payload as Record<string, unknown>;

  for (const key of ['items', 'bookings', 'rooms', 'roomTypes', 'data']) {
    if (Array.isArray(data[key])) return data[key] as T[];
  }

  if (data.data && typeof data.data === 'object') {
    const nested = data.data as Record<string, unknown>;
    for (const key of ['items', 'bookings', 'rooms', 'roomTypes']) {
      if (Array.isArray(nested[key])) return nested[key] as T[];
    }
  }

  return [];
}

function money(value: number, currency = 'ETB') {
  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value / 100);
  } catch {
    return `${(value / 100).toFixed(2)} ${currency}`;
  }
}

const panel: CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 13,
  background: 'var(--card, var(--background))',
  padding: 19,
};

export default function HotelReportsPage() {
  const router = useRouter();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [period, setPeriod] = useState<Period>('30');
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
        throw new Error('No active hotel membership was found.');
      }

      const selectedHotel = membership.hotel as Hotel;
      setHotel(selectedHotel);

      const paths = [
        `/api/hotels/${selectedHotel.id}/bookings?page=1&limit=100`,
        `/api/hotels/${selectedHotel.id}/rooms`,
        `/api/hotels/${selectedHotel.id}/room-types`,
      ];

      const responses = await Promise.all(paths.map((path) => fetch(path, { cache: 'no-store' })));

      if (responses.some((response) => response.status === 401)) {
        router.replace('/login');
        return;
      }
      if (responses.some((response) => response.status === 403)) {
        throw new Error('You do not have permission to view hotel reports.');
      }
      if (responses.some((response) => !response.ok)) {
        throw new Error('Unable to load hotel reporting data.');
      }

      const [bookingData, roomData, roomTypeData] = await Promise.all(
        responses.map((response) => response.json()),
      );

      setBookings(extractArray<Booking>(bookingData));
      setRooms(extractArray<Room>(roomData));
      setRoomTypes(extractArray<RoomType>(roomTypeData));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel reports.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const report = useMemo(() => {
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);

    if (period !== 'all') {
      start.setDate(start.getDate() - Number(period) + 1);
    } else {
      start.setFullYear(2000, 0, 1);
    }

    const inPeriod = bookings.filter((booking) => {
      const created = getDate(booking.createdAt);
      return created ? created >= start && created <= now : false;
    });

    const count = (status: string) =>
      inPeriod.filter((booking) => booking.status.toUpperCase() === status).length;

    const confirmed = count('CONFIRMED');
    const checkedIn = count('CHECKED_IN');
    const completed = count('COMPLETED');
    const cancelled = count('CANCELLED');
    const rejected = count('REJECTED');
    const pending = count('PENDING');
    const active = inPeriod.filter((booking) =>
      ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(booking.status.toUpperCase()),
    );

    const revenueBookings = inPeriod.filter((booking) =>
      ['CONFIRMED', 'CHECKED_IN', 'COMPLETED'].includes(booking.status.toUpperCase()),
    );

    const revenueMinor = revenueBookings.reduce(
      (sum, booking) => sum + (Number(booking.totalAmountMinor) || 0),
      0,
    );

    const guests = inPeriod.reduce(
      (sum, booking) => sum + (Number(booking.adultCount) || 0) + (Number(booking.childCount) || 0),
      0,
    );

    const roomsBooked = active.reduce(
      (sum, booking) => sum + (Number(booking.numberOfRooms) || 0),
      0,
    );

    const statusCounts = [
      { label: 'Pending', value: pending, color: '#d97706' },
      { label: 'Confirmed', value: confirmed, color: '#2563eb' },
      { label: 'Checked in', value: checkedIn, color: '#0d9488' },
      { label: 'Completed', value: completed, color: '#16a34a' },
      { label: 'Cancelled', value: cancelled, color: '#dc2626' },
      { label: 'Rejected', value: rejected, color: '#9333ea' },
    ];

    const typeCounts = roomTypes.map((type) => {
      const physicalRooms = rooms.filter((room) => room.roomTypeId === type.id);

      return {
        name: type.name,
        total: physicalRooms.length,
        available: physicalRooms.filter((room) => room.status === 'AVAILABLE').length,
        occupied: physicalRooms.filter((room) => room.status === 'OCCUPIED').length,
        maintenance: physicalRooms.filter((room) =>
          ['MAINTENANCE', 'OUT_OF_SERVICE'].includes(room.status),
        ).length,
      };
    });

    return {
      start,
      inPeriod,
      confirmed,
      checkedIn,
      completed,
      cancelled,
      rejected,
      pending,
      revenueMinor,
      guests,
      roomsBooked,
      statusCounts,
      typeCounts,
      totalRooms: rooms.length,
      activeRooms: rooms.filter((room) => ['OCCUPIED', 'RESERVED'].includes(room.status)).length,
      availableRooms: rooms.filter((room) => room.status === 'AVAILABLE').length,
    };
  }, [bookings, rooms, roomTypes, period]);

  const currency = bookings.find((booking) => booking.currency)?.currency || 'ETB';

  const periodLabel = period === 'all' ? 'All available booking records' : `Last ${period} days`;

  function exportCsv() {
    const headers = [
      'Booking Reference',
      'Guest',
      'Check In',
      'Check Out',
      'Room Type',
      'Rooms',
      'Guests',
      'Status',
      'Total Amount Minor',
      'Currency',
      'Created At',
    ];

    const rows = report.inPeriod.map((booking) => [
      booking.bookingReference || booking.id,
      booking.user?.fullName || '',
      booking.checkInDate,
      booking.checkOutDate,
      booking.roomType?.name || '',
      booking.numberOfRooms,
      (booking.adultCount || 0) + (booking.childCount || 0),
      booking.status,
      booking.totalAmountMinor ?? '',
      booking.currency || currency,
      booking.createdAt || '',
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(','))
      .join('\r\n');

    const blob = new Blob([csv], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hotel-report-${localDate(new Date())}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const statCards = [
    {
      label: 'Bookings Created',
      value: report.inPeriod.length,
      icon: ClipboardList,
    },
    {
      label: 'Guests',
      value: report.guests,
      icon: Users,
    },
    {
      label: 'Rooms in Active Bookings',
      value: report.roomsBooked,
      icon: BedDouble,
    },
    {
      label: 'Recorded Booking Value',
      value: money(report.revenueMinor, currency),
      icon: TrendingUp,
    },
  ];

  return (
    <main style={{ maxWidth: 1450, margin: '0 auto', padding: '28px 30px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: 15,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Hotel Operations / Reports</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Reports & Analytics</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
            {hotel?.name || 'Review hotel booking and inventory performance.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 13px',
              border: '1px solid var(--border)',
              borderRadius: 8,
              background: 'var(--background)',
              color: 'inherit',
              cursor: 'pointer',
              fontWeight: 650,
            }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          <button
            type="button"
            onClick={exportCsv}
            disabled={loading || report.inPeriod.length === 0}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              padding: '9px 13px',
              border: 0,
              borderRadius: 8,
              background: 'var(--primary, #0d9488)',
              color: 'white',
              cursor: 'pointer',
              fontWeight: 650,
              opacity: loading || report.inPeriod.length === 0 ? 0.5 : 1,
            }}
          >
            <Download size={15} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: 14,
            border: '1px solid #fecaca',
            borderRadius: 10,
            background: '#fef2f2',
            color: '#991b1b',
            fontSize: 13,
            marginBottom: 18,
          }}
        >
          {error}
        </div>
      )}

      <section style={{ ...panel, marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 750, margin: 0 }}>Reporting Period</h2>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: '5px 0 0' }}>{periodLabel}</p>
          </div>

          <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
            {(
              [
                ['7', '7 days'],
                ['30', '30 days'],
                ['90', '90 days'],
                ['all', 'All records'],
              ] as [Period, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setPeriod(value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: `1px solid ${period === value ? 'var(--primary, #0d9488)' : 'var(--border)'}`,
                  background:
                    period === value ? 'var(--accent, rgba(20,184,166,.10))' : 'var(--background)',
                  color: period === value ? 'var(--primary, #0d9488)' : 'inherit',
                  fontSize: 12,
                  fontWeight: 650,
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 13,
          marginBottom: 20,
        }}
      >
        {statCards.map((card) => {
          const Icon = card.icon;

          return (
            <section key={card.label} style={panel}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>{card.label}</span>
                <Icon size={18} color="var(--primary, #0d9488)" />
              </div>
              <div style={{ fontSize: 24, fontWeight: 750, marginTop: 12 }}>
                {loading ? '—' : card.value}
              </div>
            </section>
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          marginBottom: 18,
        }}
      >
        <section style={panel}>
          <h2 style={{ fontSize: 16, fontWeight: 750, margin: '0 0 17px' }}>
            Booking Status Breakdown
          </h2>

          {report.statusCounts.map((item) => {
            const total = report.inPeriod.length;
            const percent = total ? (item.value / total) * 100 : 0;

            return (
              <div key={item.label} style={{ marginBottom: 15 }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 12,
                    marginBottom: 6,
                  }}
                >
                  <span>{item.label}</span>
                  <strong>{loading ? '—' : item.value}</strong>
                </div>
                <div
                  style={{
                    height: 8,
                    borderRadius: 8,
                    background: 'var(--border)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      width: `${percent}%`,
                      background: item.color,
                      borderRadius: 8,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        <section style={panel}>
          <h2 style={{ fontSize: 16, fontWeight: 750, margin: '0 0 17px' }}>
            Physical Room Inventory
          </h2>

          {[
            {
              label: 'Total physical rooms',
              value: report.totalRooms,
              icon: BedDouble,
            },
            {
              label: 'Available now',
              value: report.availableRooms,
              icon: CheckCircle2,
            },
            {
              label: 'Occupied or reserved now',
              value: report.activeRooms,
              icon: Users,
            },
          ].map((item) => {
            const Icon = item.icon;

            return (
              <div
                key={item.label}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '13px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <Icon size={16} color="var(--primary, #0d9488)" />
                  <span style={{ fontSize: 13 }}>{item.label}</span>
                </div>
                <strong style={{ fontSize: 17 }}>{loading ? '—' : item.value}</strong>
              </div>
            );
          })}
        </section>
      </div>

      <section style={panel}>
        <h2 style={{ fontSize: 16, fontWeight: 750, margin: '0 0 6px' }}>Inventory by Room Type</h2>
        <p style={{ color: 'var(--muted)', fontSize: 12, margin: '0 0 16px' }}>
          Current physical room statuses, not date-range availability.
        </p>

        {report.typeCounts.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 13 }}>No room types are available.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 540,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {['Room Type', 'Total', 'Available', 'Occupied', 'Maintenance'].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: 'left',
                        padding: '11px 9px',
                        color: 'var(--muted)',
                        fontSize: 11,
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.typeCounts.map((item) => (
                  <tr key={item.name} style={{ borderBottom: '1px solid var(--border)' }}>
                    <td style={{ padding: '13px 9px', fontWeight: 700 }}>{item.name}</td>
                    <td style={{ padding: '13px 9px' }}>{item.total}</td>
                    <td style={{ padding: '13px 9px' }}>{item.available}</td>
                    <td style={{ padding: '13px 9px' }}>{item.occupied}</td>
                    <td style={{ padding: '13px 9px' }}>{item.maintenance}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section style={{ ...panel, marginTop: 18 }}>
        <h2 style={{ fontSize: 16, fontWeight: 750, margin: '0 0 13px' }}>Reporting Notes</h2>
        <ul
          style={{
            color: 'var(--muted)',
            fontSize: 12,
            lineHeight: 1.8,
            paddingLeft: 19,
            margin: 0,
          }}
        >
          <li>Booking counts are based on booking creation dates within the selected period.</li>
          <li>
            Recorded booking value includes CONFIRMED, CHECKED_IN, and COMPLETED bookings. It is not
            a verified cash-received or payment-settlement figure.
          </li>
          <li>
            The report uses up to 100 bookings returned by the existing bookings endpoint. Larger
            reporting periods may therefore be incomplete.
          </li>
          <li>
            Inventory status reflects the current room status and is not a historical inventory
            snapshot.
          </li>
        </ul>
      </section>
    </main>
  );
}

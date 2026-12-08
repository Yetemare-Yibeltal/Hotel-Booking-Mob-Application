'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BedDouble,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  CreditCard,
  DoorOpen,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';

interface HotelMembership {
  role: string;
  hotel: {
    id: string;
    slug: string;
    name: string;
    nameAm: string | null;
  };
}

interface Profile {
  id: string;
  fullName: string;
  hotels: HotelMembership[];
}

interface DashboardSummary {
  hotel: {
    id: string;
    name: string;
    slug: string;
    status: string;
    city: string | null;
    country: string;
    currency: string;
    checkInTime: string;
    checkOutTime: string;
  };
  staffRole: string;
  rooms: {
    total: number;
    available: number;
    occupied: number;
    reserved: number;
    cleaning: number;
    maintenance: number;
    outOfService: number;
  };
  roomTypes: {
    total: number;
    active: number;
    inactive: number;
  };
  bookings: {
    total: number;
    pending: number;
    confirmed: number;
    checkedIn: number;
    completed: number;
    cancelled: number;
    rejected: number;
    noShow: number;
  };
  revenue: {
    currency: string;
    confirmedBookingValueMinor: number;
    paidAmountMinor: number;
  };
  generatedAt: string;
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatNumber(value: number) {
  return new Intl.NumberFormat('en-US').format(value);
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  description: string;
  icon: typeof Building2;
  tone: string;
}) {
  return (
    <article className="dashboard-card" style={{ minHeight: 150 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <span style={{ color: 'var(--muted)', fontSize: 13, fontWeight: 600 }}>{label}</span>
        <span
          style={{
            display: 'grid',
            placeItems: 'center',
            width: 40,
            height: 40,
            borderRadius: 12,
            background: `${tone}18`,
            color: tone,
          }}
        >
          <Icon size={20} />
        </span>
      </div>

      <div
        style={{
          marginTop: 17,
          fontSize: 27,
          fontWeight: 750,
          letterSpacing: '-0.8px',
          color: 'var(--ink)',
        }}
      >
        {value}
      </div>

      <p style={{ marginTop: 7, color: 'var(--muted)', fontSize: 12 }}>{description}</p>
    </article>
  );
}

export default function HotelOverviewPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (hotelId: string) => {
    if (!hotelId) return;

    setError('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}/dashboard-summary`, {
        cache: 'no-store',
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.message === 'string'
            ? data.message
            : 'Unable to load hotel dashboard information.',
        );
      }

      setSummary(data);
    } catch (err) {
      setSummary(null);
      setError(err instanceof Error ? err.message : 'Unable to load the hotel dashboard.');
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function initialize() {
      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            typeof data.message === 'string' ? data.message : 'Unable to load your account.',
          );
        }

        if (!active) return;

        const memberships: HotelMembership[] = Array.isArray(data.hotels) ? data.hotels : [];

        setProfile({
          id: data.id,
          fullName: data.fullName,
          hotels: memberships,
        });

        if (memberships.length === 0) {
          throw new Error('Your account has no active hotel membership.');
        }

        const queryHotelId = new URLSearchParams(window.location.search).get('hotelId');

        const requestedMembership = memberships.find((item) => item.hotel.id === queryHotelId);

        const hotelId = requestedMembership?.hotel.id ?? memberships[0].hotel.id;

        setSelectedHotelId(hotelId);

        await loadDashboard(hotelId);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Unable to initialize the hotel dashboard.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, [loadDashboard]);

  async function handleRefresh() {
    if (!selectedHotelId || refreshing) return;

    setRefreshing(true);

    try {
      await loadDashboard(selectedHotelId);
    } finally {
      setRefreshing(false);
    }
  }

  function handleHotelChange(hotelId: string) {
    setSelectedHotelId(hotelId);
    setSummary(null);
    setLoading(true);

    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?hotelId=${encodeURIComponent(hotelId)}`,
    );

    void loadDashboard(hotelId).finally(() => setLoading(false));
  }

  const selectedMembership = profile?.hotels.find((item) => item.hotel.id === selectedHotelId);

  if (loading && !summary) {
    return <div className="loading-screen">Loading hotel dashboard...</div>;
  }

  if (error && !summary) {
    return (
      <section className="dashboard-content">
        <div className="page-heading">
          <div>
            <span className="form-kicker">HOTEL OVERVIEW</span>
            <h1>Dashboard unavailable</h1>
            <p>We could not retrieve your hotel's latest information.</p>
          </div>
        </div>

        <div className="dashboard-card" style={{ border: '1px solid #f0caca', marginTop: 20 }}>
          <p style={{ color: '#b42318' }}>{error}</p>
          <button
            className="secondary-button"
            style={{ marginTop: 16 }}
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={16} /> Try again
          </button>
        </div>
      </section>
    );
  }

  if (!summary) return null;

  const roomOccupancy =
    summary.rooms.total > 0 ? Math.round((summary.rooms.occupied / summary.rooms.total) * 100) : 0;

  return (
    <section>
      <div className="page-heading">
        <div>
          <span className="form-kicker">HOTEL OVERVIEW</span>
          <h1>Hotel dashboard</h1>
          <p>Monitor your rooms, reservations, and financial performance.</p>
        </div>

        <button
          className="secondary-button"
          onClick={handleRefresh}
          disabled={refreshing}
          type="button"
        >
          <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      <div className="hotel-selector-card" style={{ marginTop: 22 }}>
        <div className="hotel-selector-icon">
          <Building2 size={22} />
        </div>

        <div className="hotel-selector-copy">
          <span>ACTIVE HOTEL</span>
          <strong>{summary.hotel.name}</strong>
          <small style={{ color: 'var(--muted)' }}>
            {summary.hotel.city || 'Location not specified'}
            {' · '}
            {summary.hotel.country}
          </small>
        </div>

        {profile && profile.hotels.length > 1 && (
          <div className="hotel-select-wrap">
            <select
              aria-label="Select hotel"
              value={selectedHotelId}
              onChange={(event) => handleHotelChange(event.target.value)}
            >
              {profile.hotels.map((membership) => (
                <option key={membership.hotel.id} value={membership.hotel.id}>
                  {membership.hotel.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {error && <p style={{ color: '#b42318', marginTop: 12 }}>{error}</p>}

      <div className="section-heading" style={{ marginTop: 30 }}>
        <div>
          <h2>Operations at a glance</h2>
          <p>
            Live figures from your hotel's database
            {selectedMembership ? ` · ${selectedMembership.role.replaceAll('_', ' ')}` : ''}
          </p>
        </div>
      </div>

      <div
        className="dashboard-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(205px, 1fr))',
          gap: 16,
        }}
      >
        <MetricCard
          label="Total rooms"
          value={formatNumber(summary.rooms.total)}
          description={`${summary.rooms.available} currently available`}
          icon={BedDouble}
          tone="#2878bd"
        />

        <MetricCard
          label="Total bookings"
          value={formatNumber(summary.bookings.total)}
          description={`${summary.bookings.pending} awaiting confirmation`}
          icon={CalendarCheck}
          tone="#7656b5"
        />

        <MetricCard
          label="Room types"
          value={formatNumber(summary.roomTypes.active)}
          description={`${summary.roomTypes.inactive} inactive room types`}
          icon={DoorOpen}
          tone="#16836f"
        />

        <MetricCard
          label="Guests checked in"
          value={formatNumber(summary.bookings.checkedIn)}
          description="Bookings currently checked in"
          icon={Users}
          tone="#b7791f"
        />

        <MetricCard
          label="Confirmed booking value"
          value={formatMoney(summary.revenue.confirmedBookingValueMinor, summary.revenue.currency)}
          description="Confirmed, checked-in and completed bookings"
          icon={TrendingUp}
          tone="#16836f"
        />

        <MetricCard
          label="Payments received"
          value={formatMoney(summary.revenue.paidAmountMinor, summary.revenue.currency)}
          description="Payments recorded with PAID status"
          icon={CreditCard}
          tone="#2878bd"
        />
      </div>

      <div
        className="dashboard-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 18,
          marginTop: 24,
        }}
      >
        <article className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Room status</h2>
              <p>Physical room inventory</p>
            </div>
            <BedDouble size={20} />
          </div>

          <div style={{ marginTop: 18 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: 9,
              }}
            >
              <strong>{roomOccupancy}% occupied</strong>
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>
                {summary.rooms.occupied} / {summary.rooms.total}
              </span>
            </div>

            <div
              style={{
                height: 9,
                background: '#e8edef',
                borderRadius: 20,
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${roomOccupancy}%`,
                  background: '#147d72',
                  borderRadius: 20,
                  transition: 'width 250ms ease',
                }}
              />
            </div>
          </div>

          {[
            ['Available', summary.rooms.available, '#16836f'],
            ['Occupied', summary.rooms.occupied, '#2878bd'],
            ['Reserved', summary.rooms.reserved, '#7656b5'],
            ['Cleaning', summary.rooms.cleaning, '#b7791f'],
            ['Maintenance', summary.rooms.maintenance, '#c45b36'],
            ['Out of service', summary.rooms.outOfService, '#7b8790'],
          ].map(([label, value, color]) => (
            <div
              key={String(label)}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '11px 0',
                borderBottom: '1px solid var(--border)',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                <span
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: '50%',
                    background: String(color),
                  }}
                />
                {label}
              </span>
              <strong>{formatNumber(Number(value))}</strong>
            </div>
          ))}
        </article>

        <article className="dashboard-card">
          <div className="section-heading">
            <div>
              <h2>Booking status</h2>
              <p>Reservation breakdown</p>
            </div>
            <Activity size={20} />
          </div>

          {[
            ['Pending', summary.bookings.pending, Clock3],
            ['Confirmed', summary.bookings.confirmed, CheckCircle2],
            ['Checked in', summary.bookings.checkedIn, Users],
            ['Completed', summary.bookings.completed, CalendarCheck],
            ['Cancelled', summary.bookings.cancelled, Activity],
            ['Rejected', summary.bookings.rejected, Activity],
            ['No show', summary.bookings.noShow, Activity],
          ].map(([label, value, Icon]) => {
            const StatusIcon = Icon as typeof Activity;

            return (
              <div
                key={String(label)}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '11px 0',
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                  <StatusIcon size={16} />
                  {String(label)}
                </span>
                <strong>{formatNumber(Number(value))}</strong>
              </div>
            );
          })}
        </article>
      </div>

      <div className="workspace-note" style={{ marginTop: 24 }}>
        <CheckCircle2 size={20} />
        <div>
          <strong>Dashboard data and access</strong>
          <p>
            Figures are retrieved from the Grace Hotel API. Access is verified against your active
            hotel membership on the server. This overview does not represent live payment-gateway
            transactions.
          </p>
          <small style={{ color: 'var(--muted)' }}>
            Last retrieved: {new Date(summary.generatedAt).toLocaleString()}
          </small>
        </div>
      </div>
    </section>
  );
}

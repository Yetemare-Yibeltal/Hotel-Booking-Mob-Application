'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  Building2,
  CalendarCheck,
  CreditCard,
  RefreshCw,
  ShieldCheck,
  Users,
  Wallet,
} from 'lucide-react';

type StatusCount = {
  status: string;
  count: number;
};

type CurrencyTotal = {
  currency: string;
  amountMinor: number;
};

type RecentBooking = {
  id: string;
  bookingReference: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmountMinor: number;
  currency: string;
  createdAt: string;
  hotel: {
    id: string;
    name: string;
    city: string | null;
  };
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
  };
};

type RecentHotel = {
  id: string;
  name: string;
  slug: string;
  city: string | null;
  status: string;
  createdAt: string;
};

type RecentUser = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
};

type PlatformOverview = {
  generatedAt: string;
  metrics: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    totalHotels: number;
    totalBookings: number;
    totalPayments: number;
    totalRefunds: number;
  };
  hotelsByStatus: StatusCount[];
  bookingsByStatus: StatusCount[];
  paymentsByStatus: StatusCount[];
  paidTotalsByCurrency: CurrencyTotal[];
  refundsByStatus: StatusCount[];
  recentBookings: RecentBooking[];
  recentHotels: RecentHotel[];
  recentUsers: RecentUser[];
};

function formatDate(value: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(value: string) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatMoney(amountMinor: number, currency: string) {
  const amount = amountMinor / 100;

  try {
    return new Intl.NumberFormat('en', {
      style: 'currency',
      currency: currency || 'ETB',
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString('en')} ${currency}`;
  }
}

function formatStatus(value: string) {
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(value: string) {
  const status = value.toUpperCase();

  if (['ACTIVE', 'APPROVED', 'CONFIRMED', 'PAID', 'COMPLETED', 'PROCESSED'].includes(status)) {
    return 'status-success';
  }

  if (['PENDING', 'PENDING_APPROVAL', 'REQUESTED', 'CHECKED_IN'].includes(status)) {
    return 'status-warning';
  }

  if (['REJECTED', 'FAILED', 'CANCELLED', 'SUSPENDED', 'INACTIVE'].includes(status)) {
    return 'status-danger';
  }

  return 'status-neutral';
}

function StatusBreakdown({ title, items }: { title: string; items: StatusCount[] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <section className="overview-panel">
      <div className="panel-heading">
        <h2>{title}</h2>
        <span>{total.toLocaleString('en')} total</span>
      </div>

      {items.length === 0 ? (
        <p className="empty-message">No records available yet.</p>
      ) : (
        <div className="status-list">
          {items.map((item) => {
            const percentage = total > 0 ? Math.round((item.count / total) * 100) : 0;

            return (
              <div className="status-item" key={item.status}>
                <div className="status-item-heading">
                  <span>{formatStatus(item.status)}</span>
                  <strong>{item.count.toLocaleString('en')}</strong>
                </div>

                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${percentage}%` }} />
                </div>

                <span className="status-percentage">{percentage}%</span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function PlatformOverviewPage() {
  const [overview, setOverview] = useState<PlatformOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError('');

    try {
      const response = await fetch('/api/platform/overview', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(
          typeof data?.message === 'string' ? data.message : 'Unable to load platform overview.',
        );
      }

      setOverview(data as PlatformOverview);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while loading the overview.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  if (loading) {
    return (
      <div className="overview-loading">
        <RefreshCw size={24} className="spin" />
        <p>Loading platform overview...</p>
      </div>
    );
  }

  if (error && !overview) {
    return (
      <div className="overview-error">
        <Activity size={30} />
        <h2>Unable to load platform overview</h2>
        <p>{error}</p>
        <button onClick={() => void loadOverview()} className="refresh-button">
          <RefreshCw size={16} />
          Try again
        </button>
      </div>
    );
  }

  if (!overview) return null;

  const { metrics } = overview;

  return (
    <div className="platform-overview">
      <div className="page-heading overview-heading">
        <div>
          <span className="form-kicker">PLATFORM OVERVIEW</span>
          <h1>Platform control center</h1>
          <p>Monitor platform activity, hotel operations, customers and financial transactions.</p>
          <span className="last-updated">Last updated: {formatDateTime(overview.generatedAt)}</span>
        </div>

        <button
          className="refresh-button"
          onClick={() => void loadOverview(true)}
          disabled={refreshing}
        >
          <RefreshCw size={16} className={refreshing ? 'spin' : ''} />
          {refreshing ? 'Refreshing...' : 'Refresh data'}
        </button>
      </div>

      {error && (
        <div className="inline-error" role="alert">
          {error} Showing the last successfully loaded data.
        </div>
      )}

      <div className="metrics-grid">
        <article className="metric-card">
          <div className="metric-icon metric-blue">
            <Users size={21} />
          </div>
          <span className="metric-label">Total users</span>
          <strong>{metrics.totalUsers.toLocaleString('en')}</strong>
          <small>
            {metrics.activeUsers.toLocaleString('en')} active ·{' '}
            {metrics.inactiveUsers.toLocaleString('en')} inactive
          </small>
        </article>

        <article className="metric-card">
          <div className="metric-icon metric-violet">
            <Building2 size={21} />
          </div>
          <span className="metric-label">Registered hotels</span>
          <strong>{metrics.totalHotels.toLocaleString('en')}</strong>
          <small>Hotels across the platform</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon metric-green">
            <CalendarCheck size={21} />
          </div>
          <span className="metric-label">Total bookings</span>
          <strong>{metrics.totalBookings.toLocaleString('en')}</strong>
          <small>All booking records</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon metric-orange">
            <CreditCard size={21} />
          </div>
          <span className="metric-label">Total payments</span>
          <strong>{metrics.totalPayments.toLocaleString('en')}</strong>
          <small>All payment records</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon metric-red">
            <Wallet size={21} />
          </div>
          <span className="metric-label">Total refunds</span>
          <strong>{metrics.totalRefunds.toLocaleString('en')}</strong>
          <small>All refund records</small>
        </article>

        <article className="metric-card">
          <div className="metric-icon metric-teal">
            <ShieldCheck size={21} />
          </div>
          <span className="metric-label">Active users</span>
          <strong>{metrics.activeUsers.toLocaleString('en')}</strong>
          <small>
            {metrics.totalUsers > 0
              ? `${Math.round(
                  (metrics.activeUsers / metrics.totalUsers) * 100,
                )}% of registered users`
              : 'No registered users'}
          </small>
        </article>
      </div>

      <div className="section-heading overview-section-heading">
        <div>
          <h2>Platform activity</h2>
          <p>Current distribution of records by status.</p>
        </div>
      </div>

      <div className="breakdown-grid">
        <StatusBreakdown title="Hotels by status" items={overview.hotelsByStatus} />
        <StatusBreakdown title="Bookings by status" items={overview.bookingsByStatus} />
        <StatusBreakdown title="Payments by status" items={overview.paymentsByStatus} />
        <StatusBreakdown title="Refunds by status" items={overview.refundsByStatus} />
      </div>

      <div className="section-heading overview-section-heading">
        <div>
          <h2>Financial overview</h2>
          <p>Successfully paid transaction totals, grouped by currency.</p>
        </div>
      </div>

      <section className="overview-panel financial-panel">
        {overview.paidTotalsByCurrency.length === 0 ? (
          <p className="empty-message">No paid transactions recorded yet.</p>
        ) : (
          <div className="financial-grid">
            {overview.paidTotalsByCurrency.map((item) => (
              <div className="financial-item" key={item.currency}>
                <span>{item.currency} collected</span>
                <strong>{formatMoney(item.amountMinor, item.currency)}</strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="section-heading overview-section-heading">
        <div>
          <h2>Recent bookings</h2>
          <p>The latest booking activity across all hotels.</p>
        </div>
        <Link href="/platform/bookings" className="view-all-link">
          View all bookings →
        </Link>
      </div>

      <section className="overview-panel table-panel">
        {overview.recentBookings.length === 0 ? (
          <p className="empty-message">No bookings have been recorded yet.</p>
        ) : (
          <div className="table-scroll">
            <table className="overview-table">
              <thead>
                <tr>
                  <th>Booking reference</th>
                  <th>Customer</th>
                  <th>Hotel</th>
                  <th>Stay</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {overview.recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>
                      <strong>{booking.bookingReference}</strong>
                    </td>
                    <td>
                      <strong>{booking.user.fullName}</strong>
                      <small>{booking.user.email || booking.user.phone || '—'}</small>
                    </td>
                    <td>
                      <strong>{booking.hotel.name}</strong>
                      <small>{booking.hotel.city || '—'}</small>
                    </td>
                    <td>
                      {formatDate(booking.checkInDate)}
                      <small>to {formatDate(booking.checkOutDate)}</small>
                    </td>
                    <td>
                      <strong>{formatMoney(booking.totalAmountMinor, booking.currency)}</strong>
                    </td>
                    <td>
                      <span className={`status-badge ${statusClass(booking.status)}`}>
                        {formatStatus(booking.status)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="recent-grid">
        <section className="overview-panel">
          <div className="panel-heading">
            <h2>Recently registered hotels</h2>
            <Link href="/platform/hotels" className="view-all-link">
              View all →
            </Link>
          </div>

          {overview.recentHotels.length === 0 ? (
            <p className="empty-message">No hotels registered yet.</p>
          ) : (
            <div className="recent-list">
              {overview.recentHotels.map((hotel) => (
                <div className="recent-item" key={hotel.id}>
                  <div className="recent-avatar hotel-avatar">
                    <Building2 size={18} />
                  </div>
                  <div className="recent-copy">
                    <strong>{hotel.name}</strong>
                    <span>
                      {hotel.city || 'Location not provided'} · {formatDate(hotel.createdAt)}
                    </span>
                  </div>
                  <span className={`status-badge ${statusClass(hotel.status)}`}>
                    {formatStatus(hotel.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overview-panel">
          <div className="panel-heading">
            <h2>Recently registered users</h2>
            <Link href="/platform/customers" className="view-all-link">
              View all →
            </Link>
          </div>

          {overview.recentUsers.length === 0 ? (
            <p className="empty-message">No users registered yet.</p>
          ) : (
            <div className="recent-list">
              {overview.recentUsers.map((user) => (
                <div className="recent-item" key={user.id}>
                  <div className="recent-avatar user-avatar">
                    {user.fullName.trim().charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="recent-copy">
                    <strong>{user.fullName}</strong>
                    <span>
                      {user.email || user.phone || 'No contact information'} ·{' '}
                      {formatDate(user.createdAt)}
                    </span>
                  </div>
                  <span
                    className={`status-badge ${user.isActive ? 'status-success' : 'status-danger'}`}
                  >
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="overview-footer">
        <ShieldCheck size={17} />
        <span>
          Platform-wide information. Access to this workspace is restricted to authorized platform
          administrators.
        </span>
      </div>

      <style jsx>{`
        .platform-overview {
          width: 100%;
          color: #172033;
        }

        .overview-heading {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 28px;
        }

        .overview-heading h1 {
          margin: 7px 0;
          font-size: 28px;
          font-weight: 750;
          letter-spacing: -0.7px;
        }

        .overview-heading p,
        .section-heading p {
          margin: 0;
          color: #718096;
          font-size: 13px;
          line-height: 1.6;
        }

        .last-updated {
          display: block;
          margin-top: 10px;
          color: #8994a5;
          font-size: 11px;
        }

        .refresh-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 11px 15px;
          border: 1px solid #dce3ec;
          border-radius: 9px;
          background: #fff;
          color: #34445b;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
          white-space: nowrap;
        }

        .refresh-button:hover:not(:disabled) {
          background: #f5f8fc;
          border-color: #b9c7d8;
        }

        .refresh-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .metrics-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 15px;
        }

        .metric-card {
          min-width: 0;
          padding: 19px;
          border: 1px solid #e7ebf1;
          border-radius: 12px;
          background: #fff;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 8px;
        }

        .metric-icon {
          width: 39px;
          height: 39px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          margin-bottom: 4px;
        }

        .metric-blue {
          background: #eaf2ff;
          color: #3269c8;
        }

        .metric-violet {
          background: #f0edff;
          color: #7057c8;
        }

        .metric-green {
          background: #e8f8ef;
          color: #248453;
        }

        .metric-orange {
          background: #fff2e4;
          color: #c47a25;
        }

        .metric-red {
          background: #fff0ef;
          color: #c44e4e;
        }

        .metric-teal {
          background: #e6f7f6;
          color: #278985;
        }

        .metric-label {
          color: #718096;
          font-size: 12px;
          font-weight: 550;
        }

        .metric-card > strong {
          color: #182337;
          font-size: 27px;
          font-weight: 750;
          letter-spacing: -0.6px;
          line-height: 1.2;
        }

        .metric-card small {
          color: #8994a5;
          font-size: 11px;
        }

        .section-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
        }

        .overview-section-heading {
          margin: 30px 0 15px;
        }

        .section-heading h2 {
          margin: 0 0 5px;
          font-size: 17px;
          font-weight: 720;
        }

        .breakdown-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
        }

        .overview-panel {
          min-width: 0;
          padding: 19px;
          border: 1px solid #e7ebf1;
          border-radius: 12px;
          background: #fff;
        }

        .panel-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 19px;
        }

        .panel-heading h2 {
          margin: 0;
          color: #263449;
          font-size: 14px;
          font-weight: 700;
        }

        .panel-heading > span {
          color: #8994a5;
          font-size: 11px;
        }

        .status-list {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .status-item {
          position: relative;
          padding-right: 40px;
        }

        .status-item-heading {
          display: flex;
          justify-content: space-between;
          gap: 10px;
          margin-bottom: 7px;
          font-size: 12px;
        }

        .status-item-heading span {
          color: #59677b;
        }

        .status-item-heading strong {
          color: #29364a;
        }

        .progress-track {
          width: 100%;
          height: 6px;
          overflow: hidden;
          border-radius: 10px;
          background: #edf1f6;
        }

        .progress-fill {
          height: 100%;
          border-radius: inherit;
          background: #5278bd;
          transition: width 0.3s ease;
        }

        .status-percentage {
          position: absolute;
          right: 0;
          bottom: 0;
          color: #8994a5;
          font-size: 10px;
        }

        .financial-panel {
          padding: 18px 20px;
        }

        .financial-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
          gap: 18px;
        }

        .financial-item {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .financial-item span {
          color: #718096;
          font-size: 12px;
        }

        .financial-item strong {
          color: #1f6d4c;
          font-size: 21px;
          font-weight: 750;
        }

        .table-panel {
          padding: 0;
        }

        .table-scroll {
          width: 100%;
          overflow-x: auto;
        }

        .overview-table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        .overview-table th {
          padding: 14px 16px;
          background: #f8fafc;
          color: #78869a;
          font-size: 10px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.4px;
        }

        .overview-table td {
          padding: 15px 16px;
          border-top: 1px solid #edf0f4;
          color: #455368;
          font-size: 12px;
          vertical-align: middle;
        }

        .overview-table td strong {
          display: block;
          color: #29364a;
          font-size: 12px;
          font-weight: 650;
        }

        .overview-table td small {
          display: block;
          margin-top: 4px;
          color: #8994a5;
          font-size: 10px;
        }

        .status-badge {
          display: inline-flex;
          align-items: center;
          padding: 5px 8px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 650;
          white-space: nowrap;
        }

        .status-success {
          background: #e9f7ef;
          color: #24764c;
        }

        .status-warning {
          background: #fff5e5;
          color: #a66a17;
        }

        .status-danger {
          background: #fff0ef;
          color: #b83d3d;
        }

        .status-neutral {
          background: #eef1f5;
          color: #647184;
        }

        .view-all-link {
          color: #426cb0;
          font-size: 11px;
          font-weight: 650;
          text-decoration: none;
          white-space: nowrap;
        }

        .view-all-link:hover {
          text-decoration: underline;
        }

        .recent-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 15px;
          margin-top: 15px;
        }

        .recent-list {
          display: flex;
          flex-direction: column;
        }

        .recent-item {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 12px 0;
          border-top: 1px solid #edf0f4;
          min-width: 0;
        }

        .recent-avatar {
          width: 36px;
          height: 36px;
          flex: 0 0 36px;
          display: grid;
          place-items: center;
          border-radius: 10px;
          font-size: 13px;
          font-weight: 700;
        }

        .hotel-avatar {
          background: #edf2ff;
          color: #496db0;
        }

        .user-avatar {
          background: #eaf6f0;
          color: #34815d;
        }

        .recent-copy {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 4px;
          min-width: 0;
        }

        .recent-copy strong {
          overflow: hidden;
          color: #29364a;
          font-size: 12px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .recent-copy > span {
          overflow: hidden;
          color: #8994a5;
          font-size: 10px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .empty-message {
          margin: 0;
          padding: 15px 0;
          color: #8994a5;
          font-size: 12px;
        }

        .overview-footer {
          display: flex;
          align-items: center;
          gap: 9px;
          margin-top: 22px;
          padding: 13px 15px;
          border-radius: 9px;
          background: #f2f6fb;
          color: #64748b;
          font-size: 11px;
          line-height: 1.5;
        }

        .overview-footer :global(svg) {
          flex: 0 0 auto;
          color: #5278bd;
        }

        .overview-loading,
        .overview-error {
          min-height: 300px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
          gap: 12px;
          color: #718096;
          text-align: center;
        }

        .overview-error h2 {
          margin: 0;
          color: #263449;
          font-size: 18px;
        }

        .overview-error p {
          max-width: 480px;
          margin: 0;
          font-size: 13px;
        }

        .inline-error {
          margin-bottom: 16px;
          padding: 12px 14px;
          border: 1px solid #f2d1d1;
          border-radius: 8px;
          background: #fff5f5;
          color: #a83f3f;
          font-size: 12px;
        }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        @media (max-width: 1050px) {
          .metrics-grid {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 760px) {
          .overview-heading {
            flex-direction: column;
          }

          .breakdown-grid,
          .recent-grid {
            grid-template-columns: 1fr;
          }

          .overview-heading h1 {
            font-size: 23px;
          }
        }

        @media (max-width: 480px) {
          .metrics-grid {
            grid-template-columns: 1fr;
          }

          .metric-card {
            padding: 16px;
          }

          .section-heading {
            align-items: flex-start;
          }
        }
      `}</style>
    </div>
  );
}

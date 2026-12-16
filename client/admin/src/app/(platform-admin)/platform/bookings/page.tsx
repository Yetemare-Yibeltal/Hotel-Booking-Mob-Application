
'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'CHECKED_IN'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'NO_SHOW';

type Payment = {
  id: string;
  paymentReference: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  paidAt: string | null;
  createdAt: string;
};

type Booking = {
  id: string;
  bookingReference: string;
  status: BookingStatus;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  totalAmountMinor: number;
  currency: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
  };
  hotel: {
    id: string;
    name: string;
    slug: string;
    city: string;
    country: string;
  };
  roomType: {
    id: string;
    name: string;
    nameAm: string | null;
  };
  payments: Payment[];
};

type BookingResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Booking[];
};

const statuses = [
  'ALL',
  'PENDING',
  'CONFIRMED',
  'CHECKED_IN',
  'COMPLETED',
  'CANCELLED',
  'REJECTED',
  'NO_SHOW',
];

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(new Date(value));
}

function statusStyle(status: string) {
  const styles: Record<string, { background: string; color: string }> = {
    PENDING: { background: '#fff7ed', color: '#c2410c' },
    CONFIRMED: { background: '#eff6ff', color: '#1d4ed8' },
    CHECKED_IN: { background: '#ecfdf5', color: '#047857' },
    COMPLETED: { background: '#f0fdf4', color: '#15803d' },
    CANCELLED: { background: '#fef2f2', color: '#b91c1c' },
    REJECTED: { background: '#fef2f2', color: '#b91c1c' },
    NO_SHOW: { background: '#f3f4f6', color: '#4b5563' },
    PAID: { background: '#ecfdf5', color: '#047857' },
    FAILED: { background: '#fef2f2', color: '#b91c1c' },
  };

  return styles[status] ?? {
    background: '#f3f4f6',
    color: '#374151',
  };
}

export default function PlatformBookingsPage() {
  const [data, setData] = useState<BookingResponse | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadBookings = useCallback(async () => {
    try {
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (search.trim()) {
        params.set('q', search.trim());
      }

      if (status !== 'ALL') {
        params.set('status', status);
      }

      const response = await fetch(
        `/api/platform/bookings?${params.toString()}`,
        { cache: 'no-store' },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.message || 'Unable to load platform bookings.',
        );
      }

      setData(result as BookingResponse);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load platform bookings.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const refresh = () => {
    setRefreshing(true);
    void loadBookings();
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const changeStatus = (value: string) => {
    setStatus(value);
    setPage(1);
  };

  return (
    <main className="page">
      <div className="header">
        <div>
          <div className="eyebrow">PLATFORM MANAGEMENT</div>
          <h1>Bookings</h1>
          <p>
            Monitor reservations across every hotel on the platform.
          </p>
        </div>

        <button
          type="button"
          className="refresh"
          onClick={refresh}
          disabled={loading || refreshing}
        >
          {refreshing ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </div>

      <section className="summary">
        <div className="summary-card">
          <span>Total bookings</span>
          <strong>{data ? data.total.toLocaleString() : '—'}</strong>
          <small>Matching current filters</small>
        </div>

        <div className="summary-card">
          <span>Current page</span>
          <strong>{data?.page ?? '—'}</strong>
          <small>
            {data ? `${data.totalPages} total pages` : 'Loading'}
          </small>
        </div>

        <div className="summary-card">
          <span>Showing</span>
          <strong>{data?.items.length ?? '—'}</strong>
          <small>Reservations per page</small>
        </div>
      </section>

      <section className="filters">
        <input
          type="search"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder="Search reference, customer, email or hotel..."
          aria-label="Search bookings"
        />

        <select
          value={status}
          onChange={(event) => changeStatus(event.target.value)}
          aria-label="Filter booking status"
        >
          {statuses.map((item) => (
            <option key={item} value={item}>
              {item === 'ALL' ? 'All statuses' : item.replaceAll('_', ' ')}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={refresh}>
            Retry
          </button>
        </div>
      )}

      <section className="table-card">
        <div className="table-heading">
          <h2>All reservations</h2>
          <span>{data?.total ?? 0} records</span>
        </div>

        {loading ? (
          <div className="empty">Loading bookings...</div>
        ) : !error && data?.items.length === 0 ? (
          <div className="empty">
            No bookings found for the selected filters.
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Booking</th>
                  <th>Customer</th>
                  <th>Hotel</th>
                  <th>Room type</th>
                  <th>Stay</th>
                  <th>Guests</th>
                  <th>Amount</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>

              <tbody>
                {data?.items.map((booking) => {
                  const latestPayment = booking.payments[0];

                  return (
                    <tr key={booking.id}>
                      <td>
                        <Link
                          className="reference"
                          href={`/platform/bookings/${booking.id}`}
                        >
                          {booking.bookingReference}
                        </Link>
                        <small>
                          {booking.numberOfRooms} room
                          {booking.numberOfRooms === 1 ? '' : 's'}
                        </small>
                      </td>

                      <td>
                        <strong>{booking.user.fullName}</strong>
                        <small>{booking.user.email}</small>
                        {booking.user.phone && (
                          <small>{booking.user.phone}</small>
                        )}
                      </td>

                      <td>
                        <strong>{booking.hotel.name}</strong>
                        <small>
                          {booking.hotel.city}, {booking.hotel.country}
                        </small>
                      </td>

                      <td>{booking.roomType.name}</td>

                      <td>
                        <strong>{formatDate(booking.checkInDate)}</strong>
                        <small>to {formatDate(booking.checkOutDate)}</small>
                      </td>

                      <td>
                        {booking.adultCount} adults
                        <small>{booking.childCount} children</small>
                      </td>

                      <td className="amount">
                        {formatMoney(
                          booking.totalAmountMinor,
                          booking.currency,
                        )}
                      </td>

                      <td>
                        {latestPayment ? (
                          <>
                            <span
                              className="pill"
                              style={statusStyle(latestPayment.status)}
                            >
                              {latestPayment.status}
                            </span>
                            <small>{latestPayment.paymentReference}</small>
                          </>
                        ) : (
                          <span className="muted">No payment</span>
                        )}
                      </td>

                      <td>
                        <span
                          className="pill"
                          style={statusStyle(booking.status)}
                        >
                          {booking.status.replaceAll('_', ' ')}
                        </span>
                      </td>

                      <td>{formatDate(booking.createdAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {data && data.totalPages > 1 && (
          <div className="pagination">
            <span>
              Page {data.page} of {data.totalPages}
            </span>

            <div>
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <button
                type="button"
                disabled={page >= data.totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>

      <style jsx>{`
        .page {
          padding: 32px;
          max-width: 1600px;
          margin: 0 auto;
          color: #172033;
        }

        .header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 28px;
        }

        .eyebrow {
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.3px;
          margin-bottom: 8px;
        }

        h1 {
          font-size: 30px;
          margin: 0;
          letter-spacing: -0.8px;
        }

        .header p {
          color: #64748b;
          margin: 8px 0 0;
          font-size: 14px;
        }

        button {
          cursor: pointer;
          font: inherit;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .refresh {
          background: white;
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          padding: 10px 15px;
          color: #334155;
          font-weight: 600;
        }

        .summary {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 22px;
        }

        .summary-card,
        .table-card {
          background: white;
          border: 1px solid #e5eaf0;
          border-radius: 12px;
        }

        .summary-card {
          padding: 19px;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .summary-card span,
        .summary-card small {
          color: #64748b;
          font-size: 13px;
        }

        .summary-card strong {
          font-size: 25px;
        }

        .filters {
          display: flex;
          gap: 12px;
          margin-bottom: 18px;
        }

        .filters input,
        .filters select {
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          background: white;
          padding: 11px 13px;
          color: #172033;
          font: inherit;
        }

        .filters input {
          flex: 1;
          min-width: 180px;
        }

        .error {
          padding: 14px 16px;
          border-radius: 8px;
          background: #fef2f2;
          color: #b91c1c;
          display: flex;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
        }

        .error button {
          background: transparent;
          border: 0;
          color: inherit;
          font-weight: 700;
        }

        .table-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 18px 20px;
          border-bottom: 1px solid #e5eaf0;
        }

        .table-heading h2 {
          font-size: 16px;
          margin: 0;
        }

        .table-heading span {
          font-size: 12px;
          color: #64748b;
        }

        .table-scroll {
          overflow-x: auto;
        }

        table {
          border-collapse: collapse;
          width: 100%;
          min-width: 1250px;
          text-align: left;
        }

        th {
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          white-space: nowrap;
        }

        th,
        td {
          padding: 14px 13px;
          border-bottom: 1px solid #edf0f4;
          vertical-align: top;
        }

        td {
          font-size: 12px;
          color: #334155;
        }

        td strong,
        td small {
          display: block;
        }

        td strong {
          color: #172033;
          font-size: 12px;
          margin-bottom: 5px;
        }

        td small {
          color: #64748b;
          font-size: 11px;
          margin-top: 4px;
        }

        .reference {
          color: #2563eb;
          font-weight: 700;
          text-decoration: none;
          white-space: nowrap;
        }

        .reference:hover {
          text-decoration: underline;
        }

        .amount {
          font-weight: 700;
          white-space: nowrap;
          color: #172033;
        }

        .pill {
          display: inline-block;
          border-radius: 20px;
          padding: 5px 8px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }

        .muted {
          color: #94a3b8;
        }

        .empty {
          text-align: center;
          color: #64748b;
          padding: 48px 20px;
          font-size: 14px;
        }

        .pagination {
          padding: 16px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          color: #64748b;
          font-size: 13px;
        }

        .pagination div {
          display: flex;
          gap: 8px;
        }

        .pagination button {
          background: white;
          border: 1px solid #dbe2ea;
          border-radius: 7px;
          padding: 8px 12px;
          color: #334155;
        }

        @media (max-width: 700px) {
          .page {
            padding: 18px;
          }

          .summary {
            grid-template-columns: 1fr;
          }

          .header {
            flex-direction: column;
          }

          .filters {
            flex-direction: column;
          }
        }
      `}</style>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';

type Refund = {
  id: string;
  amountMinor: number;
  currency: string;
  status: string;
  reason: string;
  requestedAt: string;
  processedAt: string | null;
};

type Payment = {
  id: string;
  paymentReference: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  instructions: string | null;
  paidAt: string | null;
  createdAt: string;
  refunds: Refund[];
};

type RoomAssignment = {
  id: string;
  assignedAt: string;
  releasedAt: string | null;
  room: {
    id: string;
    roomNumber: string;
    status: string;
  };
};

type Booking = {
  id: string;
  bookingReference: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  nightlyRateMinor: number;
  totalAmountMinor: number;
  currency: string;
  specialRequests: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
  };
  hotel: {
    id: string;
    name: string;
    slug: string;
    address: string;
    city: string;
    region: string | null;
    country: string;
    phone: string | null;
    email: string | null;
    currency: string;
  };
  roomType: {
    id: string;
    name: string;
    nameAm: string | null;
    maxAdults: number;
    maxChildren: number;
    basePriceMinor: number;
    currency: string;
  };
  payments: Payment[];
  roomAssignments: RoomAssignment[];
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatDate(value: string | null) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function statusStyle(status: string) {
  const styles: Record<string, { background: string; color: string }> = {
    PENDING: { background: '#fff7ed', color: '#c2410c' },
    REQUESTED: { background: '#fff7ed', color: '#c2410c' },
    CONFIRMED: { background: '#eff6ff', color: '#1d4ed8' },
    CHECKED_IN: { background: '#ecfdf5', color: '#047857' },
    COMPLETED: { background: '#f0fdf4', color: '#15803d' },
    PAID: { background: '#ecfdf5', color: '#047857' },
    PROCESSED: { background: '#ecfdf5', color: '#047857' },
    CANCELLED: { background: '#fef2f2', color: '#b91c1c' },
    FAILED: { background: '#fef2f2', color: '#b91c1c' },
    REJECTED: { background: '#fef2f2', color: '#b91c1c' },
    NO_SHOW: { background: '#f3f4f6', color: '#4b5563' },
    RELEASED: { background: '#f3f4f6', color: '#4b5563' },
  };

  return (
    styles[status] ?? {
      background: '#f3f4f6',
      color: '#374151',
    }
  );
}

function StatusPill({ status }: { status: string }) {
  return (
    <span className="pill" style={statusStyle(status)}>
      {status.replaceAll('_', ' ')}
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="detail">
      <span>{label}</span>
      <strong>{value || '—'}</strong>
    </div>
  );
}

export default function PlatformBookingDetailsPage() {
  const params = useParams<{ bookingId: string }>();
  const bookingId = params.bookingId;

  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadBooking = useCallback(async () => {
    if (!bookingId) return;

    try {
      setError('');

      const response = await fetch(`/api/platform/bookings/${encodeURIComponent(bookingId)}`, {
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load booking details.');
      }

      setBooking(result as Booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load booking details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingId]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const refresh = () => {
    setRefreshing(true);
    void loadBooking();
  };

  if (loading) {
    return (
      <main className="page">
        <div className="message">Loading booking details...</div>
      </main>
    );
  }

  if (error || !booking) {
    return (
      <main className="page">
        <Link href="/platform/bookings" className="back">
          ← Back to bookings
        </Link>
        <div className="error">
          {error || 'Booking not found.'}
          <button type="button" onClick={refresh}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  const totalRefundedMinor = booking.payments
    .flatMap((payment) => payment.refunds)
    .filter((refund) => refund.status === 'PROCESSED')
    .reduce((total, refund) => total + refund.amountMinor, 0);

  return (
    <main className="page">
      <div className="top">
        <div>
          <Link href="/platform/bookings" className="back">
            ← Back to bookings
          </Link>

          <div className="eyebrow">PLATFORM MANAGEMENT / BOOKINGS</div>
          <h1>{booking.bookingReference}</h1>
          <p>Reservation details and financial records.</p>
        </div>

        <div className="actions">
          <StatusPill status={booking.status} />
          <button type="button" onClick={refresh} disabled={refreshing}>
            {refreshing ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>
      </div>

      <section className="stats">
        <div className="stat">
          <span>Booking total</span>
          <strong>{formatMoney(booking.totalAmountMinor, booking.currency)}</strong>
        </div>

        <div className="stat">
          <span>Payments</span>
          <strong>{booking.payments.length}</strong>
        </div>

        <div className="stat">
          <span>Room assignments</span>
          <strong>{booking.roomAssignments.length}</strong>
        </div>

        <div className="stat">
          <span>Processed refunds</span>
          <strong>{formatMoney(totalRefundedMinor, booking.currency)}</strong>
        </div>
      </section>

      <div className="columns">
        <div className="main-column">
          <Section title="Reservation information">
            <div className="details">
              <Detail label="Booking reference" value={booking.bookingReference} />
              <Detail label="Booking status" value={<StatusPill status={booking.status} />} />
              <Detail label="Check-in" value={formatDate(booking.checkInDate)} />
              <Detail label="Check-out" value={formatDate(booking.checkOutDate)} />
              <Detail label="Number of rooms" value={booking.numberOfRooms} />
              <Detail label="Adults" value={booking.adultCount} />
              <Detail label="Children" value={booking.childCount} />
              <Detail
                label="Nightly rate"
                value={formatMoney(booking.nightlyRateMinor, booking.currency)}
              />
              <Detail
                label="Total amount"
                value={formatMoney(booking.totalAmountMinor, booking.currency)}
              />
              <Detail label="Created" value={formatDate(booking.createdAt)} />
              <Detail label="Last updated" value={formatDate(booking.updatedAt)} />
            </div>

            {booking.specialRequests && (
              <div className="note">
                <strong>Special requests</strong>
                <p>{booking.specialRequests}</p>
              </div>
            )}

            {booking.cancellationReason && (
              <div className="note warning">
                <strong>Cancellation reason</strong>
                <p>{booking.cancellationReason}</p>
              </div>
            )}
          </Section>

          <Section title="Room type">
            <div className="details">
              <Detail label="Room type" value={booking.roomType.name} />
              <Detail label="Amharic name" value={booking.roomType.nameAm} />
              <Detail label="Maximum adults" value={booking.roomType.maxAdults} />
              <Detail label="Maximum children" value={booking.roomType.maxChildren} />
              <Detail
                label="Base price"
                value={formatMoney(booking.roomType.basePriceMinor, booking.roomType.currency)}
              />
            </div>
          </Section>

          <Section title="Assigned physical rooms">
            {booking.roomAssignments.length === 0 ? (
              <p className="muted">No physical rooms have been assigned.</p>
            ) : (
              <div className="record-list">
                {booking.roomAssignments.map((assignment) => (
                  <div className="record" key={assignment.id}>
                    <div>
                      <strong>Room {assignment.room.roomNumber}</strong>
                      <small>Assigned: {formatDate(assignment.assignedAt)}</small>
                      <small>Released: {formatDate(assignment.releasedAt)}</small>
                    </div>
                    <StatusPill
                      status={assignment.releasedAt ? 'RELEASED' : assignment.room.status}
                    />
                  </div>
                ))}
              </div>
            )}
          </Section>

          <Section title="Payments and refunds">
            {booking.payments.length === 0 ? (
              <p className="muted">No payment records for this booking.</p>
            ) : (
              booking.payments.map((payment) => (
                <div className="payment" key={payment.id}>
                  <div className="record">
                    <div>
                      <strong>{payment.paymentReference}</strong>
                      <small>Method: {payment.method.replaceAll('_', ' ')}</small>
                      <small>Created: {formatDate(payment.createdAt)}</small>
                      <small>Paid: {formatDate(payment.paidAt)}</small>
                    </div>

                    <div className="right">
                      <strong>{formatMoney(payment.amountMinor, payment.currency)}</strong>
                      <StatusPill status={payment.status} />
                    </div>
                  </div>

                  {payment.instructions && (
                    <div className="note">
                      <strong>Payment instructions</strong>
                      <p>{payment.instructions}</p>
                    </div>
                  )}

                  {payment.refunds.length > 0 && (
                    <div className="refunds">
                      <h3>Refund history</h3>

                      {payment.refunds.map((refund) => (
                        <div className="record refund" key={refund.id}>
                          <div>
                            <strong>{formatMoney(refund.amountMinor, refund.currency)}</strong>
                            <small>{refund.reason}</small>
                            <small>Requested: {formatDate(refund.requestedAt)}</small>
                            <small>Processed: {formatDate(refund.processedAt)}</small>
                          </div>
                          <StatusPill status={refund.status} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
          </Section>
        </div>

        <aside className="side-column">
          <Section title="Customer">
            <h3 className="person">{booking.user.fullName}</h3>
            <Detail label="Email" value={booking.user.email} />
            <Detail label="Phone" value={booking.user.phone} />
            <Detail label="Account" value={booking.user.isActive ? 'Active' : 'Inactive'} />
            <Detail label="Customer ID" value={booking.user.id} />
          </Section>

          <Section title="Hotel">
            <h3 className="person">{booking.hotel.name}</h3>
            <Detail label="Address" value={booking.hotel.address} />
            <Detail
              label="Location"
              value={[booking.hotel.city, booking.hotel.region, booking.hotel.country]
                .filter(Boolean)
                .join(', ')}
            />
            <Detail label="Phone" value={booking.hotel.phone} />
            <Detail label="Email" value={booking.hotel.email} />
            <Detail label="Currency" value={booking.hotel.currency} />
            <Link href={`/platform/hotels/${booking.hotel.id}`} className="hotel-link">
              View hotel details →
            </Link>
          </Section>
        </aside>
      </div>

      <style jsx>{`
        .page {
          max-width: 1450px;
          margin: 0 auto;
          padding: 30px;
          color: #172033;
        }

        .top {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          margin-bottom: 25px;
        }

        .back {
          display: inline-block;
          color: #2563eb;
          text-decoration: none;
          font-size: 13px;
          margin-bottom: 20px;
        }

        .eyebrow {
          font-size: 11px;
          color: #64748b;
          font-weight: 700;
          letter-spacing: 1px;
          margin-bottom: 7px;
        }

        h1 {
          margin: 0;
          font-size: 28px;
          overflow-wrap: anywhere;
        }

        .top p {
          color: #64748b;
          font-size: 13px;
          margin-top: 7px;
        }

        .actions {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        button {
          background: white;
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          padding: 9px 13px;
          cursor: pointer;
          color: #334155;
        }

        button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .stats {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 14px;
          margin-bottom: 22px;
        }

        .stat,
        .card {
          background: white;
          border: 1px solid #e5eaf0;
          border-radius: 11px;
        }

        .stat {
          padding: 17px;
        }

        .stat span {
          display: block;
          color: #64748b;
          font-size: 12px;
          margin-bottom: 8px;
        }

        .stat strong {
          font-size: 20px;
          overflow-wrap: anywhere;
        }

        .columns {
          display: grid;
          grid-template-columns: minmax(0, 1.8fr) minmax(270px, 1fr);
          gap: 18px;
          align-items: start;
        }

        .main-column,
        .side-column {
          display: grid;
          gap: 18px;
          min-width: 0;
        }

        .card {
          padding: 20px;
        }

        .card h2 {
          font-size: 16px;
          margin: 0 0 18px;
        }

        .details {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 18px;
        }

        .detail {
          min-width: 0;
          margin-bottom: 13px;
        }

        .detail span {
          display: block;
          color: #64748b;
          font-size: 11px;
          margin-bottom: 5px;
        }

        .detail strong {
          display: block;
          font-size: 12px;
          overflow-wrap: anywhere;
        }

        .person {
          font-size: 16px;
          margin: 0 0 17px;
        }

        .pill {
          display: inline-block;
          padding: 5px 9px;
          border-radius: 20px;
          font-size: 10px;
          font-weight: 700;
          white-space: nowrap;
        }

        .note {
          background: #f8fafc;
          border-radius: 8px;
          padding: 13px;
          margin-top: 15px;
          font-size: 12px;
        }

        .note p {
          margin: 7px 0 0;
          color: #475569;
          white-space: pre-wrap;
          overflow-wrap: anywhere;
        }

        .warning {
          background: #fff7ed;
        }

        .record {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 14px;
          padding: 14px 0;
          border-bottom: 1px solid #edf0f4;
        }

        .record:last-child {
          border-bottom: 0;
        }

        .record strong,
        .record small {
          display: block;
          overflow-wrap: anywhere;
        }

        .record strong {
          font-size: 13px;
          margin-bottom: 5px;
        }

        .record small {
          color: #64748b;
          font-size: 11px;
          margin-top: 5px;
        }

        .right {
          display: grid;
          justify-items: end;
          gap: 8px;
        }

        .payment + .payment {
          border-top: 1px solid #e5eaf0;
          margin-top: 15px;
          padding-top: 8px;
        }

        .refunds {
          background: #f8fafc;
          padding: 12px;
          border-radius: 8px;
          margin-top: 12px;
        }

        .refunds h3 {
          font-size: 12px;
          margin: 0 0 5px;
        }

        .refund {
          gap: 10px;
        }

        .hotel-link {
          display: inline-block;
          color: #2563eb;
          font-size: 12px;
          text-decoration: none;
          margin-top: 8px;
        }

        .muted {
          color: #64748b;
          font-size: 13px;
        }

        .message {
          padding: 50px;
          text-align: center;
          color: #64748b;
        }

        .error {
          background: #fef2f2;
          color: #b91c1c;
          padding: 20px;
          border-radius: 8px;
          display: flex;
          justify-content: space-between;
          gap: 15px;
        }

        @media (max-width: 900px) {
          .columns {
            grid-template-columns: 1fr;
          }

          .stats {
            grid-template-columns: repeat(2, minmax(0, 1fr));
          }
        }

        @media (max-width: 600px) {
          .page {
            padding: 17px;
          }

          .top {
            align-items: flex-start;
            flex-direction: column;
          }

          .details {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}

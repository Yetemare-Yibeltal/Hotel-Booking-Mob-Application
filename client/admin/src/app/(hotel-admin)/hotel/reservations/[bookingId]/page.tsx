'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  UserRound,
  Users,
  BedDouble,
  FileText,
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

type Payment = {
  id: string;
  amountMinor?: number;
  currency?: string;
  method?: string;
  status?: string;
  reference?: string;
  transactionReference?: string;
  createdAt?: string;
  paidAt?: string | null;
};

type Booking = {
  id: string;
  bookingReference?: string;
  checkInDate: string;
  checkOutDate: string;
  numberOfRooms: number;
  adultCount: number;
  childCount: number;
  nightlyRateMinor: number;
  totalAmountMinor: number;
  currency: string;
  status: string;
  specialRequests?: string | null;
  cancellationReason?: string | null;
  createdAt?: string;
  updatedAt?: string;
  user?: Guest | null;
  roomType?: {
    id?: string;
    name?: string;
  } | null;
  roomAssignments?: {
    id: string;
    releasedAt?: string | null;
    room: {
      id: string;
      roomNumber: string;
      status: string;
    };
  }[];
  payments?: Payment[];
};

type BookingResponse = {
  items?: Booking[];
  bookings?: Booking[];
  data?: {
    items?: Booking[];
    bookings?: Booking[];
  };
};

const statusStyles: Record<string, { color: string; background: string }> = {
  PENDING: { color: '#b7791f', background: '#fef3c7' },
  CONFIRMED: { color: '#2563eb', background: '#dbeafe' },
  CHECKED_IN: { color: '#047857', background: '#d1fae5' },
  COMPLETED: { color: '#475569', background: '#e2e8f0' },
  CANCELLED: { color: '#b91c1c', background: '#fee2e2' },
  REJECTED: { color: '#b91c1c', background: '#fee2e2' },
  NO_SHOW: { color: '#7c3aed', background: '#ede9fe' },
};

const paymentStyles: Record<string, { color: string; background: string }> = {
  PENDING: { color: '#b7791f', background: '#fef3c7' },
  PAID: { color: '#047857', background: '#d1fae5' },
  VERIFIED: { color: '#047857', background: '#d1fae5' },
  FAILED: { color: '#b91c1c', background: '#fee2e2' },
  REJECTED: { color: '#b91c1c', background: '#fee2e2' },
  REFUNDED: { color: '#475569', background: '#e2e8f0' },
};

function extractBookings(payload: unknown): Booking[] {
  if (Array.isArray(payload)) return payload as Booking[];

  if (!payload || typeof payload !== 'object') return [];

  const data = payload as BookingResponse;

  if (Array.isArray(data.items)) return data.items;
  if (Array.isArray(data.bookings)) return data.bookings;
  if (Array.isArray(data.data?.items)) return data.data.items;
  if (Array.isArray(data.data?.bookings)) return data.data.bookings;

  return [];
}

function formatDate(value?: string) {
  if (!value) return '—';

  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function formatDateTime(value?: string) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function formatMoney(amountMinor?: number, currency = 'ETB') {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format((Number(amountMinor) || 0) / 100);
}

function getLabel(value?: string) {
  if (!value) return 'Not provided';

  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function getStatusStyle(status?: string) {
  return (
    statusStyles[status || ''] || {
      color: '#475569',
      background: '#e2e8f0',
    }
  );
}

function getPaymentStyle(status?: string) {
  return (
    paymentStyles[status || ''] || {
      color: '#475569',
      background: '#e2e8f0',
    }
  );
}

function getNights(checkIn?: string, checkOut?: string) {
  if (!checkIn || !checkOut) return 0;

  const start = new Date(`${checkIn.slice(0, 10)}T00:00:00`);
  const end = new Date(`${checkOut.slice(0, 10)}T00:00:00`);

  const nights = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

  return Math.max(0, nights);
}

function DetailItem({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display: 'grid', gap: 5 }}>
      <span style={{ color: 'var(--muted)', fontSize: 12 }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 650 }}>{value || '—'}</span>
    </div>
  );
}

export default function ReservationDetailsPage() {
  const params = useParams<{ bookingId: string }>();
  const router = useRouter();
  const bookingId = params.bookingId;

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBooking = useCallback(async () => {
    if (!bookingId) return;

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

      const activeMembership = memberships.find(
        (membership: { isActive?: boolean; hotel?: Hotel }) =>
          membership.isActive !== false && membership.hotel?.id,
      );

      if (!activeMembership?.hotel) {
        setHotel(null);
        throw new Error('No active hotel membership was found.');
      }

      const selectedHotel = activeMembership.hotel as Hotel;
      setHotel(selectedHotel);

      const response = await fetch(
        `/api/hotels/${selectedHotel.id}/bookings/${encodeURIComponent(bookingId)}`,
        { cache: 'no-store' },
      );

      if (response.status === 401) {
        router.replace('/login');
        return;
      }

      if (response.status === 403) {
        throw new Error('You do not have permission to view this hotel’s reservations.');
      }

      if (response.status === 404) {
        throw new Error('This reservation was not found for the selected hotel.');
      }

      if (!response.ok) {
        throw new Error('Unable to load this reservation.');
      }

      const selectedBooking = await response.json();

      if (!selectedBooking || selectedBooking.id !== bookingId) {
        throw new Error('The server returned an invalid reservation record.');
      }

      setBooking(selectedBooking);
    } catch (err) {
      setBooking(null);
      setError(
        err instanceof Error ? err.message : 'Something went wrong while loading this reservation.',
      );
    } finally {
      setLoading(false);
    }
  }, [bookingId, router]);

  useEffect(() => {
    void loadBooking();
  }, [loadBooking]);

  const nights = useMemo(
    () => (booking ? getNights(booking.checkInDate, booking.checkOutDate) : 0),
    [booking],
  );

  const payments = booking?.payments ?? [];
  const paidAmount = payments
    .filter((payment) => ['PAID', 'VERIFIED'].includes(payment.status || ''))
    .reduce((total, payment) => total + (Number(payment.amountMinor) || 0), 0);

  const currency = booking?.currency || 'ETB';
  const statusStyle = getStatusStyle(booking?.status);

  const cardStyle: React.CSSProperties = {
    border: '1px solid var(--border)',
    borderRadius: 13,
    background: 'var(--card, var(--background))',
    padding: 20,
  };

  const mutedStyle: React.CSSProperties = {
    color: 'var(--muted)',
    fontSize: 13,
  };

  const sectionTitle: React.CSSProperties = {
    fontSize: 16,
    fontWeight: 750,
    margin: '0 0 18px',
  };

  return (
    <main
      style={{
        maxWidth: 1450,
        padding: '28px 30px',
        margin: '0 auto',
      }}
    >
      <button
        type="button"
        onClick={() => router.push('/hotel/reservations')}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          border: 0,
          padding: 0,
          background: 'transparent',
          color: 'var(--muted)',
          fontSize: 13,
          fontWeight: 650,
          cursor: 'pointer',
          marginBottom: 22,
        }}
      >
        <ArrowLeft size={16} />
        Back to reservations
      </button>

      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <div style={mutedStyle}>{hotel?.name || 'Hotel'} / Reservations / Details</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Reservation Details</h1>
          <p style={{ ...mutedStyle, margin: 0 }}>
            Review guest information, stay details and payment records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadBooking()}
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
            fontWeight: 650,
            cursor: loading ? 'not-allowed' : 'pointer',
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
            background: '#fef2f2',
            color: '#991b1b',
            borderRadius: 10,
            padding: 15,
            marginBottom: 20,
            fontSize: 13,
          }}
        >
          {error}
          <div style={{ marginTop: 10 }}>
            <button
              type="button"
              onClick={() => router.push('/hotel/reservations')}
              style={{
                border: 0,
                background: 'transparent',
                color: '#991b1b',
                textDecoration: 'underline',
                cursor: 'pointer',
                padding: 0,
                fontWeight: 700,
              }}
            >
              Return to reservations
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <section style={{ ...cardStyle, textAlign: 'center', padding: 55 }}>
          <RefreshCw size={25} style={{ margin: '0 auto 12px', color: 'var(--muted)' }} />
          <div style={{ fontWeight: 650 }}>Loading reservation...</div>
          <p style={mutedStyle}>Retrieving the booking information.</p>
        </section>
      ) : booking ? (
        <>
          <section
            style={{
              ...cardStyle,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              flexWrap: 'wrap',
              marginBottom: 18,
            }}
          >
            <div>
              <div style={mutedStyle}>Booking reference</div>
              <div
                style={{
                  fontSize: 22,
                  fontWeight: 800,
                  marginTop: 5,
                  letterSpacing: '.02em',
                }}
              >
                {booking.bookingReference || booking.id}
              </div>
              <div style={{ ...mutedStyle, marginTop: 6 }}>
                Created {formatDateTime(booking.createdAt)}
              </div>
            </div>

            <span
              style={{
                padding: '8px 13px',
                borderRadius: 30,
                color: statusStyle.color,
                background: statusStyle.background,
                fontWeight: 750,
                fontSize: 12,
              }}
            >
              {getLabel(booking.status)}
            </span>
          </section>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 14,
              marginBottom: 18,
            }}
          >
            {[
              {
                label: 'Total Amount',
                value: formatMoney(booking.totalAmountMinor, currency),
                icon: FileText,
              },
              {
                label: 'Amount Paid',
                value: formatMoney(paidAmount, currency),
                icon: CheckCircle2,
              },
              {
                label: 'Length of Stay',
                value: `${nights} night${nights === 1 ? '' : 's'}`,
                icon: CalendarDays,
              },
              {
                label: 'Rooms Reserved',
                value: String(booking.numberOfRooms),
                icon: BedDouble,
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
                      gap: 8,
                    }}
                  >
                    <span style={mutedStyle}>{item.label}</span>
                    <Icon size={17} color="var(--primary, #0d9488)" />
                  </div>
                  <div
                    style={{
                      fontSize: 22,
                      fontWeight: 750,
                      marginTop: 13,
                    }}
                  >
                    {item.value}
                  </div>
                </section>
              );
            })}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 18,
              alignItems: 'start',
            }}
          >
            <div style={{ display: 'grid', gap: 18 }}>
              <section style={cardStyle}>
                <h2 style={sectionTitle}>Guest Information</h2>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  <div
                    style={{
                      width: 46,
                      height: 46,
                      borderRadius: '50%',
                      background: 'var(--accent, rgba(20,184,166,.12))',
                      color: 'var(--primary, #0d9488)',
                      display: 'grid',
                      placeItems: 'center',
                    }}
                  >
                    <UserRound size={21} />
                  </div>
                  <div>
                    <div style={{ fontSize: 16, fontWeight: 750 }}>
                      {booking.user?.fullName || 'Guest'}
                    </div>
                    <div style={mutedStyle}>Booking customer</div>
                  </div>
                </div>

                <div style={{ display: 'grid', gap: 15 }}>
                  <DetailItem
                    label="Email address"
                    value={
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          overflowWrap: 'anywhere',
                        }}
                      >
                        <Mail size={14} color="var(--muted)" />
                        {booking.user?.email || 'Not provided'}
                      </span>
                    }
                  />
                  <DetailItem
                    label="Phone number"
                    value={
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                        }}
                      >
                        <Phone size={14} color="var(--muted)" />
                        {booking.user?.phone || 'Not provided'}
                      </span>
                    }
                  />
                </div>
              </section>

              <section style={cardStyle}>
                <h2 style={sectionTitle}>Stay Information</h2>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: 20,
                    marginBottom: 20,
                  }}
                >
                  <DetailItem
                    label="Check-in date"
                    value={
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                        }}
                      >
                        <CalendarDays size={14} color="var(--muted)" />
                        {formatDate(booking.checkInDate)}
                      </span>
                    }
                  />
                  <DetailItem
                    label="Check-out date"
                    value={
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 7,
                        }}
                      >
                        <CalendarDays size={14} color="var(--muted)" />
                        {formatDate(booking.checkOutDate)}
                      </span>
                    }
                  />
                  <DetailItem label="Adults" value={booking.adultCount} />
                  <DetailItem label="Children" value={booking.childCount} />
                  <DetailItem label="Number of rooms" value={booking.numberOfRooms} />
                  <DetailItem label="Room type" value={booking.roomType?.name || 'Not specified'} />
                </div>

                <div
                  style={{
                    borderTop: '1px solid var(--border)',
                    paddingTop: 15,
                  }}
                >
                  <DetailItem
                    label="Nightly rate"
                    value={formatMoney(booking.nightlyRateMinor, currency)}
                  />
                </div>
              </section>

              <section style={cardStyle}>
                <h2 style={sectionTitle}>
                  Physical Room Assignments ({booking.roomAssignments?.filter(
                    (assignment) => !assignment.releasedAt,
                  ).length ?? 0} active)
                </h2>

                {!booking.roomAssignments?.length ? (
                  <div style={{ color: 'var(--muted)', fontSize: 13, padding: '12px 0' }}>
                    No physical rooms have been assigned to this reservation yet.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {booking.roomAssignments.map((assignment) => {
                      const active = !assignment.releasedAt;
                      const roomStatus = getStatusStyle(assignment.room.status);

                      return (
                        <article
                          key={assignment.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 12,
                            flexWrap: 'wrap',
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: 13,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 750, fontSize: 14 }}>
                              Room {assignment.room.roomNumber}
                            </div>
                            <div style={{ ...mutedStyle, marginTop: 4 }}>
                              {active ? 'Current assignment' : 'Previous assignment'}
                            </div>
                          </div>

                          <span
                            style={{
                              borderRadius: 20,
                              padding: '5px 9px',
                              color: active ? roomStatus.color : '#475569',
                              background: active ? roomStatus.background : '#e2e8f0',
                              fontSize: 11,
                              fontWeight: 750,
                            }}
                          >
                            {active
                              ? getLabel(assignment.room.status)
                              : 'RELEASED'}
                          </span>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section style={cardStyle}>
                <h2 style={sectionTitle}>Special Requests</h2>
                <p
                  style={{
                    fontSize: 13,
                    lineHeight: 1.7,
                    color: booking.specialRequests ? 'var(--foreground)' : 'var(--muted)',
                    whiteSpace: 'pre-wrap',
                    margin: 0,
                  }}
                >
                  {booking.specialRequests || 'No special requests provided.'}
                </p>
              </section>

              {booking.cancellationReason && (
                <section
                  style={{
                    ...cardStyle,
                    borderColor: '#fecaca',
                  }}
                >
                  <h2 style={{ ...sectionTitle, color: '#b91c1c' }}>Cancellation Information</h2>
                  <p style={{ fontSize: 13, lineHeight: 1.7, margin: 0 }}>
                    {booking.cancellationReason}
                  </p>
                </section>
              )}
            </div>

            <div style={{ display: 'grid', gap: 18 }}>
              <section style={cardStyle}>
                <h2 style={sectionTitle}>Payment Summary</h2>

                <div style={{ display: 'grid', gap: 15 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <span style={mutedStyle}>Booking total</span>
                    <strong>{formatMoney(booking.totalAmountMinor, currency)}</strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                    }}
                  >
                    <span style={mutedStyle}>Recorded paid amount</span>
                    <strong style={{ color: '#047857' }}>
                      {formatMoney(paidAmount, currency)}
                    </strong>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 12,
                      borderTop: '1px solid var(--border)',
                      paddingTop: 14,
                    }}
                  >
                    <span style={{ fontWeight: 700 }}>Remaining amount</span>
                    <strong>
                      {formatMoney(
                        Math.max(0, (Number(booking.totalAmountMinor) || 0) - paidAmount),
                        currency,
                      )}
                    </strong>
                  </div>
                </div>

                <p
                  style={{
                    ...mutedStyle,
                    lineHeight: 1.6,
                    margin: '15px 0 0',
                  }}
                >
                  Payment totals are calculated from payment records marked Paid or Verified.
                </p>
              </section>

              <section style={cardStyle}>
                <h2 style={sectionTitle}>Payment Transactions ({payments.length})</h2>

                {payments.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '25px 10px',
                      color: 'var(--muted)',
                    }}
                  >
                    <CreditCard size={25} style={{ margin: '0 auto 10px' }} />
                    <div style={{ fontSize: 13, fontWeight: 650 }}>No payment records</div>
                    <p style={{ fontSize: 12 }}>
                      Payment transactions will appear here when recorded.
                    </p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 13 }}>
                    {payments.map((payment) => {
                      const style = getPaymentStyle(payment.status);

                      return (
                        <article
                          key={payment.id}
                          style={{
                            border: '1px solid var(--border)',
                            borderRadius: 10,
                            padding: 13,
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              gap: 10,
                              alignItems: 'center',
                              marginBottom: 10,
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 8,
                                fontWeight: 700,
                                fontSize: 13,
                              }}
                            >
                              <CreditCard size={15} color="var(--muted)" />
                              {formatMoney(payment.amountMinor, payment.currency || currency)}
                            </div>

                            <span
                              style={{
                                borderRadius: 20,
                                padding: '4px 8px',
                                color: style.color,
                                background: style.background,
                                fontSize: 10,
                                fontWeight: 750,
                              }}
                            >
                              {getLabel(payment.status)}
                            </span>
                          </div>

                          <div style={{ display: 'grid', gap: 6 }}>
                            <DetailItem label="Payment method" value={getLabel(payment.method)} />
                            <DetailItem
                              label="Transaction reference"
                              value={
                                payment.transactionReference || payment.reference || 'Not provided'
                              }
                            />
                            <DetailItem
                              label="Payment date"
                              value={formatDateTime(payment.paidAt || payment.createdAt)}
                            />
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              <section style={cardStyle}>
                <h2 style={sectionTitle}>Reservation Timeline</h2>

                <div style={{ display: 'grid', gap: 17 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 11,
                    }}
                  >
                    <Clock size={16} color="var(--primary, #0d9488)" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 650 }}>Reservation created</div>
                      <div style={{ ...mutedStyle, marginTop: 4 }}>
                        {formatDateTime(booking.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 11,
                    }}
                  >
                    <RefreshCw size={16} color="var(--muted)" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 650 }}>Last updated</div>
                      <div style={{ ...mutedStyle, marginTop: 4 }}>
                        {formatDateTime(booking.updatedAt)}
                      </div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 11,
                    }}
                  >
                    <MapPin size={16} color="var(--muted)" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 650 }}>Reservation status</div>
                      <div style={{ ...mutedStyle, marginTop: 4 }}>{getLabel(booking.status)}</div>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 11,
                    }}
                  >
                    <Users size={16} color="var(--muted)" />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 650 }}>Guest composition</div>
                      <div style={{ ...mutedStyle, marginTop: 4 }}>
                        {booking.adultCount} adults and {booking.childCount} children
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </>
      ) : null}
    </main>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  CreditCard,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';

interface HotelMembership {
  role: string;
  hotel: {
    id: string;
    name: string;
    slug: string;
  };
}

interface ProfileResponse {
  hotels?: HotelMembership[];
}

interface PaymentBooking {
  bookingReference: string;
  status: string;
  totalAmountMinor: number;
  currency: string;
}

interface PendingPayment {
  id: string;
  paymentReference: string;
  bookingId: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  instructions: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  booking: PaymentBooking;
}

function formatMoney(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function formatDate(value: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function readableValue(value: string) {
  return value
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function getErrorMessage(data: unknown, fallback: string) {
  if (
    typeof data === 'object' &&
    data !== null &&
    'message' in data &&
    typeof data.message === 'string'
  ) {
    return data.message;
  }

  return fallback;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        gap: 16,
        padding: '11px 0',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <span style={{ color: 'var(--muted)', fontSize: 13 }}>{label}</span>

      <strong
        style={{
          fontSize: 13,
          textAlign: 'right',
          overflowWrap: 'anywhere',
        }}
      >
        {value || '—'}
      </strong>
    </div>
  );
}

export default function PaymentVerificationPage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [hotelName, setHotelName] = useState('');

  const [payments, setPayments] = useState<PendingPayment[]>([]);
  const [search, setSearch] = useState('');

  const [selectedPayment, setSelectedPayment] = useState<PendingPayment | null>(null);

  const [paymentToVerify, setPaymentToVerify] = useState<PendingPayment | null>(null);

  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedHotel = useMemo(
    () => hotels.find((item) => item.hotel.id === hotelId),
    [hotels, hotelId],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      setInitializing(true);
      setError('');

      try {
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          cache: 'no-store',
        });

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Unable to load your hotel account.');
        }

        const profile = (await response.json()) as ProfileResponse;
        const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

        if (!active) return;

        setHotels(memberships);

        const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');

        const membership =
          memberships.find((item) => item.hotel.id === requestedHotelId) ?? memberships[0];

        if (membership) {
          setHotelId(membership.hotel.id);
          setHotelName(membership.hotel.name);
        }
      } catch (cause) {
        if (active) {
          setError(
            cause instanceof Error ? cause.message : 'Unable to initialize payment verification.',
          );
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const loadPayments = useCallback(async () => {
    if (!hotelId) return;

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}/payments/pending`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      const data: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load pending payments.'));
      }

      if (!Array.isArray(data)) {
        throw new Error('The payment service returned an unexpected response.');
      }

      setPayments(data as PendingPayment[]);
      setHotelName(selectedHotel?.hotel.name ?? hotelName);
      setSelectedPayment(null);
      setPaymentToVerify(null);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to retrieve pending payments.');
    } finally {
      setLoading(false);
    }
  }, [hotelId, hotelName, selectedHotel]);

  useEffect(() => {
    if (!hotelId || initializing) return;

    void loadPayments();
  }, [hotelId, initializing, loadPayments]);

  const filteredPayments = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return payments;

    return payments.filter((payment) =>
      [
        payment.paymentReference,
        payment.booking?.bookingReference,
        payment.method,
        payment.currency,
        payment.status,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [payments, search]);

  const totalPendingMinor = useMemo(
    () => filteredPayments.reduce((total, payment) => total + payment.amountMinor, 0),
    [filteredPayments],
  );

  const totalCurrency = useMemo(() => {
    const currencies = new Set(filteredPayments.map((payment) => payment.currency));

    return currencies.size === 1 ? [...currencies][0] : null;
  }, [filteredPayments]);

  function changeHotel(nextHotelId: string) {
    if (!nextHotelId || nextHotelId === hotelId) return;

    window.location.assign(
      `/hotel/payments/verification?hotelId=${encodeURIComponent(nextHotelId)}`,
    );
  }

  async function verifyPayment() {
    if (!paymentToVerify || !hotelId || verifying) return;

    const payment = paymentToVerify;

    setVerifying(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/payments/${encodeURIComponent(payment.paymentReference)}/verify`,
        {
          method: 'PATCH',
          headers: {
            Accept: 'application/json',
          },
          cache: 'no-store',
        },
      );

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      const data: unknown = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Payment verification failed.'));
      }

      setPayments((current) =>
        current.filter((item) => item.paymentReference !== payment.paymentReference),
      );

      setSelectedPayment(null);
      setPaymentToVerify(null);

      setSuccess(
        `Payment ${payment.paymentReference} was verified successfully. The backend confirmed its booking.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Unable to verify this payment.');
    } finally {
      setVerifying(false);
    }
  }

  if (initializing) {
    return (
      <div className="loading-screen">
        <LoaderCircle size={28} className="animate-spin" />
        <p>Loading payment verification...</p>
      </div>
    );
  }

  if (hotels.length === 0) {
    return (
      <section className="dashboard-card" style={{ padding: 32 }}>
        <AlertCircle size={28} />
        <h2>No hotel workspace available</h2>
        <p>Your account does not have an active hotel membership.</p>
      </section>
    );
  }

  return (
    <div>
      <div
        className="page-heading"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <span
            style={{
              color: 'var(--primary)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            HOTEL FINANCE
          </span>

          <h1>Payment Verification</h1>

          <p>Review payment records and verify funds received by your hotel.</p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={() => void loadPayments()}
          disabled={loading || verifying}
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {hotels.length > 1 && (
        <section
          className="dashboard-card"
          style={{
            padding: 16,
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <CreditCard size={20} />

          <div style={{ flex: 1 }}>
            <strong>{hotelName || 'Select hotel'}</strong>
            <p
              style={{
                margin: '4px 0 0',
                fontSize: 12,
                color: 'var(--muted)',
              }}
            >
              Current hotel workspace
            </p>
          </div>

          <select
            aria-label="Select hotel"
            value={hotelId}
            onChange={(event) => changeHotel(event.target.value)}
            style={{
              padding: 10,
              border: '1px solid var(--border)',
              borderRadius: 8,
              background: 'white',
              maxWidth: 240,
            }}
          >
            {hotels.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>
        </section>
      )}

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            padding: 14,
            marginBottom: 16,
            background: '#fff0ef',
            color: '#a12c2c',
            borderRadius: 10,
          }}
        >
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            display: 'flex',
            gap: 10,
            alignItems: 'center',
            padding: 14,
            marginBottom: 16,
            background: '#e8f5ee',
            color: '#187346',
            borderRadius: 10,
          }}
        >
          <CheckCircle2 size={18} />

          <span style={{ flex: 1 }}>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss success message"
            style={{
              border: 0,
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
            }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      <div
        className="dashboard-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          marginBottom: 20,
        }}
      >
        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Pending payments</span>

          <strong
            style={{
              display: 'block',
              fontSize: 28,
              marginTop: 8,
            }}
          >
            {payments.length}
          </strong>

          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Awaiting verification</span>
        </article>

        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            {totalCurrency ? `Filtered pending value (${totalCurrency})` : 'Filtered pending value'}
          </span>

          <strong
            style={{
              display: 'block',
              fontSize: 24,
              marginTop: 8,
            }}
          >
            {totalCurrency ? formatMoney(totalPendingMinor, totalCurrency) : 'Multiple currencies'}
          </strong>

          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            Based on current search results
          </span>
        </article>

        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Matching records</span>

          <strong
            style={{
              display: 'block',
              fontSize: 28,
              marginTop: 8,
            }}
          >
            {filteredPayments.length}
          </strong>

          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Search results</span>
        </article>
      </div>

      <section className="dashboard-card" style={{ padding: 20, marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            marginBottom: 12,
          }}
        >
          <Search size={18} />
          <h2 style={{ fontSize: 16, margin: 0 }}>Find a payment</h2>
        </div>

        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search payment reference, booking reference or method..."
          style={{
            width: '100%',
            padding: 12,
            border: '1px solid var(--border)',
            borderRadius: 9,
          }}
        />
      </section>

      <section className="dashboard-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div
          style={{
            padding: '18px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            borderBottom: '1px solid var(--border)',
          }}
        >
          <div>
            <h2 style={{ fontSize: 16, margin: 0 }}>Pending payment records</h2>

            <p
              style={{
                fontSize: 12,
                color: 'var(--muted)',
                margin: '5px 0 0',
              }}
            >
              Verify only after confirming that the hotel has received the funds.
            </p>
          </div>

          {loading && <LoaderCircle size={19} className="animate-spin" />}
        </div>

        {!loading && filteredPayments.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '48px 20px' }}>
            <CheckCircle2 size={34} style={{ color: '#187346', marginBottom: 12 }} />

            <h3 style={{ margin: '0 0 7px' }}>
              {payments.length === 0 ? 'No pending payments' : 'No matching payments'}
            </h3>

            <p style={{ color: 'var(--muted)', fontSize: 13 }}>
              {payments.length === 0
                ? 'All currently submitted payments have been processed.'
                : 'Try another payment reference or search term.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 760,
              }}
            >
              <thead>
                <tr style={{ background: 'var(--surface)' }}>
                  {['Payment reference', 'Booking', 'Method', 'Amount', 'Submitted', 'Action'].map(
                    (heading) => (
                      <th
                        key={heading}
                        style={{
                          padding: 13,
                          textAlign: 'left',
                          fontSize: 11,
                          color: 'var(--muted)',
                          borderBottom: '1px solid var(--border)',
                        }}
                      >
                        {heading}
                      </th>
                    ),
                  )}
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id}>
                    <td style={{ padding: 13, fontSize: 12 }}>
                      <strong>{payment.paymentReference}</strong>
                      <div
                        style={{
                          color: 'var(--muted)',
                          marginTop: 4,
                        }}
                      >
                        {readableValue(payment.status)}
                      </div>
                    </td>

                    <td style={{ padding: 13, fontSize: 12 }}>
                      {payment.booking?.bookingReference ?? '—'}
                    </td>

                    <td style={{ padding: 13, fontSize: 12 }}>{readableValue(payment.method)}</td>

                    <td
                      style={{
                        padding: 13,
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {formatMoney(payment.amountMinor, payment.currency)}
                    </td>

                    <td style={{ padding: 13, fontSize: 12 }}>{formatDate(payment.createdAt)}</td>

                    <td style={{ padding: 13 }}>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => setSelectedPayment(payment)}
                        style={{ whiteSpace: 'nowrap' }}
                      >
                        Review payment
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedPayment && (
        <section className="dashboard-card" style={{ padding: 22, marginTop: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
              marginBottom: 16,
            }}
          >
            <div>
              <span
                style={{
                  color: 'var(--primary)',
                  fontSize: 11,
                  fontWeight: 700,
                }}
              >
                PAYMENT REVIEW
              </span>

              <h2 style={{ fontSize: 19, margin: '5px 0' }}>{selectedPayment.paymentReference}</h2>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={() => {
                setSelectedPayment(null);
                setPaymentToVerify(null);
              }}
              disabled={verifying}
            >
              <X size={16} />
              Close
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 24,
            }}
          >
            <div>
              <DetailRow label="Payment reference" value={selectedPayment.paymentReference} />

              <DetailRow
                label="Booking reference"
                value={selectedPayment.booking?.bookingReference ?? '—'}
              />

              <DetailRow label="Payment method" value={readableValue(selectedPayment.method)} />

              <DetailRow label="Payment status" value={readableValue(selectedPayment.status)} />

              <DetailRow
                label="Booking status"
                value={readableValue(selectedPayment.booking?.status ?? 'UNKNOWN')}
              />
            </div>

            <div>
              <DetailRow
                label="Payment amount"
                value={formatMoney(selectedPayment.amountMinor, selectedPayment.currency)}
              />

              <DetailRow
                label="Booking total"
                value={formatMoney(
                  selectedPayment.booking?.totalAmountMinor ?? 0,
                  selectedPayment.booking?.currency ?? selectedPayment.currency,
                )}
              />

              <DetailRow label="Submitted" value={formatDate(selectedPayment.createdAt)} />

              <DetailRow label="Paid at" value={formatDate(selectedPayment.paidAt)} />

              <DetailRow label="Last updated" value={formatDate(selectedPayment.updatedAt)} />
            </div>
          </div>

          {selectedPayment.instructions && (
            <div
              style={{
                padding: 14,
                marginTop: 18,
                background: 'var(--surface)',
                borderRadius: 9,
              }}
            >
              <strong style={{ fontSize: 13 }}>Payment instructions</strong>

              <p
                style={{
                  margin: '7px 0 0',
                  fontSize: 13,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {selectedPayment.instructions}
              </p>
            </div>
          )}

          <div
            style={{
              marginTop: 20,
              padding: 15,
              border: '1px solid var(--border)',
              borderRadius: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 9,
                marginBottom: 8,
              }}
            >
              <ShieldCheck size={20} />
              <strong style={{ fontSize: 14 }}>Verification confirmation</strong>
            </div>

            <p
              style={{
                fontSize: 12,
                color: 'var(--muted)',
                lineHeight: 1.6,
                margin: '0 0 14px',
              }}
            >
              Only verify after independently confirming receipt of the payment. Successful
              verification marks the payment as PAID and confirms its booking in one backend
              transaction.
            </p>

            {paymentToVerify?.id === selectedPayment.id ? (
              <div>
                <p
                  role="alert"
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    marginBottom: 12,
                  }}
                >
                  Confirm that you have received{' '}
                  {formatMoney(selectedPayment.amountMinor, selectedPayment.currency)} for booking{' '}
                  {selectedPayment.booking?.bookingReference}.
                </p>

                <div
                  style={{
                    display: 'flex',
                    gap: 10,
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => void verifyPayment()}
                    disabled={verifying}
                    style={{
                      padding: '11px 16px',
                      border: 0,
                      borderRadius: 8,
                      background: '#187346',
                      color: 'white',
                      fontWeight: 700,
                      cursor: verifying ? 'wait' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    {verifying ? (
                      <LoaderCircle size={16} className="animate-spin" />
                    ) : (
                      <CheckCircle2 size={16} />
                    )}

                    {verifying ? 'Verifying...' : 'Confirm payment received'}
                  </button>

                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => setPaymentToVerify(null)}
                    disabled={verifying}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPaymentToVerify(selectedPayment)}
                disabled={verifying}
                style={{
                  padding: '11px 16px',
                  border: 0,
                  borderRadius: 8,
                  background: '#187346',
                  color: 'white',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <ShieldCheck size={16} />
                Verify this payment
              </button>
            )}
          </div>
        </section>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          marginTop: 16,
          color: 'var(--muted)',
          fontSize: 11,
        }}
      >
        <Clock3 size={14} />
        Payment records are refreshed from the backend. Verification cannot be undone from this
        page.
      </div>
    </div>
  );
}

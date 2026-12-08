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

function formatDate(value: string) {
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
      <strong style={{ fontSize: 13, textAlign: 'right', overflowWrap: 'anywhere' }}>
        {value || '—'}
      </strong>
    </div>
  );
}

export default function HotelPaymentsPage() {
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
    () => hotels.find((membership) => membership.hotel.id === hotelId),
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
          setError(cause instanceof Error ? cause.message : 'Unable to initialize payments.');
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
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      const data: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof data === 'object' &&
          data !== null &&
          'message' in data &&
          typeof data.message === 'string'
            ? data.message
            : 'Unable to load pending payments.';

        throw new Error(message);
      }

      if (!Array.isArray(data)) {
        throw new Error('The payment service returned an unexpected response.');
      }

      setPayments(data as PendingPayment[]);
      setHotelName(selectedHotel?.hotel.name ?? hotelName);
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

    return payments.filter((payment) => {
      return [
        payment.paymentReference,
        payment.booking?.bookingReference,
        payment.method,
        payment.currency,
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query));
    });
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

    window.location.assign(`/hotel/payments?hotelId=${encodeURIComponent(nextHotelId)}`);
  }

  async function verifyPayment() {
    if (!paymentToVerify || !hotelId || verifying) return;

    setVerifying(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/payments/${encodeURIComponent(paymentToVerify.paymentReference)}/verify`,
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

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Payment verification failed.');
      }

      setPayments((current) =>
        current.filter((payment) => payment.paymentReference !== paymentToVerify.paymentReference),
      );

      setSelectedPayment(null);
      setPaymentToVerify(null);
      setSuccess(
        `Payment ${paymentToVerify.paymentReference} was verified successfully. Its booking was confirmed by the backend.`,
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
        <LoaderCircle className="animate-spin" size={28} />
        <p>Loading hotel payments...</p>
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
          <span style={{ color: 'var(--primary)', fontSize: 12, fontWeight: 700 }}>
            HOTEL FINANCE
          </span>
          <h1>Payments</h1>
          <p>Review pending guest payments and verify received funds.</p>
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
        <div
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
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'var(--muted)' }}>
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
        </div>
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
          {error}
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
            style={{ border: 0, background: 'transparent', color: 'inherit' }}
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
          <strong style={{ display: 'block', fontSize: 28, marginTop: 8 }}>
            {payments.length}
          </strong>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Awaiting hotel verification</span>
        </article>

        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>
            {totalCurrency ? `Filtered pending value (${totalCurrency})` : 'Filtered pending value'}
          </span>
          <strong style={{ display: 'block', fontSize: 24, marginTop: 8 }}>
            {totalCurrency ? formatMoney(totalPendingMinor, totalCurrency) : 'Multiple currencies'}
          </strong>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>
            Based on current search results
          </span>
        </article>

        <article className="dashboard-card">
          <span style={{ color: 'var(--muted)', fontSize: 12 }}>Displayed records</span>
          <strong style={{ display: 'block', fontSize: 28, marginTop: 8 }}>
            {filteredPayments.length}
          </strong>
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>Matching pending payments</span>
        </article>
      </div>

      <section className="dashboard-card" style={{ padding: 20, marginBottom: 20 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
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
            <p style={{ fontSize: 12, color: 'var(--muted)', margin: '5px 0 0' }}>
              Verify a payment only after confirming that the hotel has received it.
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
                ? 'There are currently no payments waiting for verification.'
                : 'Try another search term.'}
            </p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 780,
                fontSize: 13,
              }}
            >
              <thead>
                <tr style={{ textAlign: 'left', background: 'var(--background)' }}>
                  {[
                    'Payment reference',
                    'Booking reference',
                    'Method',
                    'Amount',
                    'Created',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '13px 14px',
                        color: 'var(--muted)',
                        fontWeight: 600,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filteredPayments.map((payment) => (
                  <tr key={payment.id} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ padding: 14, fontWeight: 700 }}>{payment.paymentReference}</td>
                    <td style={{ padding: 14 }}>{payment.booking?.bookingReference ?? '—'}</td>
                    <td style={{ padding: 14, whiteSpace: 'nowrap' }}>
                      {readableValue(payment.method)}
                    </td>
                    <td style={{ padding: 14, fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {formatMoney(payment.amountMinor, payment.currency)}
                    </td>
                    <td style={{ padding: 14, whiteSpace: 'nowrap' }}>
                      {formatDate(payment.createdAt)}
                    </td>
                    <td style={{ padding: 14 }}>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 5,
                          padding: '5px 9px',
                          borderRadius: 20,
                          background: '#fff7e6',
                          color: '#a15c00',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        <Clock3 size={12} />
                        Pending
                      </span>
                    </td>
                    <td style={{ padding: 14 }}>
                      <div style={{ display: 'flex', gap: 7 }}>
                        <button
                          type="button"
                          className="secondary-button"
                          style={{ padding: '7px 9px' }}
                          onClick={() => setSelectedPayment(payment)}
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          className="primary-button"
                          style={{ padding: '7px 9px' }}
                          onClick={() => setPaymentToVerify(payment)}
                          disabled={verifying}
                        >
                          <ShieldCheck size={14} />
                          Verify
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selectedPayment && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedPayment(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(15, 28, 35, 0.48)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-detail-title"
            style={{
              background: 'white',
              width: 'min(480px, 100%)',
              height: '100%',
              overflowY: 'auto',
              padding: 24,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div>
                <span style={{ fontSize: 11, color: 'var(--primary)', fontWeight: 700 }}>
                  PAYMENT DETAILS
                </span>
                <h2 id="payment-detail-title" style={{ fontSize: 19, margin: '5px 0 0' }}>
                  {selectedPayment.paymentReference}
                </h2>
              </div>
              <button
                type="button"
                className="secondary-button"
                aria-label="Close payment details"
                onClick={() => setSelectedPayment(null)}
              >
                <X size={17} />
              </button>
            </div>

            <DetailRow label="Payment reference" value={selectedPayment.paymentReference} />
            <DetailRow
              label="Booking reference"
              value={selectedPayment.booking?.bookingReference ?? '—'}
            />
            <DetailRow label="Payment method" value={readableValue(selectedPayment.method)} />
            <DetailRow label="Payment status" value={readableValue(selectedPayment.status)} />
            <DetailRow
              label="Payment amount"
              value={formatMoney(selectedPayment.amountMinor, selectedPayment.currency)}
            />
            <DetailRow
              label="Booking total"
              value={
                selectedPayment.booking
                  ? formatMoney(
                      selectedPayment.booking.totalAmountMinor,
                      selectedPayment.booking.currency,
                    )
                  : '—'
              }
            />
            <DetailRow label="Booking status" value={selectedPayment.booking?.status ?? '—'} />
            <DetailRow label="Created at" value={formatDate(selectedPayment.createdAt)} />
            <DetailRow
              label="Instructions"
              value={selectedPayment.instructions || 'No additional instructions'}
            />

            <p style={{ fontSize: 12, color: 'var(--muted)', lineHeight: 1.6, marginTop: 20 }}>
              Verify only after checking the actual payment receipt or confirming payment directly
              with the hotel. Verification marks the payment as paid and confirms its pending
              booking.
            </p>

            <button
              type="button"
              className="primary-button"
              style={{ width: '100%', justifyContent: 'center', marginTop: 12 }}
              onClick={() => {
                setPaymentToVerify(selectedPayment);
                setSelectedPayment(null);
              }}
            >
              <ShieldCheck size={16} />
              Continue to verification
            </button>
          </aside>
        </div>
      )}

      {paymentToVerify && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !verifying) {
              setPaymentToVerify(null);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 110,
            background: 'rgba(15, 28, 35, 0.55)',
            display: 'grid',
            placeItems: 'center',
            padding: 20,
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="verify-payment-title"
            style={{
              background: 'white',
              borderRadius: 14,
              padding: 24,
              width: 'min(440px, 100%)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                display: 'grid',
                placeItems: 'center',
                background: '#e8f5ee',
                color: '#187346',
                marginBottom: 16,
              }}
            >
              <ShieldCheck size={23} />
            </div>

            <h2 id="verify-payment-title" style={{ margin: '0 0 9px', fontSize: 19 }}>
              Verify this payment?
            </h2>

            <p style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6 }}>
              You are about to verify payment <strong>{paymentToVerify.paymentReference}</strong>{' '}
              for booking <strong>{paymentToVerify.booking?.bookingReference}</strong>.
            </p>

            <div
              style={{
                padding: 14,
                background: 'var(--background)',
                borderRadius: 9,
                margin: '16px 0',
              }}
            >
              <DetailRow
                label="Amount"
                value={formatMoney(paymentToVerify.amountMinor, paymentToVerify.currency)}
              />
              <DetailRow label="Method" value={readableValue(paymentToVerify.method)} />
            </div>

            <p style={{ fontSize: 12, color: '#a15c00', lineHeight: 1.6 }}>
              Only continue if the hotel has actually received this payment. This action marks it as
              paid and confirms the associated pending booking.
            </p>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 9, marginTop: 20 }}>
              <button
                type="button"
                className="secondary-button"
                disabled={verifying}
                onClick={() => setPaymentToVerify(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-button"
                disabled={verifying}
                onClick={() => void verifyPayment()}
              >
                {verifying ? (
                  <>
                    <LoaderCircle size={15} className="animate-spin" />
                    Verifying...
                  </>
                ) : (
                  <>
                    <ShieldCheck size={15} />
                    Confirm verification
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

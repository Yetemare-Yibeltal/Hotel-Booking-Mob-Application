'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

type Refund = {
  id: string;
  amountMinor: number;
  currency: string;
  reason: string | null;
  status: string;
  reviewNotes: string | null;
  requestedAt: string;
  reviewedAt: string | null;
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
  updatedAt: string;
  booking: {
    id: string;
    bookingReference: string;
    status: string;
    checkInDate: string;
    checkOutDate: string;
    numberOfRooms: number;
    adultCount: number;
    childCount: number;
    totalAmountMinor: number;
    currency: string;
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
  };
  refunds: Refund[];
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'ETB',
  }).format(amountMinor / 100);
}

function formatDate(value: string | null) {
  if (!value) return '—';

  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatDateOnly(value: string) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
  }).format(new Date(value));
}

function statusClasses(status: string) {
  switch (status) {
    case 'PAID':
    case 'PROCESSED':
      return 'bg-green-100 text-green-800';
    case 'PENDING':
    case 'REQUESTED':
      return 'bg-yellow-100 text-yellow-800';
    case 'FAILED':
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'APPROVED':
      return 'bg-blue-100 text-blue-800';
    case 'CANCELLED':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusClasses(status)}`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white">
      <div className="border-b border-gray-200 px-5 py-4">
        <h2 className="font-semibold text-gray-900">{title}</h2>
      </div>
      <div className="space-y-4 p-5">{children}</div>
    </section>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <div className="mt-1 break-words text-sm font-medium text-gray-900">{value || '—'}</div>
    </div>
  );
}

export default function PlatformPaymentDetailPage() {
  const params = useParams<{ paymentId: string }>();
  const paymentId = params.paymentId;

  const [payment, setPayment] = useState<Payment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadPayment = useCallback(async () => {
    if (!paymentId) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/platform/payments/${encodeURIComponent(paymentId)}`, {
        method: 'GET',
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load payment details.');
      }

      setPayment(result as Payment);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
      setPayment(null);
    } finally {
      setLoading(false);
    }
  }, [paymentId]);

  useEffect(() => {
    void loadPayment();
  }, [loadPayment]);

  if (loading) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-500">Loading payment details...</p>
      </main>
    );
  }

  if (error || !payment) {
    return (
      <main className="space-y-4 p-6">
        <Link
          href="/platform/payments"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to payments
        </Link>

        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error || 'Payment not found.'}
        </div>

        <button
          type="button"
          onClick={() => void loadPayment()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
        >
          Try again
        </button>
      </main>
    );
  }

  const booking = payment.booking;
  const customer = booking.user;
  const hotel = booking.hotel;

  const refundedAmount = payment.refunds
    .filter((refund) => refund.status === 'PROCESSED')
    .reduce((total, refund) => total + refund.amountMinor, 0);

  return (
    <main className="space-y-6 p-6">
      <div>
        <Link
          href="/platform/payments"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to payments
        </Link>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-gray-500">Platform administration / Payments</p>
            <h1 className="mt-1 text-2xl font-bold text-gray-900">Payment details</h1>
            <p className="mt-1 text-sm text-gray-500">{payment.paymentReference}</p>
          </div>

          <StatusBadge status={payment.status} />
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Payment amount</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {formatMoney(payment.amountMinor, payment.currency)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Processed refunds</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {formatMoney(refundedAmount, payment.currency)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Refund records</p>
          <p className="mt-2 text-2xl font-bold text-gray-900">{payment.refunds.length}</p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section title="Payment information">
          <div className="grid gap-5 sm:grid-cols-2">
            <Detail label="Payment reference" value={payment.paymentReference} />
            <Detail label="Payment ID" value={payment.id} />
            <Detail label="Payment method" value={payment.method.replaceAll('_', ' ')} />
            <Detail label="Payment status" value={<StatusBadge status={payment.status} />} />
            <Detail label="Amount" value={formatMoney(payment.amountMinor, payment.currency)} />
            <Detail label="Currency" value={payment.currency} />
            <Detail label="Paid at" value={formatDate(payment.paidAt)} />
            <Detail label="Created at" value={formatDate(payment.createdAt)} />
            <Detail label="Last updated" value={formatDate(payment.updatedAt)} />
          </div>

          {payment.instructions && (
            <div className="rounded-lg bg-gray-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Payment instructions
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                {payment.instructions}
              </p>
            </div>
          )}
        </Section>

        <Section title="Booking information">
          <div className="grid gap-5 sm:grid-cols-2">
            <Detail
              label="Booking reference"
              value={
                <Link
                  href={`/platform/bookings/${booking.id}`}
                  className="text-blue-600 hover:text-blue-800"
                >
                  {booking.bookingReference}
                </Link>
              }
            />
            <Detail label="Booking status" value={<StatusBadge status={booking.status} />} />
            <Detail label="Check-in" value={formatDateOnly(booking.checkInDate)} />
            <Detail label="Check-out" value={formatDateOnly(booking.checkOutDate)} />
            <Detail label="Rooms" value={String(booking.numberOfRooms)} />
            <Detail
              label="Guests"
              value={`${booking.adultCount} adults, ${booking.childCount} children`}
            />
            <Detail
              label="Booking total"
              value={formatMoney(booking.totalAmountMinor, booking.currency)}
            />
          </div>
        </Section>

        <Section title="Customer information">
          <div className="grid gap-5 sm:grid-cols-2">
            <Detail label="Full name" value={customer.fullName} />
            <Detail label="Customer ID" value={customer.id} />
            <Detail label="Email" value={customer.email} />
            <Detail label="Phone" value={customer.phone || 'Not provided'} />
          </div>
        </Section>

        <Section title="Hotel information">
          <div className="grid gap-5 sm:grid-cols-2">
            <Detail label="Hotel name" value={hotel.name} />
            <Detail label="Hotel ID" value={hotel.id} />
            <Detail label="Hotel slug" value={hotel.slug} />
            <Detail label="Location" value={`${hotel.city}, ${hotel.country}`} />
          </div>
        </Section>
      </div>

      <Section title="Refund history">
        {payment.refunds.length === 0 ? (
          <p className="text-sm text-gray-500">
            No refund requests are associated with this payment.
          </p>
        ) : (
          <div className="space-y-4">
            {payment.refunds.map((refund) => (
              <div key={refund.id} className="rounded-lg border border-gray-200 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">
                      {formatMoney(refund.amountMinor, refund.currency)}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">Refund ID: {refund.id}</p>
                  </div>

                  <StatusBadge status={refund.status} />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <Detail label="Requested at" value={formatDate(refund.requestedAt)} />
                  <Detail label="Reviewed at" value={formatDate(refund.reviewedAt)} />
                  <Detail label="Processed at" value={formatDate(refund.processedAt)} />
                </div>

                {refund.reason && (
                  <div className="mt-4">
                    <Detail label="Reason" value={refund.reason} />
                  </div>
                )}

                {refund.reviewNotes && (
                  <div className="mt-4 rounded-lg bg-gray-50 p-3">
                    <Detail label="Review notes" value={refund.reviewNotes} />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>
    </main>
  );
}

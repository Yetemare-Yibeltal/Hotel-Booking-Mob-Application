'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';

type Refund = {
  id: string;
  amountMinor: number;
  currency: string;
  reason: string;
  status: string;
  reviewNotes?: string | null;
  requestedAt: string;
  reviewedAt?: string | null;
  processedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  hotel?: {
    id: string;
    name: string;
  };
  payment?: {
    id: string;
    paymentReference: string;
    amountMinor: number;
    currency: string;
    status: string;
    method: string;
    booking?: {
      id: string;
      bookingReference: string;
      checkInDate: string;
      checkOutDate: string;
      status: string;
      user?: {
        id: string;
        firstName?: string;
        lastName?: string;
        email?: string;
      };
      hotel?: {
        id: string;
        name: string;
      };
    };
  };
  requestedBy?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  reviewedBy?: {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | null;
};

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en', {
    style: 'currency',
    currency: currency || 'ETB',
  }).format(amountMinor / 100);
}

function formatDate(value?: string | null) {
  if (!value) return '—';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function fullName(person?: {
  firstName?: string;
  lastName?: string;
  email?: string;
} | null)  {
  if (!person) return '—';

  const name = [person.firstName, person.lastName].filter(Boolean).join(' ');

  return name || person.email || '—';
}

function statusClass(status: string) {
  switch (status) {
    case 'PROCESSED':
      return 'bg-green-100 text-green-800';
    case 'APPROVED':
      return 'bg-blue-100 text-blue-800';
    case 'REJECTED':
      return 'bg-red-100 text-red-800';
    case 'REQUESTED':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

function DetailItem({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-500">{label}</p>
      <p className="break-words text-sm font-medium text-gray-900">{value || '—'}</p>
    </div>
  );
}

export default function PlatformRefundDetailsPage() {
  const params = useParams<{ refundId: string }>();
  const refundId = params.refundId;

  const [refund, setRefund] = useState<Refund | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!refundId) return;

    let active = true;

    async function loadRefund() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/platform/refunds/${encodeURIComponent(refundId)}`, {
          cache: 'no-store',
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || 'Unable to load refund details.');
        }

        if (active) {
          setRefund(result.refund ?? result.data ?? result);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load refund details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadRefund();

    return () => {
      active = false;
    };
  }, [refundId]);

  if (loading) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-500">Loading refund details...</p>
      </main>
    );
  }

  if (error || !refund) {
    return (
      <main className="space-y-4 p-6">
        <Link
          href="/platform/refunds"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to refunds
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || 'Refund not found.'}
        </div>
      </main>
    );
  }

  const booking = refund.payment?.booking;
  const customer = booking?.user;

  return (
    <main className="space-y-6 p-6">
      <div>
        <Link
          href="/platform/refunds"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to refunds
        </Link>

        <div className="mt-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Refund Details</h1>
            <p className="mt-1 font-mono text-sm text-gray-500">{refund.id}</p>
          </div>

          <span
            className={`inline-flex w-fit rounded-full px-3 py-1.5 text-sm font-semibold ${statusClass(refund.status)}`}
          >
            {refund.status}
          </span>
        </div>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-6">
        <p className="text-sm text-gray-500">Refund amount</p>
        <p className="mt-2 text-3xl font-bold text-gray-900">
          {formatMoney(refund.amountMinor, refund.currency)}
        </p>
        <p className="mt-2 text-sm text-gray-500">Requested {formatDate(refund.requestedAt)}</p>
      </section>

      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900">Refund information</h2>

          <DetailItem label="Refund ID" value={refund.id} />
          <DetailItem label="Status" value={refund.status} />
          <DetailItem label="Amount" value={formatMoney(refund.amountMinor, refund.currency)} />
          <DetailItem label="Reason" value={refund.reason} />
          <DetailItem label="Review notes" value={refund.reviewNotes} />
        </div>

        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900">Request and review history</h2>

          <DetailItem label="Requested by" value={fullName(refund.requestedBy)} />
          <DetailItem label="Requester email" value={refund.requestedBy?.email} />
          <DetailItem label="Requested at" value={formatDate(refund.requestedAt)} />
          <DetailItem label="Reviewed by" value={fullName(refund.reviewedBy)} />
          <DetailItem label="Reviewed at" value={formatDate(refund.reviewedAt)} />
          <DetailItem label="Processed at" value={formatDate(refund.processedAt)} />
        </div>

        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900">Payment information</h2>

          <DetailItem label="Payment reference" value={refund.payment?.paymentReference} />
          <DetailItem label="Payment status" value={refund.payment?.status} />
          <DetailItem label="Payment method" value={refund.payment?.method} />
          <DetailItem
            label="Original payment amount"
            value={
              refund.payment
                ? formatMoney(refund.payment.amountMinor, refund.payment.currency)
                : '—'
            }
          />
        </div>

        <div className="space-y-5 rounded-xl border border-gray-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-gray-900">Booking and customer</h2>

          <DetailItem label="Booking reference" value={booking?.bookingReference} />
          <DetailItem label="Customer" value={fullName(customer)} />
          <DetailItem label="Customer email" value={customer?.email} />
          <DetailItem label="Hotel" value={refund.hotel?.name || booking?.hotel?.name} />
          <DetailItem label="Booking status" value={booking?.status} />
          <DetailItem label="Check-in" value={formatDate(booking?.checkInDate)} />
          <DetailItem label="Check-out" value={formatDate(booking?.checkOutDate)} />
        </div>
      </section>

      <p className="text-xs text-gray-400">Last updated: {formatDate(refund.updatedAt)}</p>
    </main>
  );
}

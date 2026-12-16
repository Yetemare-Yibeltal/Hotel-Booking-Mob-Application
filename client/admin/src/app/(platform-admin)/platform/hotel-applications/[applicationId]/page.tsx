'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

type Membership = {
  id: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
  };
};

type HotelApplication = {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  description: string | null;
  descriptionAm: string | null;
  status: string;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  checkInTime: string;
  checkOutTime: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  memberships: Membership[];
  counts: {
    staff: number;
    rooms: number;
    roomTypes: number;
    bookings: number;
    amenities: number;
    galleryImages: number;
  };
};

const statusStyles: Record<string, string> = {
  DRAFT: 'bg-slate-100 text-slate-700',
  PENDING_APPROVAL: 'bg-amber-100 text-amber-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
};

function formatStatus(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string | number | null | undefined;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 break-words text-sm font-medium text-slate-900">
        {value === null || value === undefined || value === '' ? 'Not provided' : value}
      </p>
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-5 py-4">
        <h2 className="font-semibold text-slate-900">{title}</h2>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export default function HotelApplicationDetailPage() {
  const params = useParams<{ applicationId: string }>();
  const applicationId = params.applicationId;

  const [application, setApplication] = useState<HotelApplication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [actionSuccess, setActionSuccess] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadApplication = useCallback(async () => {
    if (!applicationId) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `/api/platform/hotel-applications/${encodeURIComponent(applicationId)}`,
        { cache: 'no-store' },
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load this hotel application.');
      }

      setApplication(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  }, [applicationId]);

  useEffect(() => {
    void loadApplication();
  }, [loadApplication]);

  const decideApplication = async (decision: 'approve' | 'reject') => {
    if (!application || application.status !== 'PENDING_APPROVAL' || processing) {
      return;
    }

    const actionLabel = decision === 'approve' ? 'approve' : 'reject';

    const confirmed = window.confirm(
      `Are you sure you want to ${actionLabel} "${application.name}"?`,
    );

    if (!confirmed) return;

    setProcessing(true);
    setActionError('');
    setActionSuccess('');

    try {
      const response = await fetch(
        `/api/platform/hotel-applications/${encodeURIComponent(application.id)}/${decision}`,
        {
          method: 'PATCH',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      const result = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(result?.message || `Unable to ${actionLabel} this hotel application.`);
      }

      setActionSuccess(
        decision === 'approve'
          ? 'Hotel application approved successfully.'
          : 'Hotel application rejected successfully.',
      );

      await loadApplication();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'An unexpected error occurred.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading && !application) {
    return <div className="p-6 text-sm text-slate-500">Loading hotel application...</div>;
  }

  if (error || !application) {
    return (
      <div className="space-y-4 p-6">
        <Link
          href="/platform/hotel-applications"
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to applications
        </Link>

        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {error || 'Hotel application not found.'}
        </div>

        <button
          type="button"
          onClick={() => void loadApplication()}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Try again
        </button>
      </div>
    );
  }

  const owner = application.memberships.find((membership) => membership.role === 'HOTEL_OWNER');

  const location = [application.address, application.city, application.region, application.country]
    .filter(Boolean)
    .join(', ');

  const canDecide = application.status === 'PENDING_APPROVAL';

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Link
        href="/platform/hotel-applications"
        className="inline-flex text-sm font-medium text-blue-600 hover:text-blue-800"
      >
        ← Back to applications
      </Link>

      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div>
          <p className="text-sm text-slate-500">Platform administration / Hotel applications</p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">{application.name}</h1>
          {application.nameAm && (
            <p className="mt-1 text-sm text-slate-500">{application.nameAm}</p>
          )}
          <p className="mt-1 text-sm text-slate-500">Application ID: {application.id}</p>
        </div>

        <span
          className={`inline-flex w-fit rounded-full px-3 py-1.5 text-sm font-semibold ${
            statusStyles[application.status] ?? 'bg-slate-100 text-slate-700'
          }`}
        >
          {formatStatus(application.status)}
        </span>
      </div>

      {actionError && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
        >
          {actionError}
        </div>
      )}

      {actionSuccess && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800"
        >
          {actionSuccess}
        </div>
      )}

      {canDecide && (
        <Section
          title="Application decision"
          description="Review the submitted details before making a decision."
        >
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              disabled={processing}
              onClick={() => void decideApplication('approve')}
              className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {processing ? 'Processing...' : 'Approve application'}
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={() => void decideApplication('reject')}
              className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {processing ? 'Processing...' : 'Reject application'}
            </button>
          </div>
        </Section>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          { label: 'Staff memberships', value: application.counts.staff },
          { label: 'Rooms', value: application.counts.rooms },
          { label: 'Room types', value: application.counts.roomTypes },
          { label: 'Bookings', value: application.counts.bookings },
          { label: 'Amenities', value: application.counts.amenities },
          { label: 'Gallery images', value: application.counts.galleryImages },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      <Section
        title="Hotel information"
        description="Registration details provided for this hotel."
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <DetailItem label="Hotel name" value={application.name} />
          <DetailItem label="Amharic name" value={application.nameAm} />
          <DetailItem label="Hotel slug" value={application.slug} />
          <DetailItem label="Email" value={application.email} />
          <DetailItem label="Phone" value={application.phone} />
          <DetailItem label="Currency" value={application.currency} />
          <DetailItem label="Check-in time" value={application.checkInTime} />
          <DetailItem label="Check-out time" value={application.checkOutTime} />
          <DetailItem label="Country" value={application.country} />
        </div>

        <div className="mt-6 grid gap-6 border-t border-slate-100 pt-5 sm:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Description
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {application.description || 'No description provided.'}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Amharic description
            </p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
              {application.descriptionAm || 'No description provided.'}
            </p>
          </div>
        </div>
      </Section>

      <Section title="Location" description="Registered hotel address and coordinates.">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div className="sm:col-span-2">
            <DetailItem label="Full address" value={location} />
          </div>
          <DetailItem label="City" value={application.city} />
          <DetailItem label="Region" value={application.region} />
          <DetailItem label="Latitude" value={application.latitude} />
          <DetailItem label="Longitude" value={application.longitude} />
        </div>
      </Section>

      <Section
        title="Application owner"
        description="The hotel owner account associated with this registration."
      >
        {owner ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <DetailItem label="Full name" value={owner.user.fullName} />
            <DetailItem label="Email" value={owner.user.email} />
            <DetailItem label="Phone" value={owner.user.phone} />
            <DetailItem
              label="Account status"
              value={owner.user.isActive ? 'Active' : 'Inactive'}
            />
            <DetailItem label="Membership status" value={owner.isActive ? 'Active' : 'Inactive'} />
            <DetailItem label="Membership created" value={formatDate(owner.createdAt)} />
          </div>
        ) : (
          <p className="text-sm text-amber-700">
            No HOTEL_OWNER membership is associated with this hotel.
          </p>
        )}
      </Section>

      <Section
        title="Hotel memberships"
        description="Accounts currently associated with this hotel."
      >
        {application.memberships.length === 0 ? (
          <p className="text-sm text-slate-500">No hotel memberships found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Member</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Account</th>
                  <th className="px-4 py-3">Membership</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {application.memberships.map((membership) => (
                  <tr key={membership.id}>
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {membership.user.fullName}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{membership.user.email}</td>
                    <td className="px-4 py-3 text-slate-600">{formatStatus(membership.role)}</td>
                    <td className="px-4 py-3">
                      {membership.user.isActive ? 'Active' : 'Inactive'}
                    </td>
                    <td className="px-4 py-3">{membership.isActive ? 'Active' : 'Inactive'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Application timeline">
        <div className="grid gap-6 sm:grid-cols-2">
          <DetailItem label="Created" value={formatDate(application.createdAt)} />
          <DetailItem label="Last updated" value={formatDate(application.updatedAt)} />
        </div>
      </Section>
    </div>
  );
}

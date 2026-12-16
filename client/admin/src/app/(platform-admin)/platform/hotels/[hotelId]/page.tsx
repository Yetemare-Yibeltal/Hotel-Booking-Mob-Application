'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';

type HotelMembership = {
  id: string;
  role: string;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
  };
};

type HotelDetails = {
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
  counts: {
    staff: number;
    rooms: number;
    roomTypes: number;
    bookings: number;
    amenities: number;
    galleryImages: number;
    reviews: number;
  };
  memberships: HotelMembership[];
};

type ManageableStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';

function formatStatus(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function getAvailableStatusActions(status: string): ManageableStatus[] {
  switch (status) {
    case 'APPROVED':
      return ['ACTIVE'];
    case 'ACTIVE':
      return ['INACTIVE', 'SUSPENDED'];
    case 'INACTIVE':
      return ['ACTIVE', 'SUSPENDED'];
    case 'SUSPENDED':
      return ['ACTIVE', 'INACTIVE'];
    default:
      return [];
  }
}

export default function PlatformHotelDetailsPage() {
  const params = useParams<{ hotelId: string }>();
  const hotelId = params.hotelId;

  const [hotel, setHotel] = useState<HotelDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusError, setStatusError] = useState('');

  const loadHotel = useCallback(async () => {
    if (!hotelId) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/platform/hotels/${encodeURIComponent(hotelId)}`, {
        method: 'GET',
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load hotel details.');
      }

      setHotel(result as HotelDetails);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel details.');
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  useEffect(() => {
    void loadHotel();
  }, [loadHotel]);

  const updateHotelStatus = async (nextStatus: ManageableStatus) => {
    if (!hotel || statusUpdating) return;

    const confirmed = window.confirm(
      `Are you sure you want to change ${hotel.name} from ${formatStatus(hotel.status)} to ${formatStatus(nextStatus)}?`,
    );

    if (!confirmed) return;

    setStatusUpdating(true);
    setStatusMessage('');
    setStatusError('');

    try {
      const response = await fetch(`/api/platform/hotels/${encodeURIComponent(hotel.id)}/status`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const result = await response.json();

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(result.message || 'Unable to update hotel status.');
      }

      setStatusMessage(`Hotel status successfully changed to ${formatStatus(nextStatus)}.`);
      await loadHotel();
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Unable to update hotel status.');
    } finally {
      setStatusUpdating(false);
    }
  };

  if (loading && !hotel) {
    return (
      <main className="hotel-details">
        <p className="loading">Loading hotel details...</p>
        <style jsx>{`
          .loading {
            padding: 40px;
            color: #64748b;
            text-align: center;
          }
        `}</style>
      </main>
    );
  }

  if (error || !hotel) {
    return (
      <main className="hotel-details">
        <Link href="/platform/hotels" className="back-link">
          ← Back to hotels
        </Link>

        <div className="error-panel" role="alert">
          <h1>Unable to load hotel</h1>
          <p>{error || 'The requested hotel could not be found.'}</p>
          <button type="button" onClick={() => void loadHotel()}>
            Try again
          </button>
        </div>

        <style jsx>{`
          .hotel-details {
            padding: 24px;
          }

          .back-link {
            color: #1d4ed8;
            text-decoration: none;
          }

          .error-panel {
            margin-top: 24px;
            padding: 24px;
            border: 1px solid #fecaca;
            border-radius: 12px;
            background: #fef2f2;
            color: #991b1b;
          }

          .error-panel button {
            padding: 9px 14px;
            border: 0;
            border-radius: 7px;
            background: #172b4d;
            color: white;
            cursor: pointer;
          }
        `}</style>
      </main>
    );
  }

  const statistics = [
    { label: 'Staff members', value: hotel.counts.staff },
    { label: 'Rooms', value: hotel.counts.rooms },
    { label: 'Room types', value: hotel.counts.roomTypes },
    { label: 'Bookings', value: hotel.counts.bookings },
    { label: 'Amenities', value: hotel.counts.amenities },
    { label: 'Gallery images', value: hotel.counts.galleryImages },
    { label: 'Reviews', value: hotel.counts.reviews },
  ];

  const availableStatusActions = getAvailableStatusActions(hotel.status);

  return (
    <main className="hotel-details">
      <div className="breadcrumbs">
        <Link href="/platform/overview">Platform</Link>
        <span>/</span>
        <Link href="/platform/hotels">Hotels</Link>
        <span>/</span>
        <span>{hotel.name}</span>
      </div>

      <header className="page-header">
        <div>
          <p className="eyebrow">HOTEL PROFILE</p>
          <h1>{hotel.name}</h1>
          {hotel.nameAm && <p className="amharic-name">{hotel.nameAm}</p>}
          <p className="slug">/{hotel.slug}</p>
        </div>

        <div className="header-actions">
          <span className={`status status-${hotel.status.toLowerCase().replaceAll('_', '-')}`}>
            {formatStatus(hotel.status)}
          </span>
          <button type="button" onClick={() => void loadHotel()} disabled={loading}>
            {loading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>
      </header>

      <section className="panel status-panel">
        <div className="panel-heading">
          <div>
            <h2>Hotel status management</h2>
            <p>Control this hotel's operational availability on the platform.</p>
          </div>
          <span className={`status status-${hotel.status.toLowerCase().replaceAll('_', '-')}`}>
            {formatStatus(hotel.status)}
          </span>
        </div>

        <div className="status-controls">
          {availableStatusActions.length > 0 ? (
            availableStatusActions.map((nextStatus) => (
              <button
                key={nextStatus}
                type="button"
                className={`status-action status-action-${nextStatus.toLowerCase()}`}
                onClick={() => void updateHotelStatus(nextStatus)}
                disabled={statusUpdating}
              >
                {statusUpdating
                  ? 'Updating...'
                  : nextStatus === 'ACTIVE'
                    ? 'Activate hotel'
                    : nextStatus === 'INACTIVE'
                      ? 'Deactivate hotel'
                      : 'Suspend hotel'}
              </button>
            ))
          ) : (
            <p className="status-note">
              This hotel cannot be changed through operational status management.
              {hotel.status === 'PENDING_APPROVAL' && ' Review its application before activation.'}
            </p>
          )}
        </div>

        {statusMessage && (
          <p className="status-feedback success" role="status">
            {statusMessage}
          </p>
        )}

        {statusError && (
          <p className="status-feedback failure" role="alert">
            {statusError}
          </p>
        )}
      </section>

      <section className="statistics-grid">
        {statistics.map((item) => (
          <article className="stat-card" key={item.label}>
            <span>{item.label}</span>
            <strong>{item.value}</strong>
          </article>
        ))}
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <h2>Hotel information</h2>
          </div>

          <dl className="details-grid">
            <div>
              <dt>Hotel name</dt>
              <dd>{hotel.name}</dd>
            </div>
            <div>
              <dt>Hotel slug</dt>
              <dd>{hotel.slug}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{hotel.email || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{hotel.phone || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Address</dt>
              <dd>{hotel.address || 'Not provided'}</dd>
            </div>
            <div>
              <dt>City</dt>
              <dd>{hotel.city || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Region</dt>
              <dd>{hotel.region || 'Not provided'}</dd>
            </div>
            <div>
              <dt>Country</dt>
              <dd>{hotel.country}</dd>
            </div>
            <div>
              <dt>Currency</dt>
              <dd>{hotel.currency}</dd>
            </div>
            <div>
              <dt>Check-in time</dt>
              <dd>{hotel.checkInTime}</dd>
            </div>
            <div>
              <dt>Check-out time</dt>
              <dd>{hotel.checkOutTime}</dd>
            </div>
            <div>
              <dt>Coordinates</dt>
              <dd>
                {hotel.latitude !== null && hotel.longitude !== null
                  ? `${hotel.latitude}, ${hotel.longitude}`
                  : 'Not provided'}
              </dd>
            </div>
          </dl>

          <div className="description">
            <h3>Description</h3>
            <p>{hotel.description || 'No description provided.'}</p>
            {hotel.descriptionAm && <p>{hotel.descriptionAm}</p>}
          </div>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <h2>Platform record</h2>
          </div>

          <dl className="record-list">
            <div>
              <dt>Hotel ID</dt>
              <dd className="identifier">{hotel.id}</dd>
            </div>
            <div>
              <dt>Created</dt>
              <dd>{formatDate(hotel.createdAt)}</dd>
            </div>
            <div>
              <dt>Last updated</dt>
              <dd>{formatDate(hotel.updatedAt)}</dd>
            </div>
          </dl>
        </article>
      </section>

      <section className="panel staff-panel">
        <div className="panel-heading">
          <div>
            <h2>Active staff memberships</h2>
            <p>Staff accounts currently connected to this hotel.</p>
          </div>
          <span className="staff-count">{hotel.memberships.length} active</span>
        </div>

        {hotel.memberships.length === 0 ? (
          <p className="empty-state">No active staff memberships were found.</p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Hotel role</th>
                  <th>Account status</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {hotel.memberships.map((membership) => (
                  <tr key={membership.id}>
                    <td className="staff-name">{membership.user.fullName}</td>
                    <td>{membership.user.email}</td>
                    <td>{membership.user.phone || '—'}</td>
                    <td>{formatStatus(membership.role)}</td>
                    <td>
                      <span
                        className={membership.user.isActive ? 'account-active' : 'account-inactive'}
                      >
                        {membership.user.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td>{formatDate(membership.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <style jsx>{`
        .hotel-details {
          display: flex;
          flex-direction: column;
          gap: 22px;
          color: #172033;
        }

        .breadcrumbs {
          display: flex;
          flex-wrap: wrap;
          gap: 9px;
          color: #94a3b8;
          font-size: 13px;
        }

        .breadcrumbs a {
          color: #1d4ed8;
          text-decoration: none;
        }

        .page-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
        }

        .eyebrow {
          margin: 0 0 8px;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1px;
        }

        h1 {
          margin: 0;
          font-size: 29px;
        }

        .amharic-name {
          margin: 6px 0 0;
          color: #475569;
        }

        .slug {
          margin: 6px 0 0;
          color: #94a3b8;
          font-size: 12px;
        }

        .header-actions {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 10px;
        }

        .header-actions button {
          padding: 9px 14px;
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          background: white;
          color: #334155;
          cursor: pointer;
        }

        .header-actions button:disabled {
          opacity: 0.5;
        }

        .status {
          padding: 6px 11px;
          border-radius: 20px;
          background: #f1f5f9;
          color: #475569;
          font-size: 12px;
          font-weight: 700;
        }

        .status-active,
        .status-approved {
          background: #dcfce7;
          color: #166534;
        }

        .status-pending-approval {
          background: #fef3c7;
          color: #92400e;
        }

        .status-rejected,
        .status-suspended {
          background: #fee2e2;
          color: #991b1b;
        }

        .statistics-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(145px, 1fr));
          gap: 13px;
        }

        .stat-card,
        .panel {
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: white;
        }

        .stat-card {
          display: flex;
          flex-direction: column;
          gap: 10px;
          padding: 18px;
        }

        .stat-card span {
          color: #64748b;
          font-size: 12px;
        }

        .stat-card strong {
          font-size: 25px;
        }

        .status-controls {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;
          padding: 18px 20px;
        }

        .status-action {
          padding: 10px 15px;
          border: 0;
          border-radius: 8px;
          color: white;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }

        .status-action-active {
          background: #15803d;
        }

        .status-action-inactive {
          background: #475569;
        }

        .status-action-suspended {
          background: #b91c1c;
        }

        .status-action:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .status-note {
          margin: 0;
          color: #64748b;
          font-size: 13px;
        }

        .status-feedback {
          margin: 0 20px 18px;
          padding: 11px 13px;
          border-radius: 8px;
          font-size: 13px;
        }

        .success {
          background: #dcfce7;
          color: #166534;
        }

        .failure {
          background: #fee2e2;
          color: #991b1b;
        }

        .content-grid {
          display: grid;
          grid-template-columns: minmax(0, 1.6fr) minmax(260px, 1fr);
          align-items: start;
          gap: 16px;
        }

        .panel-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 18px 20px;
          border-bottom: 1px solid #edf0f4;
        }

        .panel-heading h2 {
          margin: 0;
          font-size: 16px;
        }

        .panel-heading p {
          margin: 6px 0 0;
          color: #64748b;
          font-size: 12px;
        }

        .details-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 20px;
          padding: 20px;
          margin: 0;
        }

        dt {
          margin-bottom: 6px;
          color: #64748b;
          font-size: 11px;
          font-weight: 600;
        }

        dd {
          margin: 0;
          overflow-wrap: anywhere;
          color: #172033;
          font-size: 13px;
          font-weight: 550;
        }

        .description {
          padding: 0 20px 20px;
        }

        .description h3 {
          margin: 0 0 8px;
          font-size: 13px;
        }

        .description p {
          color: #475569;
          font-size: 13px;
          line-height: 1.6;
        }

        .record-list {
          display: flex;
          flex-direction: column;
          gap: 20px;
          padding: 20px;
          margin: 0;
        }

        .identifier {
          font-size: 11px;
        }

        .staff-panel {
          overflow: hidden;
        }

        .staff-count {
          padding: 6px 10px;
          border-radius: 20px;
          background: #dcfce7;
          color: #166534;
          font-size: 11px;
          font-weight: 700;
        }

        .table-scroll {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          text-align: left;
          white-space: nowrap;
        }

        th,
        td {
          padding: 13px 16px;
          border-bottom: 1px solid #edf0f4;
          font-size: 12px;
        }

        th {
          background: #f8fafc;
          color: #64748b;
          font-size: 10px;
          text-transform: uppercase;
        }

        td {
          color: #334155;
        }

        .staff-name {
          font-weight: 650;
          color: #172033;
        }

        .account-active {
          color: #15803d;
          font-weight: 650;
        }

        .account-inactive {
          color: #b91c1c;
          font-weight: 650;
        }

        .empty-state {
          padding: 30px 20px;
          color: #64748b;
          font-size: 13px;
        }

        @media (max-width: 850px) {
          .content-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 600px) {
          .page-header {
            align-items: flex-start;
            flex-direction: column;
          }

          .details-grid {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}

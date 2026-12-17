'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';

type HotelStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'ACTIVE'
  | 'INACTIVE';

type Hotel = {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  status: HotelStatus;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string;
  phone: string | null;
  email: string | null;
  currency: string;
  createdAt: string;
  updatedAt: string;
  counts: {
    staff: number;
    rooms: number;
    roomTypes: number;
    bookings: number;
  };
};

type HotelsResponse = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  items: Hotel[];
};

const REQUEST_TIMEOUT_MS = 15000;

const statuses: Array<{ value: string; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'DRAFT', label: 'Draft' },
  { value: 'PENDING_APPROVAL', label: 'Pending approval' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'ACTIVE', label: 'Active' },
  { value: 'INACTIVE', label: 'Inactive' },
  { value: 'SUSPENDED', label: 'Suspended' },
  { value: 'REJECTED', label: 'Rejected' },
];

function formatStatus(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return '—';
  }

  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

function statusClass(status: HotelStatus) {
  return `status status-${status.toLowerCase().replaceAll('_', '-')}`;
}

export default function PlatformHotelsPage() {
  const [data, setData] = useState<HotelsResponse | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const requestIdRef = useRef(0);

  const loadHotels = useCallback(
    async (externalSignal?: AbortSignal) => {
      const requestId = ++requestIdRef.current;
      const controller = new AbortController();
      let timedOut = false;

      const abortFromExternalSignal = () => {
        controller.abort();
      };

      if (externalSignal?.aborted) {
        controller.abort();
      } else {
        externalSignal?.addEventListener('abort', abortFromExternalSignal);
      }

      const timeoutId = window.setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, REQUEST_TIMEOUT_MS);

      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '20',
        });

        if (search.trim()) {
          params.set('q', search.trim());
        }

        if (status) {
          params.set('status', status);
        }

        const response = await fetch(`/api/platform/hotels?${params.toString()}`, {
          method: 'GET',
          cache: 'no-store',
          signal: controller.signal,
        });

        if (requestId !== requestIdRef.current) {
          return;
        }

        if (response.status === 401) {
          window.location.href = '/login';
          return;
        }

        let result: unknown;

        try {
          result = await response.json();
        } catch {
          throw new Error('The server returned an invalid response.');
        }

        if (!response.ok) {
          const message =
            typeof result === 'object' && result !== null && 'message' in result
              ? (result as { message?: string | string[] }).message
              : undefined;

          throw new Error(
            Array.isArray(message)
              ? message.join(', ')
              : message || `Unable to load hotels. Server returned ${response.status}.`,
          );
        }

        if (
          typeof result !== 'object' ||
          result === null ||
          !('items' in result) ||
          !Array.isArray(result.items) ||
          !('total' in result) ||
          typeof result.total !== 'number'
        ) {
          throw new Error('The server returned an unexpected hotel directory format.');
        }

        if (requestId === requestIdRef.current) {
          setData(result as HotelsResponse);
        }
      } catch (err) {
        if (requestId !== requestIdRef.current) {
          return;
        }

        if (externalSignal?.aborted) {
          return;
        }

        if (timedOut) {
          setError('The hotel request took too long. Please check your connection and try again.');
        } else if (err instanceof Error && err.name === 'AbortError') {
          setError('The hotel request was interrupted. Please try again.');
        } else {
          setError(
            err instanceof Error
              ? err.message
              : 'An unexpected error occurred while loading hotels.',
          );
        }
      } finally {
        window.clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', abortFromExternalSignal);

        if (requestId === requestIdRef.current && !externalSignal?.aborted) {
          setLoading(false);
        }
      }
    },
    [page, search, status],
  );

  useEffect(() => {
    const controller = new AbortController();

    void loadHotels(controller.signal);

    return () => {
      controller.abort();
    };
  }, [loadHotels]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function changeStatus(value: string) {
    setStatus(value);
    setPage(1);
  }

  const totalPages = Math.max(data?.totalPages ?? 1, 1);

  return (
    <main className="platform-hotels">
      <header className="page-header">
        <div>
          <p className="eyebrow">PLATFORM MANAGEMENT</p>
          <h1>Hotels</h1>
          <p className="subtitle">Manage and monitor every hotel registered on the platform.</p>
        </div>

        <button
          type="button"
          className="refresh-button"
          onClick={() => void loadHotels()}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : '↻ Refresh'}
        </button>
      </header>

      <section className="summary-card">
        <div>
          <span className="summary-label">Registered hotels</span>
          <strong>{data ? data.total : loading ? 'Loading...' : '—'}</strong>
        </div>
        <p>Hotels matching the current search and status filters.</p>
      </section>

      <section className="filter-panel">
        <form onSubmit={submitSearch} className="search-form">
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search hotel name, slug, city, or email..."
            aria-label="Search hotels"
          />
          <button type="submit">Search</button>
        </form>

        <label className="status-filter">
          <span>Status</span>
          <select value={status} onChange={(event) => changeStatus(event.target.value)}>
            {statuses.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      {error && (
        <div className="error-message" role="alert">
          <span>{error}</span>
          <button type="button" onClick={() => void loadHotels()}>
            Try again
          </button>
        </div>
      )}

      {loading && data && (
        <p className="loading-indicator" role="status">
          Updating hotel directory...
        </p>
      )}

      <section className="table-panel">
        <div className="table-heading">
          <div>
            <h2>Hotel directory</h2>
            <p>
              {data
                ? `${data.total} hotel${data.total === 1 ? '' : 's'} found`
                : loading
                  ? 'Loading hotel information...'
                  : 'Hotel information is unavailable'}
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Hotel</th>
                <th>Location</th>
                <th>Status</th>
                <th>Rooms</th>
                <th>Bookings</th>
                <th>Staff</th>
                <th>Created</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading && !data ? (
                <tr>
                  <td colSpan={8} className="empty-state" role="status">
                    Loading hotels...
                  </td>
                </tr>
              ) : data?.items.length ? (
                data.items.map((hotel) => (
                  <tr key={hotel.id}>
                    <td>
                      <div className="hotel-name">{hotel.name}</div>
                      <div className="hotel-slug">/{hotel.slug}</div>
                    </td>
                    <td>
                      <div>{hotel.city || '—'}</div>
                      <div className="muted">{hotel.region || hotel.country}</div>
                    </td>
                    <td>
                      <span className={statusClass(hotel.status)}>
                        {formatStatus(hotel.status)}
                      </span>
                    </td>
                    <td>{hotel.counts.rooms}</td>
                    <td>{hotel.counts.bookings}</td>
                    <td>{hotel.counts.staff}</td>
                    <td>{formatDate(hotel.createdAt)}</td>
                    <td>
                      <Link href={`/platform/hotels/${hotel.id}`} className="details-link">
                        View details →
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="empty-state">
                    {error
                      ? 'Hotel information could not be loaded. Try again.'
                      : 'No hotels found. Try changing your search or filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <footer className="pagination">
          <span>
            Page {data?.page ?? page} of {totalPages}
          </span>

          <div>
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={loading || page <= 1}
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(data?.totalPages ?? current, current + 1))
              }
              disabled={loading || !data || page >= data.totalPages || data.totalPages === 0}
            >
              Next
            </button>
          </div>
        </footer>
      </section>

      <style jsx>{`
        .platform-hotels {
          display: flex;
          flex-direction: column;
          gap: 24px;
          color: var(--foreground, #172033);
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
          letter-spacing: 1.2px;
        }

        h1 {
          margin: 0;
          font-size: 30px;
          font-weight: 750;
        }

        .subtitle {
          margin: 8px 0 0;
          color: #64748b;
          font-size: 14px;
        }

        button,
        input,
        select {
          font: inherit;
        }

        button {
          cursor: pointer;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }

        .refresh-button {
          padding: 10px 16px;
          border: 1px solid #dbe2ea;
          border-radius: 9px;
          background: white;
          color: #334155;
          font-weight: 600;
        }

        .summary-card {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 20px 24px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: white;
        }

        .summary-card > div {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }

        .summary-label {
          color: #64748b;
          font-size: 13px;
        }

        .summary-card strong {
          font-size: 28px;
        }

        .summary-card p {
          color: #64748b;
          font-size: 13px;
        }

        .filter-panel {
          display: flex;
          align-items: end;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 14px;
        }

        .search-form {
          display: flex;
          flex: 1;
          min-width: 260px;
          gap: 8px;
        }

        input,
        select {
          min-height: 42px;
          padding: 9px 12px;
          border: 1px solid #dbe2ea;
          border-radius: 8px;
          background: white;
          color: #172033;
        }

        .search-form input {
          flex: 1;
          min-width: 0;
        }

        .search-form button {
          padding: 0 20px;
          border: 0;
          border-radius: 8px;
          background: #172b4d;
          color: white;
          font-weight: 600;
        }

        .status-filter {
          display: flex;
          flex-direction: column;
          gap: 6px;
          min-width: 190px;
          color: #64748b;
          font-size: 12px;
          font-weight: 600;
        }

        .table-panel {
          overflow: hidden;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: white;
        }

        .table-heading {
          padding: 20px 22px;
          border-bottom: 1px solid #e2e8f0;
        }

        .table-heading h2 {
          margin: 0;
          font-size: 17px;
        }

        .table-heading p {
          margin: 6px 0 0;
          color: #64748b;
          font-size: 13px;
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
          padding: 14px 16px;
          border-bottom: 1px solid #edf0f4;
          font-size: 13px;
        }

        th {
          background: #f8fafc;
          color: #64748b;
          font-size: 11px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        td {
          color: #334155;
        }

        .hotel-name {
          color: #172033;
          font-weight: 650;
        }

        .hotel-slug,
        .muted {
          margin-top: 4px;
          color: #94a3b8;
          font-size: 11px;
        }

        .status {
          display: inline-flex;
          padding: 5px 9px;
          border-radius: 20px;
          background: #f1f5f9;
          color: #475569;
          font-size: 11px;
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

        .status-draft {
          background: #e2e8f0;
          color: #475569;
        }

        .status-inactive {
          background: #f1f5f9;
          color: #64748b;
        }

        .details-link {
          color: #1d4ed8;
          font-weight: 650;
          text-decoration: none;
        }

        .details-link:hover {
          text-decoration: underline;
        }

        .empty-state {
          padding: 44px 16px;
          color: #64748b;
          text-align: center;
        }

        .error-message {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px;
          border: 1px solid #fecaca;
          border-radius: 9px;
          background: #fef2f2;
          color: #991b1b;
          font-size: 13px;
        }

        .error-message button {
          border: 0;
          background: transparent;
          color: #991b1b;
          font-weight: 700;
        }

        .loading-indicator {
          margin: -12px 0;
          color: #64748b;
          font-size: 12px;
        }

        .pagination {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 16px 20px;
          color: #64748b;
          font-size: 13px;
        }

        .pagination > div {
          display: flex;
          gap: 8px;
        }

        .pagination button {
          padding: 8px 13px;
          border: 1px solid #dbe2ea;
          border-radius: 7px;
          background: white;
          color: #334155;
          font-weight: 600;
        }

        @media (max-width: 640px) {
          .page-header,
          .summary-card {
            align-items: flex-start;
            flex-direction: column;
          }

          .search-form {
            min-width: 100%;
          }

          .status-filter {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}

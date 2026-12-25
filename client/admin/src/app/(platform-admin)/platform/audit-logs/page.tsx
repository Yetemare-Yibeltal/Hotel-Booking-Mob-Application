'use client';

import { useCallback, useEffect, useState } from 'react';

type AuditLog = {
  id: string;
  actorUserId: string | null;
  hotelId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

type AuditLogResponse = {
  items: AuditLog[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function formatAction(action: string) {
  return action
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export default function PlatformAuditLogsPage() {
  const [data, setData] = useState<AuditLogResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadAuditLogs = useCallback(async () => {
    try {
      setError('');

      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      const response = await fetch(`/api/platform/audit-logs?${params.toString()}`, {
        cache: 'no-store',
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to load audit logs.');
      }

      setData(result as AuditLogResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load audit logs.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page]);

  useEffect(() => {
    void loadAuditLogs();
  }, [loadAuditLogs]);

  const refresh = () => {
    setRefreshing(true);
    void loadAuditLogs();
  };

  return (
    <main className="page">
      <div className="header">
        <div>
          <div className="eyebrow">PLATFORM MANAGEMENT</div>
          <h1>Audit Logs</h1>
          <p>Review administrative activity and changes recorded across the platform.</p>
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
          <span>Total audit events</span>
          <strong>{data ? data.total.toLocaleString() : '—'}</strong>
          <small>Recorded events</small>
        </div>

        <div className="summary-card">
          <span>Current page</span>
          <strong>{data?.page ?? '—'}</strong>
          <small>{data ? `${data.totalPages} total pages` : 'Loading'}</small>
        </div>

        <div className="summary-card">
          <span>Events displayed</span>
          <strong>{data?.items.length ?? '—'}</strong>
          <small>Events on this page</small>
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      <section className="filters">
        <div>
          <strong>Administrative activity</strong>
          <p>Most recent events appear first.</p>
        </div>
      </section>

      <section className="table-container">
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Actor ID</th>
                <th>Entity</th>
                <th>Hotel ID</th>
                <th>Date and time</th>
                <th>Details</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6}>Loading audit logs...</td>
                </tr>
              ) : data?.items.length ? (
                data.items.map((log) => (
                  <>
                    <tr key={log.id}>
                      <td>
                        <strong>{formatAction(log.action)}</strong>
                      </td>
                      <td className="text-xs">{log.actorUserId ?? 'System'}</td>
                      <td>
                        <div>{log.entityType}</div>
                        <small>{log.entityId ?? 'No entity ID'}</small>
                      </td>
                      <td className="text-xs">{log.hotelId ?? 'Platform-wide'}</td>
                      <td>{formatDate(log.createdAt)}</td>
                      <td>
                        <button
                          type="button"
                          className="text-blue-700 hover:underline"
                          onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
                        >
                          {expandedId === log.id ? 'Hide' : 'View'}
                        </button>
                      </td>
                    </tr>

                    {expandedId === log.id && (
                      <tr key={`${log.id}-details`}>
                        <td colSpan={6}>
                          <div className="rounded-lg bg-gray-50 p-4">
                            <strong className="text-sm">Event metadata</strong>
                            <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-xs">
                              {JSON.stringify(log.metadata ?? {}, null, 2)}
                            </pre>
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                ))
              ) : (
                <tr>
                  <td colSpan={6}>No audit events have been recorded yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-gray-500">
          {data ? `Page ${data.page} of ${data.totalPages}` : 'Audit log pagination'}
        </p>

        <div className="flex gap-2">
          <button
            type="button"
            className="refresh"
            disabled={loading || page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>

          <button
            type="button"
            className="refresh"
            disabled={loading || !data || page >= data.totalPages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </div>
      </div>
    </main>
  );
}

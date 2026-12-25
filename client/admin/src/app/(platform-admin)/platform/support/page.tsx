'use client';

import { useCallback, useEffect, useState } from 'react';

type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'WAITING_ON_CUSTOMER' | 'RESOLVED' | 'CLOSED';

type TicketPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

type SupportMessage = {
  id: string;
  body: string;
  senderUserId: string;
  isInternal: boolean;
  createdAt: string;
};

type SupportTicket = {
  id: string;
  subject: string;
  description: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  customerId: string;
  hotelId: string | null;
  assignedToId: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  messages?: SupportMessage[];
};

type SupportSummary = {
  openTickets: number;
  resolvedTickets: number;
  totalTickets: number;
  urgentTickets: number;
  averageResponseTimeMinutes: number | null;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

const STATUSES: TicketStatus[] = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_ON_CUSTOMER',
  'RESOLVED',
  'CLOSED',
];

const PRIORITIES: TicketPriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

const CATEGORIES = ['Booking issues', 'Payment issues', 'Hotel management', 'Account access'];

const statusLabels: Record<TicketStatus, string> = {
  OPEN: 'Open',
  IN_PROGRESS: 'In progress',
  WAITING_ON_CUSTOMER: 'Waiting on customer',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

const priorityLabels: Record<TicketPriority, string> = {
  LOW: 'Low',
  NORMAL: 'Normal',
  HIGH: 'High',
  URGENT: 'Urgent',
};

function formatDate(value: string) {
  return new Date(value).toLocaleString();
}

function statusStyle(status: TicketStatus) {
  switch (status) {
    case 'OPEN':
      return 'bg-blue-50 text-blue-700';
    case 'IN_PROGRESS':
      return 'bg-indigo-50 text-indigo-700';
    case 'WAITING_ON_CUSTOMER':
      return 'bg-amber-50 text-amber-700';
    case 'RESOLVED':
      return 'bg-emerald-50 text-emerald-700';
    case 'CLOSED':
      return 'bg-gray-100 text-gray-600';
  }
}

function priorityStyle(priority: TicketPriority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-50 text-red-700';
    case 'HIGH':
      return 'bg-orange-50 text-orange-700';
    case 'NORMAL':
      return 'bg-blue-50 text-blue-700';
    case 'LOW':
      return 'bg-gray-100 text-gray-600';
  }
}

async function readResponse<T>(response: Response): Promise<T> {
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof result.message === 'string' ? result.message : 'The request could not be completed.',
    );
  }

  return result as T;
}

export default function PlatformSupportPage() {
  const [summary, setSummary] = useState<SupportSummary | null>(null);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);

  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [page, setPage] = useState(1);

  const [reply, setReply] = useState('');
  const [isInternal, setIsInternal] = useState(false);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [detailError, setDetailError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSummary = useCallback(async () => {
    const response = await fetch('/api/platform/support/summary', {
      cache: 'no-store',
    });

    const data = await readResponse<SupportSummary>(response);
    setSummary(data);
  }, []);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '20',
      });

      if (search.trim()) params.set('search', search.trim());
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (categoryFilter) params.set('category', categoryFilter);

      const response = await fetch(`/api/platform/support/tickets?${params.toString()}`, {
        cache: 'no-store',
      });

      const result = await readResponse<{
        data: SupportTicket[];
        pagination: Pagination;
      }>(response);

      setTickets(result.data);
      setPagination(result.pagination);

      if (selectedId && !result.data.some((ticket) => ticket.id === selectedId)) {
        setSelectedId(null);
        setSelectedTicket(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load support tickets.');
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, priorityFilter, categoryFilter, selectedId]);

  const loadTicketDetail = useCallback(async (ticketId: string) => {
    setDetailLoading(true);
    setDetailError('');

    try {
      const response = await fetch(
        `/api/platform/support/tickets/${encodeURIComponent(ticketId)}`,
        { cache: 'no-store' },
      );

      const ticket = await readResponse<SupportTicket>(response);
      setSelectedTicket(ticket);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to load ticket details.');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary().catch((err) => {
      setError(err instanceof Error ? err.message : 'Unable to load support metrics.');
    });
  }, [loadSummary]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadTickets();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadTickets]);

  useEffect(() => {
    if (selectedId) {
      loadTicketDetail(selectedId);
    }
  }, [selectedId, loadTicketDetail]);

  async function updateTicket(values: Partial<Pick<SupportTicket, 'status' | 'priority'>>) {
    if (!selectedTicket) return;

    setSaving(true);
    setDetailError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/platform/support/tickets/${encodeURIComponent(selectedTicket.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(values),
        },
      );

      await readResponse<SupportTicket>(response);

      setNotice('Ticket updated successfully.');
      await Promise.all([loadTicketDetail(selectedTicket.id), loadSummary(), loadTickets()]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to update ticket.');
    } finally {
      setSaving(false);
    }
  }

  async function sendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedTicket || !reply.trim()) return;

    setSaving(true);
    setDetailError('');
    setNotice('');

    try {
      const response = await fetch(
        `/api/platform/support/tickets/${encodeURIComponent(selectedTicket.id)}/messages`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            body: reply.trim(),
            isInternal,
          }),
        },
      );

      await readResponse<SupportMessage>(response);

      setReply('');
      setIsInternal(false);
      setNotice(
        isInternal ? 'Internal note added successfully.' : 'Support reply sent successfully.',
      );

      await Promise.all([loadTicketDetail(selectedTicket.id), loadTickets()]);
    } catch (err) {
      setDetailError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSaving(false);
    }
  }

  function resetFilters() {
    setSearch('');
    setStatusFilter('');
    setPriorityFilter('');
    setCategoryFilter('');
    setPage(1);
  }

  return (
    <main className="space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold text-gray-900">Platform Support</h1>
        <p className="mt-1 text-sm text-gray-500">
          Manage customer support requests, responses, and internal notes.
        </p>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: 'Open tickets',
            value: summary?.openTickets,
          },
          {
            label: 'Resolved tickets',
            value: summary?.resolvedTickets,
          },
          {
            label: 'Urgent tickets',
            value: summary?.urgentTickets,
          },
          {
            label: 'Total tickets',
            value: summary?.totalTickets,
          },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-gray-500">{metric.label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">{metric.value ?? '—'}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 p-5">
            <h2 className="font-semibold text-gray-900">Support tickets</h2>
            <p className="mt-1 text-sm text-gray-500">
              Search, filter, and select a ticket to manage it.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search tickets..."
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
              />

              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All statuses</option>
                {STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>

              <select
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All priorities</option>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priorityLabels[priority]}
                  </option>
                ))}
              </select>

              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="">All categories</option>
                {CATEGORIES.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={resetFilters}
              className="mt-3 text-sm font-medium text-blue-700 hover:text-blue-900"
            >
              Clear filters
            </button>
          </div>

          <div className="divide-y divide-gray-100">
            {loading ? (
              <p className="p-6 text-sm text-gray-500">Loading support tickets...</p>
            ) : tickets.length === 0 ? (
              <div className="p-8 text-center">
                <p className="font-medium text-gray-700">No support tickets found</p>
                <p className="mt-1 text-sm text-gray-500">Try changing your search or filters.</p>
              </div>
            ) : (
              tickets.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(ticket.id);
                    setNotice('');
                    setDetailError('');
                  }}
                  className={`block w-full p-4 text-left transition hover:bg-gray-50 ${
                    selectedId === ticket.id ? 'bg-blue-50 ring-1 ring-inset ring-blue-200' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900">{ticket.subject}</p>
                      <p className="mt-1 text-xs text-gray-500">
                        {ticket.category} · {ticket.id.slice(0, 8)}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${priorityStyle(ticket.priority)}`}
                    >
                      {priorityLabels[ticket.priority]}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusStyle(ticket.status)}`}
                    >
                      {statusLabels[ticket.status]}
                    </span>
                    <span className="text-xs text-gray-400">{formatDate(ticket.updatedAt)}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {pagination && (
            <div className="flex items-center justify-between border-t border-gray-200 p-4">
              <p className="text-xs text-gray-500">
                {pagination.total} tickets · Page {pagination.page} of{' '}
                {Math.max(1, pagination.totalPages)}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1 || loading}
                  onClick={() => setPage((current) => current - 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.totalPages || loading}
                  onClick={() => setPage((current) => current + 1)}
                  className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0 rounded-xl border border-gray-200 bg-white shadow-sm">
          {!selectedId ? (
            <div className="flex min-h-80 items-center justify-center p-8 text-center">
              <div>
                <h2 className="font-semibold text-gray-800">Ticket details</h2>
                <p className="mt-2 text-sm text-gray-500">
                  Select a support ticket to view its conversation and manage its status.
                </p>
              </div>
            </div>
          ) : detailLoading ? (
            <p className="p-6 text-sm text-gray-500">Loading ticket details...</p>
          ) : selectedTicket ? (
            <div>
              <div className="border-b border-gray-200 p-5">
                <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
                  Ticket details
                </p>
                <h2 className="mt-2 break-words text-lg font-semibold text-gray-900">
                  {selectedTicket.subject}
                </h2>
                <p className="mt-1 text-xs text-gray-500">Ticket ID: {selectedTicket.id}</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-gray-600">
                    Status
                    <select
                      value={selectedTicket.status}
                      disabled={saving}
                      onChange={(event) =>
                        updateTicket({
                          status: event.target.value as TicketStatus,
                        })
                      }
                      className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {statusLabels[status]}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="text-xs font-medium text-gray-600">
                    Priority
                    <select
                      value={selectedTicket.priority}
                      disabled={saving}
                      onChange={(event) =>
                        updateTicket({
                          priority: event.target.value as TicketPriority,
                        })
                      }
                      className="mt-1 block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                    >
                      {PRIORITIES.map((priority) => (
                        <option key={priority} value={priority}>
                          {priorityLabels[priority]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="mt-4 rounded-lg bg-gray-50 p-4">
                  <p className="text-xs font-semibold uppercase text-gray-500">
                    Original description
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                    {selectedTicket.description}
                  </p>
                  <p className="mt-3 text-xs text-gray-400">
                    Created {formatDate(selectedTicket.createdAt)}
                  </p>
                </div>
              </div>

              <div className="space-y-4 p-5">
                <h3 className="font-semibold text-gray-900">Conversation history</h3>

                {selectedTicket.messages?.length ? (
                  selectedTicket.messages.map((message) => (
                    <div
                      key={message.id}
                      className={`rounded-lg border p-4 ${
                        message.isInternal
                          ? 'border-amber-200 bg-amber-50'
                          : 'border-gray-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-gray-700">
                          {message.isInternal
                            ? 'Private internal note'
                            : `Sender ${message.senderUserId.slice(0, 8)}`}
                        </span>
                        <span className="text-xs text-gray-400">
                          {formatDate(message.createdAt)}
                        </span>
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                        {message.body}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">
                    No messages are available for this ticket.
                  </p>
                )}
              </div>

              <form onSubmit={sendMessage} className="border-t border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900">Send a response</h3>

                <textarea
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  rows={4}
                  maxLength={10000}
                  placeholder="Write your response or internal note..."
                  className="mt-3 w-full rounded-lg border border-gray-300 p-3 text-sm outline-none focus:border-blue-500"
                  required
                />

                <div className="mt-2 flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-sm text-gray-600">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(event) => setIsInternal(event.target.checked)}
                      disabled={saving}
                      className="rounded border-gray-300"
                    />
                    Private internal note
                  </label>

                  <span className="text-xs text-gray-400">{reply.length}/10000</span>
                </div>

                {isInternal && (
                  <p className="mt-2 text-xs text-amber-700">
                    This note is visible to platform administrators only.
                  </p>
                )}

                <button
                  type="submit"
                  disabled={saving || !reply.trim()}
                  className="mt-4 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Sending...' : isInternal ? 'Add internal note' : 'Send reply'}
                </button>
              </form>
            </div>
          ) : (
            <p className="p-6 text-sm text-gray-500">Ticket details could not be displayed.</p>
          )}

          {(detailError || notice) && (
            <div className="space-y-2 px-5 pb-5">
              {detailError && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{detailError}</p>
              )}
              {notice && (
                <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>
              )}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

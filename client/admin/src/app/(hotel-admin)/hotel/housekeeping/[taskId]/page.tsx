'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  Loader2,
  Play,
  RefreshCw,
  UserRound,
  XCircle,
} from 'lucide-react';

type Role = 'HOTEL_OWNER' | 'HOTEL_MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'HOUSEKEEPING';

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

interface Membership {
  role: Role;
  hotel: {
    id: string;
    name: string;
    nameAm?: string | null;
  };
}

interface StaffMember {
  id?: string;
  userId?: string;
  membershipId?: string;
  role?: Role;
  fullName?: string;
  user?: {
    id: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
  };
  email?: string | null;
}

interface HousekeepingTask {
  id: string;
  hotelId: string;
  roomId: string;
  assignedToUserId?: string | null;
  createdByUserId: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  room?: {
    id: string;
    roomNumber: string;
    floor?: number | null;
    status?: string;
  };
  assignedTo?: {
    id: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
  } | null;
  createdBy?: {
    id: string;
    fullName: string;
  };
}

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    cache: 'no-store',
  });

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      body?.message || body?.error || `Request failed with status ${response.status}`,
    );
  }

  return body as T;
}

function unwrap<T>(value: unknown): T {
  let current = value as Record<string, unknown>;

  for (let index = 0; index < 3; index += 1) {
    if (current && typeof current === 'object' && 'data' in current && current.data !== undefined) {
      current = current.data as Record<string, unknown>;
    } else {
      break;
    }
  }

  return current as T;
}

function getArray<T>(value: unknown): T[] {
  const result = unwrap<unknown>(value);

  if (Array.isArray(result)) return result as T[];

  if (result && typeof result === 'object') {
    const record = result as Record<string, unknown>;
    if (Array.isArray(record.items)) return record.items as T[];
    if (Array.isArray(record.members)) return record.members as T[];
    if (Array.isArray(record.staff)) return record.staff as T[];
  }

  return [];
}

function formatDate(value?: string | null) {
  if (!value) return 'Not set';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusLabel(status: TaskStatus) {
  return status.replaceAll('_', ' ');
}

function priorityLabel(priority: TaskPriority) {
  return priority.charAt(0) + priority.slice(1).toLowerCase();
}

function statusClass(status: TaskStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-50 text-emerald-700';
    case 'IN_PROGRESS':
      return 'bg-blue-50 text-blue-700';
    case 'CANCELLED':
      return 'bg-gray-100 text-gray-600';
    default:
      return 'bg-amber-50 text-amber-700';
  }
}

function priorityClass(priority: TaskPriority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-50 text-red-700';
    case 'HIGH':
      return 'bg-orange-50 text-orange-700';
    case 'LOW':
      return 'bg-gray-100 text-gray-600';
    default:
      return 'bg-blue-50 text-blue-700';
  }
}

export default function HousekeepingTaskDetailPage() {
  const params = useParams<{ taskId: string }>();
  const searchParams = useSearchParams();
  const taskId = params.taskId;
  const requestedHotelId = searchParams.get('hotelId');

  const [hotelId, setHotelId] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [role, setRole] = useState<Role | null>(null);
  const [currentUserId, setCurrentUserId] = useState('');
  const [task, setTask] = useState<HousekeepingTask | null>(null);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canManage = role === 'HOTEL_OWNER' || role === 'HOTEL_MANAGER';

  const loadPage = useCallback(async () => {
    if (!taskId) return;

    setLoading(true);
    setError('');

    try {
      const profileResponse = await requestJson<unknown>('/api/auth/me');
      const profile = unwrap<Record<string, unknown>>(profileResponse);
      const user = (profile.user ?? profile) as Record<string, unknown>;
      const memberships = Array.isArray(user.hotels) ? (user.hotels as Membership[]) : [];

      const membership = requestedHotelId
        ? memberships.find((item) => item.hotel.id === requestedHotelId)
        : memberships.find((item) =>
            ['HOTEL_OWNER', 'HOTEL_MANAGER', 'HOUSEKEEPING'].includes(item.role),
          );

      if (!membership) {
        throw new Error('You do not have an active hotel membership for this task.');
      }

      if (!['HOTEL_OWNER', 'HOTEL_MANAGER', 'HOUSEKEEPING'].includes(membership.role)) {
        throw new Error('Your hotel role cannot access housekeeping tasks.');
      }

      const activeHotelId = membership.hotel.id;
      setHotelId(activeHotelId);
      setHotelName(membership.hotel.name);
      setRole(membership.role);
      setCurrentUserId(String(user.id ?? ''));

      const taskResponse = await requestJson<unknown>(
        `/api/hotels/${activeHotelId}/housekeeping/tasks/${taskId}`,
      );
      const taskData = unwrap<HousekeepingTask>(taskResponse);

      if (!taskData?.id || taskData.hotelId !== activeHotelId) {
        throw new Error('The requested task was not found for this hotel.');
      }

      setTask(taskData);
      setSelectedAssignee(taskData.assignedToUserId ?? '');

      if (membership.role === 'HOTEL_OWNER' || membership.role === 'HOTEL_MANAGER') {
        try {
          const staffResponse = await requestJson<unknown>(
            `/api/hotels/${activeHotelId}/staff/members`,
          );
          const members = getArray<StaffMember>(staffResponse).filter(
            (member) => member.role === 'HOUSEKEEPING',
          );
          setStaff(members);
        } catch {
          // Task details remain usable if the staff directory is unavailable.
          setStaff([]);
        }
      } else {
        setStaff([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load task details.');
    } finally {
      setLoading(false);
    }
  }, [requestedHotelId, taskId]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  async function performAction(action: 'start' | 'complete' | 'cancel') {
    if (!hotelId || !task) return;

    const confirmation =
      action === 'cancel'
        ? window.confirm('Are you sure you want to cancel this task?')
        : action === 'complete'
          ? window.confirm('Mark this housekeeping task as completed?')
          : true;

    if (!confirmation) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await requestJson(`/api/hotels/${hotelId}/housekeeping/tasks/${task.id}/${action}`, {
        method: 'POST',
      });

      setNotice(
        action === 'start'
          ? 'Task started.'
          : action === 'complete'
            ? 'Task completed.'
            : 'Task cancelled.',
      );

      await loadPage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The action failed.');
    } finally {
      setSaving(false);
    }
  }

  async function saveAssignment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hotelId || !task) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await requestJson(`/api/hotels/${hotelId}/housekeeping/tasks/${task.id}/assignment`, {
        method: 'PATCH',
        body: JSON.stringify({
          assignedToUserId: selectedAssignee || null,
        }),
      });

      setNotice('Task assignment updated.');
      await loadPage();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update assignment.');
    } finally {
      setSaving(false);
    }
  }

  const isAssignedEmployee =
    role === 'HOUSEKEEPING' && Boolean(currentUserId) && task?.assignedToUserId === currentUserId;

  const canStart = task?.status === 'PENDING' && (canManage || isAssignedEmployee);
  const canComplete = task?.status === 'IN_PROGRESS' && (canManage || isAssignedEmployee);
  const canCancel = canManage && task?.status === 'PENDING';

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading housekeeping task...
        </div>
      </main>
    );
  }

  if (error && !task) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <Link
          href="/hotel/housekeeping"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to housekeeping
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
        <button
          onClick={() => void loadPage()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
        >
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </main>
    );
  }

  if (!task) return null;

  const staffUser = (member: StaffMember) => member.user ?? member;
  const staffId = (member: StaffMember) => member.userId ?? member.user?.id ?? member.id ?? '';

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div>
        <Link
          href={`/hotel/housekeeping?hotelId=${encodeURIComponent(hotelId)}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to housekeeping
        </Link>
      </div>

      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-sm text-gray-500">{hotelName}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">{task.title}</h1>
          <p className="mt-2 text-sm text-gray-500">Task reference: {task.id}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${statusClass(task.status)}`}
          >
            {statusLabel(task.status)}
          </span>
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${priorityClass(task.priority)}`}
          >
            {priorityLabel(task.priority)} priority
          </span>
        </div>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <BedDouble className="h-5 w-5 text-gray-500" />
            <h2 className="font-semibold text-gray-900">Room information</h2>
          </div>
          <p className="text-2xl font-bold text-gray-900">Room {task.room?.roomNumber ?? '—'}</p>
          <p className="mt-1 text-sm text-gray-500">
            {task.room?.floor != null ? `Floor ${task.room.floor}` : 'Floor not specified'}
          </p>
          {task.room?.status && (
            <p className="mt-3 text-sm text-gray-600">
              Current room status: <span className="font-medium">{task.room.status}</span>
            </p>
          )}
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <UserRound className="h-5 w-5 text-gray-500" />
            <h2 className="font-semibold text-gray-900">Assigned employee</h2>
          </div>
          <p className="text-lg font-semibold text-gray-900">
            {task.assignedTo?.fullName ?? 'Not assigned'}
          </p>
          {task.assignedTo?.email && (
            <p className="mt-1 text-sm text-gray-500">{task.assignedTo.email}</p>
          )}
          {task.assignedTo?.phone && (
            <p className="mt-1 text-sm text-gray-500">{task.assignedTo.phone}</p>
          )}
        </div>
      </section>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-gray-500" />
          <h2 className="font-semibold text-gray-900">Task description</h2>
        </div>
        <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
          {task.description || 'No additional description was provided.'}
        </p>
      </section>

      {canManage && task.status !== 'COMPLETED' && task.status !== 'CANCELLED' && (
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Manage assignment</h2>
          <p className="mt-1 text-sm text-gray-500">
            Assign this task to an active housekeeping employee.
          </p>

          <form onSubmit={saveAssignment} className="mt-4 flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedAssignee}
              onChange={(event) => setSelectedAssignee(event.target.value)}
              className="min-h-11 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-gray-500"
            >
              <option value="">Unassigned</option>
              {staff.map((member) => {
                const person = staffUser(member);
                const id = staffId(member);

                if (!id) return null;

                return (
                  <option key={id} value={id}>
                    {person.fullName ?? person.email ?? id}
                  </option>
                );
              })}
            </select>

            <button
              type="submit"
              disabled={saving || selectedAssignee === (task.assignedToUserId ?? '')}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-gray-900 px-4 text-sm font-semibold text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save assignment
            </button>
          </form>
          {staff.length === 0 && (
            <p className="mt-3 text-xs text-amber-700">
              The staff directory returned no housekeeping employees. You can still unassign this
              task.
            </p>
          )}
        </section>
      )}

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarClock className="h-5 w-5 text-gray-500" />
          <h2 className="font-semibold text-gray-900">Task timeline</h2>
        </div>

        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Created</dt>
            <dd className="mt-1 text-sm text-gray-900">{formatDate(task.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Due date</dt>
            <dd className="mt-1 text-sm text-gray-900">{formatDate(task.dueAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Started</dt>
            <dd className="mt-1 text-sm text-gray-900">{formatDate(task.startedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">Completed</dt>
            <dd className="mt-1 text-sm text-gray-900">{formatDate(task.completedAt)}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">
              Created by
            </dt>
            <dd className="mt-1 text-sm text-gray-900">
              {task.createdBy?.fullName ?? 'Not available'}
            </dd>
          </div>
        </dl>
      </section>

      <section className="rounded-xl border bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-gray-900">Task actions</h2>
        <p className="mt-1 text-sm text-gray-500">
          Available actions depend on your hotel role and this task&apos;s current status.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          {canStart && (
            <button
              onClick={() => void performAction('start')}
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start task
            </button>
          )}

          {canComplete && (
            <button
              onClick={() => void performAction('complete')}
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Complete task
            </button>
          )}

          {canCancel && (
            <button
              onClick={() => void performAction('cancel')}
              disabled={saving}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-200 px-4 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Cancel task
            </button>
          )}

          {!canStart && !canComplete && !canCancel && (
            <p className="text-sm text-gray-500">
              No actions are available for your role and the current task status.
            </p>
          )}

          <button
            onClick={() => void loadPage()}
            disabled={loading || saving}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>

        {saving && (
          <p className="mt-3 flex items-center gap-2 text-xs text-gray-500">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Saving changes...
          </p>
        )}
      </section>
    </main>
  );
}

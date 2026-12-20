'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  BedDouble,
  CalendarClock,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Play,
  RefreshCw,
  UserRound,
  XCircle,
} from 'lucide-react';

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

type Membership = {
  role: string;
  hotel: {
    id: string;
    name: string;
    nameAm?: string;
  };
};

type StaffMember = {
  id?: string;
  membershipId?: string;
  userId?: string;
  role?: string;
  isActive?: boolean;
  user?: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string;
  };
  fullName?: string;
};

type HousekeepingTaskEvent = {
  id: string;
  eventType: 'CREATED' | 'ASSIGNED' | 'UNASSIGNED' | 'STARTED' | 'COMPLETED' | 'CANCELLED';
  description?: string | null;
  createdAt: string;
  actor?: {
    id: string;
    fullName: string;
  };
};

type HousekeepingTask = {
  id: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  dueAt?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  room: {
    id: string;
    roomNumber: string;
    floor?: number | null;
    status?: string;
    roomType?: {
      name?: string;
      nameAm?: string;
    };
  };
  assignedTo?: {
    id: string;
    fullName: string;
    email?: string;
    phone?: string;
  } | null;
  createdBy?: {
    id: string;
    fullName: string;
  };
  events?: HousekeepingTaskEvent[];
};

function unwrap(value: any): any {
  let result = value;

  for (let index = 0; index < 4; index += 1) {
    if (result?.data !== undefined) {
      result = result.data;
    } else {
      break;
    }
  }

  return result;
}

async function requestJson(url: string, options?: RequestInit) {
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    cache: 'no-store',
  });

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      body?.message || body?.error || `Request failed with status ${response.status}`,
    );
  }

  return unwrap(body);
}

function formatDate(value?: string | null) {
  if (!value) return 'Not set';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Not set';

  return date.toLocaleString();
}

function statusLabel(status: TaskStatus) {
  return status.replaceAll('_', ' ');
}

function statusStyle(status: TaskStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-800';
    case 'IN_PROGRESS':
      return 'bg-blue-100 text-blue-800';
    case 'CANCELLED':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-amber-100 text-amber-800';
  }
}

function priorityStyle(priority: TaskPriority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-100 text-red-800';
    case 'HIGH':
      return 'bg-orange-100 text-orange-800';
    case 'LOW':
      return 'bg-gray-100 text-gray-700';
    default:
      return 'bg-blue-100 text-blue-800';
  }
}

function eventLabel(eventType: HousekeepingTaskEvent['eventType']) {
  const labels: Record<HousekeepingTaskEvent['eventType'], string> = {
    CREATED: 'Task created',
    ASSIGNED: 'Employee assigned',
    UNASSIGNED: 'Employee assignment removed',
    STARTED: 'Work started',
    COMPLETED: 'Task completed',
    CANCELLED: 'Task cancelled',
  };

  return labels[eventType] || eventType.replaceAll('_', ' ');
}

function eventStyle(eventType: HousekeepingTaskEvent['eventType']) {
  switch (eventType) {
    case 'COMPLETED':
      return 'bg-green-100 text-green-700';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700';
    case 'STARTED':
      return 'bg-blue-100 text-blue-700';
    case 'ASSIGNED':
      return 'bg-purple-100 text-purple-700';
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export default function HousekeepingTaskDetailPage() {
  const params = useParams<{ taskId: string }>();
  const taskId = params.taskId;

  const [task, setTask] = useState<HousekeepingTask | null>(null);
  const [hotelId, setHotelId] = useState('');
  const [hotelName, setHotelName] = useState('');
  const [role, setRole] = useState('');
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [selectedAssignee, setSelectedAssignee] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canManage = role === 'HOTEL_OWNER' || role === 'HOTEL_MANAGER';
  const isHousekeeping = role === 'HOUSEKEEPING';

  const loadTask = useCallback(async () => {
    if (!taskId) return;

    setLoading(true);
    setError('');

    try {
      const profile = await requestJson('/api/auth/me');
      const user = profile?.user ?? profile;
      const memberships: Membership[] = user?.hotels ?? [];

      const eligibleMemberships = memberships.filter(
        (item) =>
          item.hotel?.id &&
          (item.role === 'HOTEL_OWNER' ||
            item.role === 'HOTEL_MANAGER' ||
            item.role === 'HOUSEKEEPING'),
      );

      const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');

      if (requestedHotelId && !eligibleMemberships.some(
        (item) => item.hotel.id === requestedHotelId,
      )) {
        throw new Error('You do not have an eligible membership for the selected hotel.');
      }

      if (!requestedHotelId && eligibleMemberships.length > 1) {
        throw new Error('Open this task from the housekeeping list so the correct hotel is selected.');
      }

      const membership = requestedHotelId
        ? eligibleMemberships.find((item) => item.hotel.id === requestedHotelId)
        : eligibleMemberships[0];

      if (!membership?.hotel?.id) {
        throw new Error('You do not have an active hotel membership.');
      }

      const currentHotelId = membership.hotel.id;

      setHotelId(currentHotelId);
      setHotelName(membership.hotel.nameAm || membership.hotel.name || 'Hotel');
      setRole(membership.role);

      const taskData = (await requestJson(
        `/api/hotels/${currentHotelId}/housekeeping/tasks/${taskId}`,
      )) as HousekeepingTask;

      setTask(taskData);
      setSelectedAssignee(taskData.assignedTo?.id ?? '');

      if (membership.role === 'HOTEL_OWNER' || membership.role === 'HOTEL_MANAGER') {
        try {
          const staffData = await requestJson(`/api/hotels/${currentHotelId}/staff/members`);

          const staffItems = Array.isArray(staffData)
            ? staffData
            : Array.isArray(staffData?.members)
              ? staffData.members
              : Array.isArray(staffData?.items)
                ? staffData.items
                : [];

          setStaff(
            staffItems.filter(
              (member: StaffMember) => member.role === 'HOUSEKEEPING' && member.isActive !== false,
            ),
          );
        } catch {
          setStaff([]);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load task details.');
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    void loadTask();
  }, [loadTask]);

  async function runAction(action: 'start' | 'complete' | 'cancel') {
    if (!hotelId || !taskId) return;

    const messages = {
      start: 'Start this housekeeping task?',
      complete: 'Mark this housekeeping task as completed?',
      cancel: 'Cancel this housekeeping task?',
    };

    if (!window.confirm(messages[action])) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await requestJson(`/api/hotels/${hotelId}/housekeeping/tasks/${taskId}/${action}`, {
        method: 'POST',
      });

      setNotice(
        `Task ${
          action === 'start' ? 'started' : action === 'complete' ? 'completed' : 'cancelled'
        } successfully.`,
      );

      await loadTask();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update this task.');
    } finally {
      setSaving(false);
    }
  }

  async function updateAssignment() {
    if (!hotelId || !taskId) return;

    setSaving(true);
    setError('');
    setNotice('');

    try {
      await requestJson(`/api/hotels/${hotelId}/housekeeping/tasks/${taskId}/assignment`, {
        method: 'PATCH',
        body: JSON.stringify({
          assignedToUserId: selectedAssignee || null,
        }),
      });

      setNotice('Task assignment updated successfully.');
      await loadTask();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update assignment.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-gray-500" />
        <span className="ml-3 text-sm text-gray-600">Loading housekeeping task...</span>
      </div>
    );
  }

  if (error && !task) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <Link
          href="/hotel/housekeeping"
          className="mb-6 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to housekeeping
        </Link>

        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
          {error}
        </div>

        <button
          onClick={() => void loadTask()}
          className="mt-4 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!task) return null;

  const assignedName = task.assignedTo?.fullName || 'Unassigned';
  const events = task.events ?? [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/hotel/housekeeping"
            className="mb-3 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to housekeeping
          </Link>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900">Housekeeping task</h1>
          <p className="mt-1 text-sm text-gray-500">{hotelName}</p>
        </div>

        <button
          onClick={() => void loadTask()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          {notice}
        </div>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
              Task title
            </p>
            <h2 className="mt-2 text-xl font-semibold text-gray-900">{task.title}</h2>
            <p className="mt-2 max-w-2xl whitespace-pre-wrap text-sm leading-6 text-gray-600">
              {task.description || 'No additional description provided.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyle(task.status)}`}
            >
              {statusLabel(task.status)}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${priorityStyle(task.priority)}`}
            >
              {task.priority} priority
            </span>
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-gray-100 pt-5 sm:grid-cols-2">
          <div className="flex items-start gap-3">
            <BedDouble className="mt-0.5 h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Room</p>
              <p className="font-semibold text-gray-900">Room {task.room?.roomNumber ?? '—'}</p>
              <p className="text-sm text-gray-500">
                {task.room?.roomType?.name || 'Room type not available'}
                {task.room?.floor != null ? ` · Floor ${task.room.floor}` : ''}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <UserRound className="mt-0.5 h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Assigned employee</p>
              <p className="font-semibold text-gray-900">{assignedName}</p>
              <p className="text-sm text-gray-500">
                {task.assignedTo?.email || task.assignedTo?.phone || 'No contact information'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <CalendarClock className="mt-0.5 h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Due date</p>
              <p className="font-medium text-gray-900">{formatDate(task.dueAt)}</p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-5 w-5 text-gray-400" />
            <div>
              <p className="text-xs text-gray-500">Created</p>
              <p className="font-medium text-gray-900">{formatDate(task.createdAt)}</p>
              <p className="text-xs text-gray-500">
                By {task.createdBy?.fullName || 'Hotel staff'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-gray-500" />
          <h2 className="font-semibold text-gray-900">Activity history</h2>
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
            {events.length}
          </span>
        </div>

        <p className="mt-1 text-sm text-gray-500">
          Recorded actions and the people who performed them.
        </p>

        {events.length === 0 ? (
          <div className="mt-5 rounded-lg border border-dashed border-gray-300 p-5 text-center">
            <History className="mx-auto h-7 w-7 text-gray-300" />
            <p className="mt-2 text-sm font-medium text-gray-700">No activity history available</p>
            <p className="mt-1 text-xs text-gray-500">
              New actions will appear here as they are recorded.
            </p>
          </div>
        ) : (
          <div className="mt-5 space-y-0">
            {events.map((event, index) => (
              <div key={event.id} className="relative flex gap-4 pb-6 last:pb-0">
                {index !== events.length - 1 && (
                  <div className="absolute bottom-0 left-[11px] top-6 w-px bg-gray-200" />
                )}

                <div className="relative z-10 mt-1 h-6 w-6 shrink-0 rounded-full border border-gray-200 bg-white flex items-center justify-center">
                  <span className="h-2 w-2 rounded-full bg-gray-500" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {eventLabel(event.eventType)}
                    </p>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${eventStyle(event.eventType)}`}
                    >
                      {event.eventType.replaceAll('_', ' ')}
                    </span>
                  </div>

                  {event.description && (
                    <p className="mt-1 text-sm text-gray-600">{event.description}</p>
                  )}

                  <p className="mt-2 text-xs text-gray-500">
                    By {event.actor?.fullName || 'Hotel staff'}
                  </p>

                  <p className="mt-1 text-xs text-gray-400">{formatDate(event.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {canManage && task.status !== 'COMPLETED' && task.status !== 'CANCELLED' && (
        <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900">Employee assignment</h2>
          <p className="mt-1 text-sm text-gray-500">
            Assign this task to an active housekeeping employee.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <select
              value={selectedAssignee}
              onChange={(event) => setSelectedAssignee(event.target.value)}
              className="min-h-11 flex-1 rounded-lg border border-gray-300 bg-white px-3 text-sm outline-none focus:border-gray-500"
            >
              <option value="">Unassigned</option>
              {staff.map((member) => {
                const userId = member.user?.id || member.userId || member.id;
                const name = member.user?.fullName || member.fullName || 'Housekeeping employee';

                if (!userId) return null;

                return (
                  <option key={userId} value={userId}>
                    {name}
                  </option>
                );
              })}
            </select>

            <button
              onClick={() => void updateAssignment()}
              disabled={saving || selectedAssignee === (task.assignedTo?.id ?? '')}
              className="rounded-lg bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save assignment'}
            </button>
          </div>

          {staff.length === 0 && (
            <p className="mt-3 text-xs text-amber-700">
              No active housekeeping employees were returned. Add or activate a housekeeping
              employee before assigning this task.
            </p>
          )}
        </section>
      )}

      <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-gray-900">Task actions</h2>
        <p className="mt-1 text-sm text-gray-500">
          Available actions depend on your hotel role and the current task status.
        </p>

        <div className="mt-4 flex flex-wrap gap-3">
          {task.status === 'PENDING' && (canManage || isHousekeeping) && (
            <button
              onClick={() => void runAction('start')}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Play className="h-4 w-4" />
              Start task
            </button>
          )}

          {task.status === 'IN_PROGRESS' && (canManage || isHousekeeping) && (
            <button
              onClick={() => void runAction('complete')}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" />
              Complete task
            </button>
          )}

          {task.status === 'PENDING' && canManage && (
            <button
              onClick={() => void runAction('cancel')}
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" />
              Cancel task
            </button>
          )}

          {task.status === 'COMPLETED' && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-green-50 px-4 py-2.5 text-sm font-medium text-green-800">
              <CheckCircle2 className="h-4 w-4" />
              This task is completed
            </span>
          )}

          {task.status === 'CANCELLED' && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2.5 text-sm font-medium text-red-800">
              <XCircle className="h-4 w-4" />
              This task is cancelled
            </span>
          )}
        </div>

        {saving && <p className="mt-3 text-xs text-gray-500">Saving task changes...</p>}
      </section>
    </main>
  );
}

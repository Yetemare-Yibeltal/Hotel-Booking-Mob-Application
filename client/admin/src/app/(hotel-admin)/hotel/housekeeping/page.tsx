'use client';

import Link from 'next/link';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BedDouble,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  UserRound,
  X,
} from 'lucide-react';

type HotelRole = 'HOTEL_OWNER' | 'HOTEL_MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'HOUSEKEEPING';

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

type TaskPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

type HotelMembership = {
  role: HotelRole;
  hotel: {
    id: string;
    name: string;
    nameAm?: string | null;
  };
};

type Room = {
  id: string;
  roomNumber: string;
  floor?: number | null;
  status?: string;
  roomType?: {
    name?: string;
    nameAm?: string;
  };
};

type StaffMember = {
  id?: string;
  userId?: string;
  membershipId?: string;
  role?: HotelRole;
  isActive?: boolean;
  user?: {
    id: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
  };
  fullName?: string;
  name?: string;
};

type HousekeepingTask = {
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
  room?: Room;
  assignedTo?: {
    id: string;
    fullName: string;
  } | null;
  createdBy?: {
    id: string;
    fullName: string;
  };
};

type ApiError = {
  message?: string | string[];
};

const STATUS_OPTIONS: Array<{
  value: TaskStatus | 'ALL';
  label: string;
}> = [
  { value: 'ALL', label: 'All tasks' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

const PRIORITY_OPTIONS: Array<{
  value: TaskPriority;
  label: string;
}> = [
  { value: 'LOW', label: 'Low' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'HIGH', label: 'High' },
  { value: 'URGENT', label: 'Urgent' },
];

function unwrapResponse(value: unknown): any {
  let result: any = value;

  for (let index = 0; index < 3; index += 1) {
    if (result && typeof result === 'object' && !Array.isArray(result) && 'data' in result) {
      result = result.data;
    } else {
      break;
    }
  }

  return result;
}

function extractArray<T>(value: unknown, keys: string[] = []): T[] {
  const result = unwrapResponse(value);

  if (Array.isArray(result)) {
    return result as T[];
  }

  if (result && typeof result === 'object') {
    for (const key of keys) {
      if (Array.isArray(result[key])) {
        return result[key] as T[];
      }
    }

    if (Array.isArray(result.items)) {
      return result.items as T[];
    }
  }

  return [];
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: 'application/json',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
    cache: 'no-store',
  });

  const text = await response.text();
  let result: any = null;

  if (text) {
    try {
      result = JSON.parse(text);
    } catch {
      result = { message: text };
    }
  }

  if (!response.ok) {
    const message = result?.message;
    throw new Error(
      Array.isArray(message)
        ? message.join(', ')
        : message || `Request failed (${response.status}).`,
    );
  }

  return result as T;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not set';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusLabel(status: TaskStatus) {
  return status
    .replace('_', ' ')
    .toLowerCase()
    .replace(/^\w/, (letter) => letter.toUpperCase());
}

function priorityClass(priority: TaskPriority) {
  switch (priority) {
    case 'URGENT':
      return 'bg-red-500/10 text-red-600';
    case 'HIGH':
      return 'bg-orange-500/10 text-orange-600';
    case 'LOW':
      return 'bg-slate-500/10 text-slate-600';
    default:
      return 'bg-blue-500/10 text-blue-600';
  }
}

function statusClass(status: TaskStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-500/10 text-green-700';
    case 'IN_PROGRESS':
      return 'bg-blue-500/10 text-blue-700';
    case 'CANCELLED':
      return 'bg-slate-500/10 text-slate-600';
    default:
      return 'bg-amber-500/10 text-amber-700';
  }
}

export default function HousekeepingPage() {
  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [currentRole, setCurrentRole] = useState<HotelRole | null>(null);

  const [tasks, setTasks] = useState<HousekeepingTask[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  const [statusFilter, setStatusFilter] = useState<TaskStatus | 'ALL'>('ALL');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionTaskId, setActionTaskId] = useState<string | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [roomId, setRoomId] = useState('');
  const [assignedToUserId, setAssignedToUserId] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('NORMAL');
  const [dueAt, setDueAt] = useState('');

  const canManage = currentRole === 'HOTEL_OWNER' || currentRole === 'HOTEL_MANAGER';

  const isHousekeepingEmployee = currentRole === 'HOUSEKEEPING';

  const manageableMemberships = useMemo(
    () =>
      memberships.filter((membership) =>
        ['HOTEL_OWNER', 'HOTEL_MANAGER', 'HOUSEKEEPING'].includes(membership.role),
      ),
    [memberships],
  );

  const activeRooms = useMemo(
    () => rooms.filter((room) => room.status !== 'MAINTENANCE' && room.status !== 'OUT_OF_SERVICE'),
    [rooms],
  );

  const housekeepingStaff = useMemo(
    () =>
      staff.filter(
        (member) =>
          member.isActive !== false &&
          member.role === 'HOUSEKEEPING' &&
          Boolean(member.user?.id || member.userId),
      ),
    [staff],
  );

  const filteredTasks = useMemo(
    () => (statusFilter === 'ALL' ? tasks : tasks.filter((task) => task.status === statusFilter)),
    [tasks, statusFilter],
  );

  const counts = useMemo(
    () => ({
      total: tasks.length,
      pending: tasks.filter((task) => task.status === 'PENDING').length,
      inProgress: tasks.filter((task) => task.status === 'IN_PROGRESS').length,
      completed: tasks.filter((task) => task.status === 'COMPLETED').length,
    }),
    [tasks],
  );

  const loadTasks = useCallback(
    async (selectedHotelId: string, selectedStatus: TaskStatus | 'ALL') => {
      const query = selectedStatus === 'ALL' ? '' : `?status=${encodeURIComponent(selectedStatus)}`;

      const result = await requestJson<unknown>(
        `/api/hotels/${encodeURIComponent(selectedHotelId)}/housekeeping/tasks${query}`,
      );

      return extractArray<HousekeepingTask>(result, ['tasks']);
    },
    [],
  );

  const loadHotelData = useCallback(
    async (selectedHotelId: string, role: HotelRole) => {
      const requests: Promise<unknown>[] = [
        loadTasks(selectedHotelId, 'ALL'),
        requestJson(`/api/hotels/${encodeURIComponent(selectedHotelId)}/rooms`),
      ];

      if (role === 'HOTEL_OWNER' || role === 'HOTEL_MANAGER') {
        requests.push(
          requestJson(`/api/hotels/${encodeURIComponent(selectedHotelId)}/staff/members`),
        );
      }

      const results = await Promise.all(requests);

      setTasks(extractArray<HousekeepingTask>(results[0], ['tasks']));
      setRooms(extractArray<Room>(results[1], ['rooms']));

      if (role === 'HOTEL_OWNER' || role === 'HOTEL_MANAGER') {
        setStaff(extractArray<StaffMember>(results[2], ['members', 'staff']));
      } else {
        setStaff([]);
      }
    },
    [loadTasks],
  );

  const initialize = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await requestJson<unknown>('/api/auth/me');
      const profile = unwrapResponse(response);
      const user = profile?.user ?? profile;
      const availableMemberships: HotelMembership[] = Array.isArray(user?.hotels)
        ? user.hotels
        : [];

      const allowedMemberships = availableMemberships.filter(
        (membership) =>
          membership?.hotel?.id &&
          ['HOTEL_OWNER', 'HOTEL_MANAGER', 'HOUSEKEEPING'].includes(membership.role),
      );

      setMemberships(allowedMemberships);

      if (allowedMemberships.length === 0) {
        setError(
          'Your account does not have an owner, manager, or housekeeping membership for a hotel.',
        );
        return;
      }

      const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');
      const selectedMembership = requestedHotelId
        ? allowedMemberships.find((membership) => membership.hotel.id === requestedHotelId)
        : allowedMemberships[0];

      if (!selectedMembership) {
        throw new Error('The selected hotel is not available to your account.');
      }

      const selectedHotelId = selectedMembership.hotel.id;

      setHotelId(selectedHotelId);
      setCurrentRole(selectedMembership.role);

      await loadHotelData(selectedHotelId, selectedMembership.role);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to load housekeeping information.',
      );
    } finally {
      setLoading(false);
    }
  }, [loadHotelData]);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  async function changeHotel(nextHotelId: string) {
    const membership = memberships.find((item) => item.hotel.id === nextHotelId);

    if (!membership) return;

    setHotelId(nextHotelId);
    setCurrentRole(membership.role);

    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}?hotelId=${encodeURIComponent(nextHotelId)}`,
    );

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      await loadHotelData(nextHotelId, membership.role);
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : 'Unable to load this hotel housekeeping data.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function refreshTasks() {
    if (!hotelId || !currentRole) return;

    setRefreshing(true);
    setError('');

    try {
      await loadHotelData(hotelId, currentRole);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to refresh housekeeping tasks.',
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !title.trim() || !roomId) {
      setError('Please enter a task title and select a room.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await requestJson(`/api/hotels/${encodeURIComponent(hotelId)}/housekeeping/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          roomId,
          title: title.trim(),
          description: description.trim() || undefined,
          assignedToUserId: assignedToUserId || undefined,
          priority,
          dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
        }),
      });

      setTitle('');
      setDescription('');
      setRoomId('');
      setAssignedToUserId('');
      setPriority('NORMAL');
      setDueAt('');
      setShowCreateForm(false);

      await loadHotelData(hotelId, currentRole!);
      setSuccess('Housekeeping task created successfully.');
    } catch (saveError) {
      setError(
        saveError instanceof Error ? saveError.message : 'Unable to create the housekeeping task.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAssignment(taskId: string, nextUserId: string) {
    if (!hotelId) return;

    setActionTaskId(taskId);
    setError('');
    setSuccess('');

    try {
      await requestJson(
        `/api/hotels/${encodeURIComponent(hotelId)}/housekeeping/tasks/${encodeURIComponent(taskId)}/assignment`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            assignedToUserId: nextUserId || null,
          }),
        },
      );

      await loadHotelData(hotelId, currentRole!);
      setSuccess('Task assignment updated successfully.');
    } catch (actionError) {
      setError(
        actionError instanceof Error
          ? actionError.message
          : 'Unable to update the task assignment.',
      );
    } finally {
      setActionTaskId(null);
    }
  }

  async function performTaskAction(taskId: string, action: 'start' | 'complete' | 'cancel') {
    if (!hotelId || !currentRole) return;

    const confirmation =
      action === 'cancel' ? window.confirm('Are you sure you want to cancel this task?') : true;

    if (!confirmation) return;

    setActionTaskId(taskId);
    setError('');
    setSuccess('');

    try {
      await requestJson(
        `/api/hotels/${encodeURIComponent(hotelId)}/housekeeping/tasks/${encodeURIComponent(taskId)}/${action}`,
        { method: 'POST' },
      );

      await loadHotelData(hotelId, currentRole);

      const messages = {
        start: 'Task started. The room has been marked as cleaning.',
        complete: 'Task completed successfully.',
        cancel: 'Task cancelled successfully.',
      };

      setSuccess(messages[action]);
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : `Unable to ${action} this task.`,
      );
    } finally {
      setActionTaskId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading housekeeping...
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ClipboardList className="h-6 w-6 text-[var(--primary)]" />
            <h1 className="text-2xl font-bold tracking-tight">Housekeeping</h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage room cleaning tasks, assignments, and completion.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {memberships.length > 1 && (
            <select
              value={hotelId}
              onChange={(event) => void changeHotel(event.target.value)}
              className="min-w-48 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
            >
              {manageableMemberships.map((membership) => (
                <option key={membership.hotel.id} value={membership.hotel.id}>
                  {membership.hotel.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={() => void refreshTasks()}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-3 py-2 text-sm font-medium hover:bg-[var(--muted)] disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setShowCreateForm((value) => !value)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
            >
              {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showCreateForm ? 'Close form' : 'New task'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-xl border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-700"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="ml-auto"
            aria-label="Dismiss success message"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {showCreateForm && canManage && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="text-lg font-semibold">Create housekeeping task</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create a room cleaning or maintenance-related housekeeping task.
            </p>
          </div>

          <form onSubmit={createTask} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Task title *</span>
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Example: Clean and prepare room"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Room *</span>
                <select
                  required
                  value={roomId}
                  onChange={(event) => setRoomId(event.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5"
                >
                  <option value="">Select a room</option>
                  {activeRooms.map((room) => (
                    <option key={room.id} value={room.id}>
                      Room {room.roomNumber}
                      {room.floor !== null && room.floor !== undefined
                        ? ` — Floor ${room.floor}`
                        : ''}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Priority</span>
                <select
                  value={priority}
                  onChange={(event) => setPriority(event.target.value as TaskPriority)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5"
                >
                  {PRIORITY_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1.5 text-sm">
                <span className="font-medium">Assign employee</span>
                <select
                  value={assignedToUserId}
                  onChange={(event) => setAssignedToUserId(event.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5"
                >
                  <option value="">Leave unassigned</option>
                  {housekeepingStaff.map((member) => {
                    const id = member.user?.id ?? member.userId!;
                    const name =
                      member.user?.fullName ??
                      member.fullName ??
                      member.name ??
                      'Housekeeping employee';

                    return (
                      <option key={id} value={id}>
                        {name}
                      </option>
                    );
                  })}
                </select>
              </label>

              <label className="space-y-1.5 text-sm md:col-span-2">
                <span className="font-medium">Due date and time</span>
                <input
                  type="datetime-local"
                  value={dueAt}
                  onChange={(event) => setDueAt(event.target.value)}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5"
                />
              </label>

              <label className="space-y-1.5 text-sm md:col-span-2">
                <span className="font-medium">Description</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Add instructions for the housekeeping employee..."
                  className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                disabled={saving}
                className="rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-medium"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving || activeRooms.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Create task
              </button>
            </div>

            {activeRooms.length === 0 && (
              <p className="text-sm text-amber-700">
                No rooms are currently available for housekeeping tasks.
              </p>
            )}
          </form>
        </section>
      )}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            label: 'Total tasks',
            value: counts.total,
            icon: ClipboardList,
          },
          {
            label: 'Pending',
            value: counts.pending,
            icon: Clock3,
          },
          {
            label: 'In progress',
            value: counts.inProgress,
            icon: Play,
          },
          {
            label: 'Completed',
            value: counts.completed,
            icon: CheckCircle2,
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">{item.label}</span>
                <Icon className="h-5 w-5 text-[var(--primary)]" />
              </div>
              <p className="mt-3 text-3xl font-bold tabular-nums">{item.value}</p>
            </div>
          );
        })}
      </section>

      <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)] shadow-sm">
        <div className="flex flex-col justify-between gap-3 border-b border-[var(--border)] p-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-semibold">Housekeeping task list</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {isHousekeepingEmployee
                ? 'Tasks assigned to your housekeeping account.'
                : 'Track room cleaning work and employee assignments.'}
            </p>
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as TaskStatus | 'ALL')}
            className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-5 py-16 text-center">
            <ClipboardList className="h-10 w-10 text-muted-foreground/50" />
            <h3 className="mt-3 font-semibold">No housekeeping tasks</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {statusFilter === 'ALL'
                ? 'There are no tasks to display for this hotel yet.'
                : `There are no ${statusLabel(statusFilter)} tasks.`}
            </p>
            {canManage && (
              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Create first task
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {filteredTasks.map((task) => {
              const isBusy = actionTaskId === task.id;
              const canAct =
                canManage ||
                (isHousekeepingEmployee &&
                  task.assignedToUserId !== null &&
                  task.assignedToUserId !== undefined);

              return (
                <article key={task.id} className="space-y-4 p-4 md:p-5">
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold">
                          <Link
                            href={`/hotel/housekeeping/${encodeURIComponent(task.id)}?hotelId=${encodeURIComponent(hotelId)}`}
                            className="hover:text-[var(--primary)] hover:underline"
                          >
                            {task.title}
                          </Link>
                        </h3>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(task.status)}`}
                        >
                          {statusLabel(task.status)}
                        </span>

                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityClass(task.priority)}`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      {task.description && (
                        <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
                          {task.description}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1.5">
                          <BedDouble className="h-4 w-4" />
                          Room {task.room?.roomNumber ?? 'Unknown'}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <UserRound className="h-4 w-4" />
                          {task.assignedTo?.fullName ?? 'Unassigned'}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="h-4 w-4" />
                          Due: {formatDate(task.dueAt)}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-muted-foreground md:text-right">
                      <p>Created {formatDate(task.createdAt)}</p>
                      {task.startedAt && (
                        <p className="mt-1">Started {formatDate(task.startedAt)}</p>
                      )}
                      {task.completedAt && (
                        <p className="mt-1">Completed {formatDate(task.completedAt)}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col justify-between gap-3 border-t border-[var(--border)] pt-3 lg:flex-row lg:items-center">
                    {canManage && (
                      <label className="flex max-w-md flex-1 items-center gap-2 text-sm">
                        <span className="shrink-0 text-muted-foreground">Assign:</span>

                        <select
                          value={task.assignedToUserId ?? ''}
                          disabled={
                            isBusy || task.status === 'COMPLETED' || task.status === 'CANCELLED'
                          }
                          onChange={(event) => void updateAssignment(task.id, event.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2"
                        >
                          <option value="">Unassigned</option>
                          {housekeepingStaff.map((member) => {
                            const id = member.user?.id ?? member.userId!;
                            const name =
                              member.user?.fullName ??
                              member.fullName ??
                              member.name ??
                              'Housekeeping employee';

                            return (
                              <option key={id} value={id}>
                                {name}
                              </option>
                            );
                          })}
                        </select>
                      </label>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {task.status === 'PENDING' && canAct && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void performTaskAction(task.id, 'start')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                          Start task
                        </button>
                      )}

                      {task.status === 'IN_PROGRESS' && canAct && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void performTaskAction(task.id, 'complete')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="h-3.5 w-3.5" />
                          )}
                          Complete
                        </button>
                      )}

                      {canManage && task.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void performTaskAction(task.id, 'cancel')}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-500/5 disabled:opacity-50"
                        >
                          <X className="h-3.5 w-3.5" />
                          Cancel task
                        </button>
                      )}

                      {task.status === 'COMPLETED' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-700">
                          <CheckCircle2 className="h-4 w-4" />
                          Work completed
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock3,
  Loader2,
  Plus,
  RefreshCw,
  Wrench,
  X,
} from 'lucide-react';
import MaintenanceTaskActivity from '../../../../components/maintenance/MaintenanceTaskActivity';

type HotelRole = 'HOTEL_OWNER' | 'HOTEL_MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'HOUSEKEEPING';

type MaintenanceStatus = 'REPORTED' | 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

type MaintenancePriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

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
  };
  fullName?: string;
};

type MaintenanceTask = {
  id: string;
  hotelId: string;
  roomId: string;
  reportedByUserId: string;
  assignedToUserId?: string | null;
  title: string;
  description?: string | null;
  category?: string | null;
  status: MaintenanceStatus;
  priority: MaintenancePriority;
  scheduledFor?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  resolutionNotes?: string | null;
  costMinor?: number | null;
  createdAt: string;
  room?: Room;
  reportedBy?: {
    id: string;
    fullName: string;
  };
  assignedTo?: {
    id: string;
    fullName: string;
  } | null;
  completedBy?: {
    id: string;
    fullName: string;
    email?: string | null;
  } | null;
};

const STATUS_OPTIONS: MaintenanceStatus[] = [
  'REPORTED',
  'SCHEDULED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

const PRIORITY_OPTIONS: MaintenancePriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

function unwrapResponse(value: any): any {
  let result = value;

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
      if (Array.isArray((result as Record<string, unknown>)[key])) {
        return (result as Record<string, unknown>)[key] as T[];
      }
    }

    if (Array.isArray((result as Record<string, unknown>).items)) {
      return (result as { items: T[] }).items;
    }
  }

  return [];
}

async function requestJson<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  const text = await response.text();
  let result: any = {};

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
        : message || `Request failed (${response.status})`,
    );
  }

  return result as T;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not scheduled';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return 'Invalid date';

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function statusLabel(status: MaintenanceStatus) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^\w/, (letter) => letter.toUpperCase());
}

function statusClass(status: MaintenanceStatus) {
  switch (status) {
    case 'COMPLETED':
      return 'bg-green-500/10 text-green-700';
    case 'IN_PROGRESS':
      return 'bg-blue-500/10 text-blue-700';
    case 'CANCELLED':
      return 'bg-slate-500/10 text-slate-600';
    case 'SCHEDULED':
      return 'bg-purple-500/10 text-purple-700';
    default:
      return 'bg-amber-500/10 text-amber-700';
  }
}

function priorityClass(priority: MaintenancePriority) {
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

export default function MaintenancePage() {
  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [currentRole, setCurrentRole] = useState<HotelRole | null>(null);

  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [staff, setStaff] = useState<StaffMember[]>([]);

  const [statusFilter, setStatusFilter] = useState<MaintenanceStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<MaintenancePriority | 'ALL'>('ALL');
  const [taskSearch, setTaskSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionTaskId, setActionTaskId] = useState<string | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [roomId, setRoomId] = useState('');
  const [assignedToUserId, setAssignedToUserId] = useState('');
  const [priority, setPriority] = useState<MaintenancePriority>('NORMAL');
  const [scheduledFor, setScheduledFor] = useState('');

  const [resolutionTask, setResolutionTask] = useState<MaintenanceTask | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [cost, setCost] = useState('');

  const canManage = currentRole === 'HOTEL_OWNER' || currentRole === 'HOTEL_MANAGER';

  const activeRooms = useMemo(
    () =>
      rooms.filter((room) => room.status === 'AVAILABLE'),
    [rooms],
  );

  const activeStaff = useMemo(
    () =>
      staff.filter(
        (member) =>
          member.isActive !== false &&
          ['HOTEL_OWNER', 'HOTEL_MANAGER', 'HOUSEKEEPING'].includes(member.role ?? '') &&
          Boolean(member.user?.id || member.userId),
      ),
    [staff],
  );

  const filteredTasks = useMemo(
    () =>
      tasks.filter(
        (task) =>
          (statusFilter === 'ALL' || task.status === statusFilter) &&
          (priorityFilter === 'ALL' || task.priority === priorityFilter) &&
          (
            !taskSearch.trim() ||
            [
              task.title,
              task.description,
              task.category,
              task.room?.roomNumber,
            ].some((value) => value?.toLowerCase().includes(taskSearch.trim().toLowerCase()))
          ),
      ),
    [tasks, statusFilter, priorityFilter],
  );

  const counts = useMemo(() => {
    const now = Date.now();
    const openTasks = tasks.filter(
      (task) => task.status !== 'COMPLETED' && task.status !== 'CANCELLED',
    );

    return {
      total: tasks.length,
      reported: tasks.filter((task) => task.status === 'REPORTED').length,
      inProgress: tasks.filter((task) => task.status === 'IN_PROGRESS').length,
      completed: tasks.filter((task) => task.status === 'COMPLETED').length,
      urgent: openTasks.filter((task) => task.priority === 'URGENT').length,
      overdue: openTasks.filter(
        (task) =>
          task.scheduledFor &&
          !Number.isNaN(new Date(task.scheduledFor).getTime()) &&
          new Date(task.scheduledFor).getTime() < now,
      ).length,
      totalCostMinor: tasks.reduce(
        (total, task) =>
          total + (task.status === 'COMPLETED' ? Math.max(0, task.costMinor ?? 0) : 0),
        0,
      ),
    };
  }, [tasks]);

  const loadTasks = useCallback(async (selectedHotelId: string) => {
    const result = await requestJson<unknown>(
      `/api/hotels/${encodeURIComponent(selectedHotelId)}/maintenance/tasks`,
    );

    return extractArray<MaintenanceTask>(result, ['tasks']);
  }, []);

  const loadHotelData = useCallback(
    async (selectedHotelId: string, role: HotelRole) => {
      const requests: Promise<unknown>[] = [
        loadTasks(selectedHotelId),
        requestJson(`/api/hotels/${encodeURIComponent(selectedHotelId)}/rooms`),
      ];

      if (role === 'HOTEL_OWNER' || role === 'HOTEL_MANAGER') {
        requests.push(
          requestJson(`/api/hotels/${encodeURIComponent(selectedHotelId)}/staff/members`),
        );
      }

      const results = await Promise.all(requests);

      setTasks(extractArray<MaintenanceTask>(results[0], ['tasks']));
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

      const selectedMembership = allowedMemberships[0];
      const selectedHotelId = selectedMembership.hotel.id;

      setHotelId(selectedHotelId);
      setCurrentRole(selectedMembership.role);

      await loadHotelData(selectedHotelId, selectedMembership.role);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to load maintenance information.',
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
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await loadHotelData(nextHotelId, membership.role);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load this hotel.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshTasks() {
    if (!hotelId) return;

    setRefreshing(true);
    setError('');

    try {
      await loadHotelData(hotelId, currentRole ?? 'HOUSEKEEPING');
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : 'Unable to refresh maintenance tasks.',
      );
    } finally {
      setRefreshing(false);
    }
  }

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !roomId || !title.trim()) {
      setError('Select a room and enter a maintenance task title.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      await requestJson(`/api/hotels/${encodeURIComponent(hotelId)}/maintenance/tasks`, {
        method: 'POST',
        body: JSON.stringify({
          roomId,
          title: title.trim(),
          description: description.trim() || undefined,
          category: category.trim() || undefined,
          priority,
          assignedToUserId: assignedToUserId || undefined,
          scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        }),
      });

      setTitle('');
      setDescription('');
      setCategory('');
      setRoomId('');
      setAssignedToUserId('');
      setPriority('NORMAL');
      setScheduledFor('');
      setShowCreateForm(false);

      await loadHotelData(hotelId, currentRole ?? 'HOTEL_MANAGER');
      setSuccess('Maintenance task created successfully.');
    } catch (createError) {
      setError(
        createError instanceof Error ? createError.message : 'Unable to create maintenance task.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateAssignment(taskId: string, nextAssignedToUserId: string) {
    if (!hotelId) return;

    setActionTaskId(taskId);
    setError('');
    setSuccess('');

    try {
      await requestJson(
        `/api/hotels/${encodeURIComponent(hotelId)}/maintenance/tasks/${encodeURIComponent(taskId)}/assignment`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            assignedToUserId: nextAssignedToUserId || null,
          }),
        },
      );

      await loadHotelData(hotelId, currentRole ?? 'HOTEL_MANAGER');
      setSuccess('Maintenance assignment updated.');
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : 'Unable to update assignment.');
    } finally {
      setActionTaskId(null);
    }
  }

  async function updateStatus(
    task: MaintenanceTask,
    nextStatus: MaintenanceStatus,
    notes?: string,
    costMinor?: number,
  ) {
    if (!hotelId) return;

    setActionTaskId(task.id);
    setError('');
    setSuccess('');

    try {
      await requestJson(
        `/api/hotels/${encodeURIComponent(hotelId)}/maintenance/tasks/${encodeURIComponent(task.id)}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            status: nextStatus,
            resolutionNotes: notes,
            costMinor,
          }),
        },
      );

      setResolutionTask(null);
      setResolutionNotes('');
      setCost('');

      await loadHotelData(hotelId, currentRole ?? 'HOUSEKEEPING');

      setSuccess(
        nextStatus === 'COMPLETED'
          ? 'Task completed. Inspect the room and update its room status separately before making it available.'
          : `Task status changed to ${statusLabel(nextStatus)}.`,
      );
    } catch (actionError) {
      setError(
        actionError instanceof Error ? actionError.message : 'Unable to update maintenance task.',
      );
    } finally {
      setActionTaskId(null);
    }
  }

  async function completeTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!resolutionTask) return;

    const parsedCost = cost.trim() === '' ? undefined : Number(cost);

    if (parsedCost !== undefined && (!Number.isInteger(parsedCost) || parsedCost < 0)) {
      setError('Enter a valid non-negative cost in minor currency units.');
      return;
    }

    await updateStatus(
      resolutionTask,
      'COMPLETED',
      resolutionNotes.trim() || undefined,
      parsedCost,
    );
  }

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
        <span className="ml-3 text-sm text-slate-500">Loading maintenance...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Wrench className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">Maintenance</h1>
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Report, assign, and track hotel maintenance work.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {memberships.length > 1 && (
            <select
              value={hotelId}
              onChange={(event) => void changeHotel(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              {memberships.map((membership) => (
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
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {canManage && (
            <button
              type="button"
              onClick={() => setShowCreateForm((value) => !value)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              {showCreateForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              {showCreateForm ? 'Close form' : 'New task'}
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Total tasks', value: counts.total, icon: Wrench },
          { label: 'Reported', value: counts.reported, icon: AlertCircle },
          { label: 'In progress', value: counts.inProgress, icon: Clock3 },
          { label: 'Completed', value: counts.completed, icon: CheckCircle2 },
          { label: 'Urgent open tasks', value: counts.urgent, icon: AlertCircle },
          { label: 'Overdue tasks', value: counts.overdue, icon: CalendarDays },
          {
            label: 'Recorded repair costs',
            value: `${(counts.totalCostMinor / 100).toLocaleString(undefined, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} ETB`,
            icon: Wrench,
          },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{item.label}</p>
              <item.icon className="h-5 w-5 text-slate-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{item.value}</p>
          </div>
        ))}
      </div>

      {showCreateForm && canManage && (
        <form
          onSubmit={createTask}
          className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
        >
          <h2 className="text-lg font-semibold text-slate-900">Create maintenance task</h2>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Task title *</span>
              <input
                required
                maxLength={150}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Repair bathroom tap"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Room *</span>
              <select
                required
                value={roomId}
                onChange={(event) => setRoomId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                <option value="">Select a room</option>
                {activeRooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    Room {room.roomNumber}
                    {room.floor !== null && room.floor !== undefined
                      ? ` · Floor ${room.floor}`
                      : ''}
                  </option>
                ))}
              </select>
              {activeRooms.length === 0 && (
                <span className="text-xs text-amber-700">
                  No eligible rooms are available for task creation.
                </span>
              )}
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Category</span>
              <input
                maxLength={100}
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                placeholder="Plumbing, electrical, HVAC..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Priority</span>
              <select
                value={priority}
                onChange={(event) => setPriority(event.target.value as MaintenancePriority)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                {PRIORITY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Assign to staff</span>
              <select
                value={assignedToUserId}
                onChange={(event) => setAssignedToUserId(event.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
              >
                <option value="">Unassigned</option>
                {activeStaff.map((member) => {
                  const userId = member.user?.id ?? member.userId ?? '';
                  const name = member.user?.fullName ?? member.fullName ?? 'Staff member';

                  return (
                    <option key={userId} value={userId}>
                      {name}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="font-medium text-slate-700">Schedule date and time</span>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(event) => setScheduledFor(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="space-y-1 text-sm md:col-span-2">
              <span className="font-medium text-slate-700">Description</span>
              <textarea
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Describe the maintenance problem..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || activeRooms.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Create task
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">Maintenance tasks</h2>

        <input
          type="search"
          value={taskSearch}
          onChange={(event) => setTaskSearch(event.target.value)}
          placeholder="Search title, room, category..."
          aria-label="Search maintenance tasks"
          className="min-w-56 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as MaintenanceStatus | 'ALL')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
          <option value="ALL">All statuses</option>
          {STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {statusLabel(status)}
            </option>
          ))}
        </select>

        <select
          value={priorityFilter}
          onChange={(event) =>
            setPriorityFilter(event.target.value as MaintenancePriority | 'ALL')
          }
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          aria-label="Filter maintenance tasks by priority"
        >
          <option value="ALL">All priorities</option>
          {PRIORITY_OPTIONS.map((priority) => (
            <option key={priority} value={priority}>
              {priority.charAt(0) + priority.slice(1).toLowerCase()} priority
            </option>
          ))}
        </select>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Wrench className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 font-medium text-slate-700">No maintenance tasks found</p>
          <p className="mt-1 text-sm text-slate-500">
            Tasks will appear here when maintenance work is reported.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTasks.map((task) => {
            const busy = actionTaskId === task.id;
            const isAssignedUser =
              Boolean(task.assignedToUserId) &&
              task.assignedToUserId === (task.assignedTo?.id ?? '');

            const canWorkOnTask = canManage || isAssignedUser;

            const terminal = task.status === 'COMPLETED' || task.status === 'CANCELLED';

            return (
              <article
                key={task.id}
                className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 md:p-5"
              >
                <div className="flex flex-col justify-between gap-3 md:flex-row">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-slate-900">{task.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(task.status)}`}
                      >
                        {statusLabel(task.status)}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-medium ${priorityClass(task.priority)}`}
                      >
                        {task.priority}
                      </span>
                    </div>

                    <p className="mt-2 text-sm text-slate-500">
                      Room {task.room?.roomNumber ?? 'Unknown'}
                      {task.room?.roomType?.name ? ` · ${task.room.roomType.name}` : ''}
                      {task.category ? ` · ${task.category}` : ''}
                    </p>
                  </div>

                  <div className="text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-4 w-4" />
                      {formatDate(task.scheduledFor)}
                    </div>
                    <p className="mt-1 text-xs">Reported {formatDate(task.createdAt)}</p>
                  </div>
                </div>

                {task.description && (
                  <p className="whitespace-pre-wrap text-sm text-slate-700">{task.description}</p>
                )}

                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <span className="text-slate-500">Assigned to</span>
                    {canManage && !terminal ? (
                      <select
                        value={task.assignedToUserId ?? ''}
                        disabled={busy}
                        onChange={(event) => void updateAssignment(task.id, event.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                      >
                        <option value="">Unassigned</option>
                        {activeStaff.map((member) => {
                          const userId = member.user?.id ?? member.userId ?? '';

                          return (
                            <option key={userId} value={userId}>
                              {member.user?.fullName ?? member.fullName ?? 'Staff member'}
                            </option>
                          );
                        })}
                      </select>
                    ) : (
                      <p className="mt-1 font-medium text-slate-800">
                        {task.assignedTo?.fullName ?? 'Unassigned'}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="text-slate-500">Reported by</span>
                    <p className="mt-1 font-medium text-slate-800">
                      {task.reportedBy?.fullName ?? 'Hotel staff'}
                    </p>
                  </div>
                </div>

                {task.status === 'COMPLETED' && (
                  <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-sm sm:grid-cols-3">
                    <div>
                      <span className="text-slate-500">Completed by</span>
                      <p className="mt-1 font-medium text-slate-800">
                        {task.completedBy?.fullName ?? 'Staff member'}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Completed on</span>
                      <p className="mt-1 font-medium text-slate-800">
                        {formatDate(task.completedAt)}
                      </p>
                    </div>
                    <div>
                      <span className="text-slate-500">Repair cost</span>
                      <p className="mt-1 font-medium text-slate-800">
                        {task.costMinor !== null && task.costMinor !== undefined
                          ? `${(task.costMinor / 100).toFixed(2)} ETB`
                          : 'Not recorded'}
                      </p>
                    </div>
                  </div>
                )}

                {task.resolutionNotes && (
                  <div className="rounded-lg bg-slate-50 p-3 text-sm">
                    <p className="font-medium text-slate-700">Resolution notes</p>
                    <p className="mt-1 whitespace-pre-wrap text-slate-600">
                      {task.resolutionNotes}
                    </p>
                  </div>
                )}

                {hotelId && (
                  <MaintenanceTaskActivity
                    hotelId={hotelId}
                    taskId={task.id}
                  />
                )}

                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                  {canWorkOnTask &&
                    !terminal &&
                    (task.status === 'REPORTED' || task.status === 'SCHEDULED') && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void updateStatus(task, 'IN_PROGRESS')}
                        className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                      >
                        {busy ? 'Updating...' : 'Start work'}
                      </button>
                    )}

                  {canWorkOnTask && task.status === 'IN_PROGRESS' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setResolutionTask(task);
                        setResolutionNotes('');
                        setCost('');
                      }}
                      className="rounded-lg bg-green-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      Complete task
                    </button>
                  )}

                  {canManage && !terminal && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void updateStatus(task, 'CANCELLED')}
                      className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      Cancel task
                    </button>
                  )}

                  {busy && (
                    <span className="inline-flex items-center gap-2 text-sm text-slate-500">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Updating...
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {resolutionTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={completeTask}
            className="w-full max-w-lg space-y-4 rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Complete maintenance task</h2>
              <button
                type="button"
                onClick={() => setResolutionTask(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-sm text-slate-600">{resolutionTask.title}</p>

            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Resolution notes</span>
              <textarea
                rows={4}
                maxLength={2000}
                value={resolutionNotes}
                onChange={(event) => setResolutionNotes(event.target.value)}
                placeholder="Describe the repair or work completed..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </label>

            <label className="block space-y-1 text-sm">
              <span className="font-medium text-slate-700">Cost in minor currency units</span>
              <input
                type="number"
                min="0"
                step="1"
                value={cost}
                onChange={(event) => setCost(event.target.value)}
                placeholder="Optional"
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
              <span className="text-xs text-slate-500">
                Enter the integer minor-unit amount used by the backend.
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResolutionTask(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={actionTaskId === resolutionTask.id}
                className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                Confirm completion
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

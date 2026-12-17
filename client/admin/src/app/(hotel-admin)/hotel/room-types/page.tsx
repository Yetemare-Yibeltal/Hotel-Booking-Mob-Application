'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import RoomTypeImagesManager from '../../../../components/room-types/RoomTypeImagesManager';
import {
  AlertCircle,
  BedDouble,
  Check,
  ChevronDown,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ToggleLeft,
  ToggleRight,
  Users,
  X,
} from 'lucide-react';

type HotelMembership = {
  role: string;
  hotel: {
    id: string;
    slug?: string;
    name: string;
    nameAm?: string | null;
  };
};

type RoomType = {
  id: string;
  hotelId: string;
  name: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  bedConfig?: string | null;
  sizeSqm?: number | null;
  isActive: boolean;
  _count?: {
    rooms?: number;
    bookings?: number;
  };
};

type RoomTypeForm = {
  name: string;
  nameAm: string;
  description: string;
  descriptionAm: string;
  basePrice: string;
  currency: string;
  maxAdults: string;
  maxChildren: string;
  bedConfig: string;
  sizeSqm: string;
};

const EMPTY_FORM: RoomTypeForm = {
  name: '',
  nameAm: '',
  description: '',
  descriptionAm: '',
  basePrice: '',
  currency: 'ETB',
  maxAdults: '2',
  maxChildren: '0',
  bedConfig: '',
  sizeSqm: '',
};

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message;

    if (typeof message === 'string') return message;

    if (Array.isArray(message)) return message.join(', ');
  }

  return fallback;
}

function normalizeRoomTypes(data: unknown): RoomType[] {
  if (Array.isArray(data)) return data as RoomType[];

  if (
    data &&
    typeof data === 'object' &&
    'items' in data &&
    Array.isArray((data as { items: unknown }).items)
  ) {
    return (data as { items: RoomType[] }).items;
  }

  return [];
}

function formatMoney(amountMinor: number, currency: string) {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: currency || 'ETB',
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export default function RoomTypesPage() {
  const router = useRouter();

  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [changingStatusId, setChangingStatusId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
  const [form, setForm] = useState<RoomTypeForm>(EMPTY_FORM);

  const selectedMembership = useMemo(
    () => memberships.find((membership) => membership.hotel.id === hotelId),
    [memberships, hotelId],
  );

  const role = selectedMembership?.role?.toUpperCase() ?? '';

  const canManage = ['HOTEL_OWNER', 'HOTEL_MANAGER', 'OWNER', 'MANAGER'].includes(role);

  const canViewImages = [
    'HOTEL_OWNER',
    'HOTEL_MANAGER',
    'RECEPTIONIST',
    'OWNER',
    'MANAGER',
  ].includes(role);

  const loadRoomTypes = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) return;

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(selectedHotelId)}/room-types`,
        { cache: 'no-store' },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load room types.'));
      }

      setRoomTypes(normalizeRoomTypes(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load room types.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      try {
        setLoading(true);
        setError('');

        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        const profile = await response.json();

        if (!response.ok) {
          throw new Error(getErrorMessage(profile, 'Unable to load your account.'));
        }

        const availableMemberships: HotelMembership[] = Array.isArray(profile?.hotels)
          ? profile.hotels
          : [];

        if (cancelled) return;

        setMemberships(availableMemberships);

        if (availableMemberships.length === 0) {
          setHotelId('');
          setRoomTypes([]);
          setLoading(false);
          return;
        }

        const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');

        const selected =
          availableMemberships.find((membership) => membership.hotel.id === requestedHotelId) ??
          availableMemberships[0];

        setHotelId(selected.hotel.id);

        const roomTypesResponse = await fetch(
          `/api/hotels/${encodeURIComponent(selected.hotel.id)}/room-types`,
          { cache: 'no-store' },
        );

        const roomTypesData: unknown = await roomTypesResponse.json().catch(() => null);

        if (!roomTypesResponse.ok) {
          throw new Error(getErrorMessage(roomTypesData, 'Unable to load room types.'));
        }

        if (!cancelled) {
          setRoomTypes(normalizeRoomTypes(roomTypesData));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : 'Unable to initialize room type management.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [router]);

  const filteredRoomTypes = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return roomTypes.filter((roomType) => {
      const matchesSearch =
        !normalizedSearch ||
        roomType.name.toLowerCase().includes(normalizedSearch) ||
        (roomType.nameAm ?? '').toLowerCase().includes(normalizedSearch) ||
        (roomType.bedConfig ?? '').toLowerCase().includes(normalizedSearch);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && roomType.isActive) ||
        (statusFilter === 'inactive' && !roomType.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [roomTypes, search, statusFilter]);

  const statistics = useMemo(() => {
    return {
      total: roomTypes.length,
      active: roomTypes.filter((item) => item.isActive).length,
      inactive: roomTypes.filter((item) => !item.isActive).length,
      rooms: roomTypes.reduce((total, item) => total + (item._count?.rooms ?? 0), 0),
    };
  }, [roomTypes]);

  function openCreateModal() {
    setEditingRoomType(null);
    setForm(EMPTY_FORM);
    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEditModal(roomType: RoomType) {
    setEditingRoomType(roomType);

    setForm({
      name: roomType.name,
      nameAm: roomType.nameAm ?? '',
      description: roomType.description ?? '',
      descriptionAm: roomType.descriptionAm ?? '',
      basePrice: (roomType.basePriceMinor / 100).toFixed(2),
      currency: roomType.currency || 'ETB',
      maxAdults: String(roomType.maxAdults),
      maxChildren: String(roomType.maxChildren ?? 0),
      bedConfig: roomType.bedConfig ?? '',
      sizeSqm: roomType.sizeSqm ? String(roomType.sizeSqm) : '',
    });

    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function updateForm<K extends keyof RoomTypeForm>(key: K, value: RoomTypeForm[K]) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  async function saveRoomType(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    const price = Number(form.basePrice);
    const adults = Number(form.maxAdults);
    const children = Number(form.maxChildren);
    const size = form.sizeSqm ? Number(form.sizeSqm) : undefined;

    if (!form.name.trim()) {
      setError('Enter a room type name.');
      return;
    }

    if (!Number.isFinite(price) || price < 0 || !Number.isSafeInteger(Math.round(price * 100))) {
      setError('Enter a valid room price.');
      return;
    }

    if (!Number.isInteger(adults) || adults < 1 || adults > 20) {
      setError('Maximum adults must be between 1 and 20.');
      return;
    }

    if (!Number.isInteger(children) || children < 0 || children > 20) {
      setError('Maximum children must be between 0 and 20.');
      return;
    }

    if (size !== undefined && (!Number.isInteger(size) || size < 1 || size > 10000)) {
      setError('Room size must be a whole number between 1 and 10000 square metres.');
      return;
    }

    if (!/^[A-Za-z]{3}$/.test(form.currency.trim())) {
      setError('Currency must be a three-letter code, such as ETB.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      nameAm: form.nameAm.trim() || undefined,
      description: form.description.trim() || undefined,
      descriptionAm: form.descriptionAm.trim() || undefined,
      basePriceMinor: Math.round(price * 100),
      currency: form.currency.trim().toUpperCase(),
      maxAdults: adults,
      maxChildren: children,
      bedConfig: form.bedConfig.trim() || undefined,
      sizeSqm: size,
    };

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const url = editingRoomType
        ? `/api/hotels/${encodeURIComponent(hotelId)}/room-types/${encodeURIComponent(editingRoomType.id)}`
        : `/api/hotels/${encodeURIComponent(hotelId)}/room-types`;

      const response = await fetch(url, {
        method: editingRoomType ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to save the room type.'));
      }

      setModalOpen(false);
      setEditingRoomType(null);
      setForm(EMPTY_FORM);

      await loadRoomTypes(hotelId);

      setSuccess(
        editingRoomType ? 'Room type updated successfully.' : 'Room type created successfully.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the room type.');
    } finally {
      setSaving(false);
    }
  }

  async function changeRoomTypeStatus(roomType: RoomType) {
    if (!canManage || !hotelId || changingStatusId) return;

    const action = roomType.isActive ? 'deactivate' : 'activate';

    const confirmed = window.confirm(
      roomType.isActive
        ? `Deactivate "${roomType.name}"? It will no longer be available as an active room type.`
        : `Activate "${roomType.name}"?`,
    );

    if (!confirmed) return;

    try {
      setChangingStatusId(roomType.id);
      setError('');
      setSuccess('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/room-types/${encodeURIComponent(roomType.id)}/${action}`,
        {
          method: 'PATCH',
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, `Unable to ${action} this room type.`));
      }

      await loadRoomTypes(hotelId);

      setSuccess(
        action === 'activate'
          ? 'Room type activated successfully.'
          : 'Room type deactivated successfully.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update room type status.');
    } finally {
      setChangingStatusId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
              <BedDouble className="h-4 w-4" />
              <span>Hotel Management</span>
              <span>/</span>
              <span className="text-gray-800">Room Types</span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Room Types
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Configure accommodation categories, pricing, and guest capacity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => hotelId && loadRoomTypes(hotelId)}
              disabled={loading || !hotelId}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                onClick={openCreateModal}
                disabled={!hotelId}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Room Type
              </button>
            )}
          </div>
        </div>

        {memberships.length > 1 && (
          <div className="flex flex-col gap-2 sm:max-w-sm">
            <label className="text-sm font-medium text-gray-700">Select hotel</label>

            <div className="relative">
              <select
                value={hotelId}
                onChange={(event) => {
                  const nextHotelId = event.target.value;
                  setHotelId(nextHotelId);
                  setSuccess('');
                  setError('');
                  loadRoomTypes(nextHotelId);
                }}
                className={`${inputClass} appearance-none pr-10`}
              >
                {memberships.map((membership) => (
                  <option key={membership.hotel.id} value={membership.hotel.id}>
                    {membership.hotel.name}
                  </option>
                ))}
              </select>

              <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-gray-400" />
            </div>
          </div>
        )}

        {selectedMembership && (
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            Managing room types for{' '}
            <span className="font-semibold text-gray-900">{selectedMembership.hotel.name}</span>
            <span className="ml-2 text-xs text-gray-400">Role: {selectedMembership.role}</span>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError('')}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <Check className="h-5 w-5 shrink-0" />
            <p>{success}</p>
            <button
              type="button"
              onClick={() => setSuccess('')}
              className="ml-auto"
              aria-label="Dismiss message"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {!loading && memberships.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center">
            <BedDouble className="mx-auto h-10 w-10 text-gray-300" />
            <h2 className="mt-4 text-lg font-semibold text-gray-900">No hotel membership found</h2>
            <p className="mt-2 text-sm text-gray-500">
              Your account does not currently have access to a hotel.
            </p>
          </div>
        )}

        {hotelId && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total room types"
                value={statistics.total}
                icon={<BedDouble className="h-5 w-5" />}
              />
              <StatCard
                label="Active room types"
                value={statistics.active}
                icon={<Check className="h-5 w-5" />}
                tone="green"
              />
              <StatCard
                label="Inactive room types"
                value={statistics.inactive}
                icon={<ToggleLeft className="h-5 w-5" />}
                tone="amber"
              />
              <StatCard
                label="Rooms across types"
                value={statistics.rooms}
                icon={<Users className="h-5 w-5" />}
              />
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">Accommodation categories</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {filteredRoomTypes.length} of {roomTypes.length} room types
                  </p>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search room types..."
                      className={`${inputClass} pl-9 sm:w-64`}
                    />
                  </div>

                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className={`${inputClass} sm:w-40`}
                    aria-label="Filter by status"
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading room types...
                </div>
              ) : filteredRoomTypes.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <BedDouble className="mx-auto h-10 w-10 text-gray-300" />
                  <h3 className="mt-4 font-semibold text-gray-900">
                    {roomTypes.length === 0
                      ? 'No room types created yet'
                      : 'No matching room types'}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500">
                    {roomTypes.length === 0
                      ? 'Create your first room type to start organizing your hotel rooms.'
                      : 'Try changing your search or status filter.'}
                  </p>

                  {canManage && roomTypes.length === 0 && (
                    <button
                      type="button"
                      onClick={openCreateModal}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4" />
                      Create room type
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[850px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-5 py-4 font-semibold">Room type</th>
                        <th className="px-5 py-4 font-semibold">Base price</th>
                        <th className="px-5 py-4 font-semibold">Capacity</th>
                        <th className="px-5 py-4 font-semibold">Rooms</th>
                        <th className="px-5 py-4 font-semibold">Bookings</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                        <th className="px-5 py-4 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {filteredRoomTypes.map((roomType) => (
                        <tr key={roomType.id} className="transition hover:bg-gray-50/70">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-gray-900">{roomType.name}</div>

                            {roomType.nameAm && (
                              <div className="mt-1 text-xs text-gray-500">{roomType.nameAm}</div>
                            )}

                            {roomType.bedConfig && (
                              <div className="mt-1 text-xs text-gray-400">{roomType.bedConfig}</div>
                            )}
                          </td>

                          <td className="px-5 py-4 font-medium text-gray-900">
                            {formatMoney(roomType.basePriceMinor, roomType.currency)}
                            <div className="mt-1 text-xs text-gray-400">Per night</div>
                          </td>

                          <td className="px-5 py-4 text-gray-700">
                            <div>{roomType.maxAdults} adults</div>
                            <div className="mt-1 text-xs text-gray-400">
                              {roomType.maxChildren} children
                            </div>
                          </td>

                          <td className="px-5 py-4 text-gray-700">{roomType._count?.rooms ?? 0}</td>

                          <td className="px-5 py-4 text-gray-700">
                            {roomType._count?.bookings ?? 0}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                                roomType.isActive
                                  ? 'bg-green-50 text-green-700'
                                  : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {roomType.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              {hotelId && canViewImages && (
                                <RoomTypeImagesManager
                                  hotelId={hotelId}
                                  roomTypeId={roomType.id}
                                  roomTypeName={roomType.name}
                                  canManage={canManage}
                                />
                              )}

                              {canManage && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(roomType)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                    Edit
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => changeRoomTypeStatus(roomType)}
                                    disabled={changingStatusId !== null}
                                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium disabled:opacity-50 ${
                                      roomType.isActive
                                        ? 'border border-amber-200 text-amber-700 hover:bg-amber-50'
                                        : 'border border-green-200 text-green-700 hover:bg-green-50'
                                    }`}
                                  >
                                    {changingStatusId === roomType.id ? (
                                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    ) : roomType.isActive ? (
                                      <ToggleLeft className="h-3.5 w-3.5" />
                                    ) : (
                                      <ToggleRight className="h-3.5 w-3.5" />
                                    )}
                                    {roomType.isActive ? 'Deactivate' : 'Activate'}
                                  </button>
                                </>
                              )}

                              {!canManage && (
                                <span className="text-xs text-gray-400">View only</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {!canManage && selectedMembership && (
              <p className="text-xs text-gray-500">
                Your membership role does not allow creating, editing, or changing room type status.
                Contact a hotel owner or manager if changes are needed.
              </p>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
            }
          }}
        >
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingRoomType ? 'Edit room type' : 'Create room type'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure the room category and its standard nightly price.
                </p>
              </div>

              <button
                type="button"
                onClick={() => !saving && setModalOpen(false)}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveRoomType}>
              <div className="max-h-[70vh] space-y-6 overflow-y-auto px-6 py-5">
                <section className="space-y-4">
                  <h3 className="text-sm font-semibold text-gray-900">Basic information</h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Room type name" required>
                      <input
                        required
                        maxLength={100}
                        value={form.name}
                        onChange={(event) => updateForm('name', event.target.value)}
                        placeholder="e.g. Deluxe Double"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Room type name (Amharic)">
                      <input
                        maxLength={100}
                        value={form.nameAm}
                        onChange={(event) => updateForm('nameAm', event.target.value)}
                        placeholder="የክፍል አይነት"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Description">
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={form.description}
                        onChange={(event) => updateForm('description', event.target.value)}
                        placeholder="Describe the room type..."
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Description (Amharic)">
                      <textarea
                        rows={3}
                        maxLength={2000}
                        value={form.descriptionAm}
                        onChange={(event) => updateForm('descriptionAm', event.target.value)}
                        placeholder="የክፍሉን መግለጫ ያስገቡ..."
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                <section className="space-y-4 border-t border-gray-100 pt-5">
                  <h3 className="text-sm font-semibold text-gray-900">Pricing and capacity</h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Base price per night" required>
                      <input
                        required
                        type="number"
                        min="0"
                        step="0.01"
                        value={form.basePrice}
                        onChange={(event) => updateForm('basePrice', event.target.value)}
                        placeholder="1500.00"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Currency" required>
                      <input
                        required
                        maxLength={3}
                        minLength={3}
                        value={form.currency}
                        onChange={(event) =>
                          updateForm('currency', event.target.value.toUpperCase())
                        }
                        placeholder="ETB"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Maximum adults" required>
                      <input
                        required
                        type="number"
                        min="1"
                        max="20"
                        step="1"
                        value={form.maxAdults}
                        onChange={(event) => updateForm('maxAdults', event.target.value)}
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Maximum children">
                      <input
                        type="number"
                        min="0"
                        max="20"
                        step="1"
                        value={form.maxChildren}
                        onChange={(event) => updateForm('maxChildren', event.target.value)}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                <section className="space-y-4 border-t border-gray-100 pt-5">
                  <h3 className="text-sm font-semibold text-gray-900">Room specifications</h3>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Bed configuration">
                      <input
                        maxLength={200}
                        value={form.bedConfig}
                        onChange={(event) => updateForm('bedConfig', event.target.value)}
                        placeholder="e.g. 1 King Bed, 2 Twin Beds"
                        className={inputClass}
                      />
                    </Field>

                    <Field label="Room size (m²)">
                      <input
                        type="number"
                        min="1"
                        max="10000"
                        step="1"
                        value={form.sizeSqm}
                        onChange={(event) => updateForm('sizeSqm', event.target.value)}
                        placeholder="e.g. 35"
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </section>

                {error && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    {error}
                  </div>
                )}
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-gray-100 px-6 py-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {saving ? 'Saving...' : editingRoomType ? 'Save changes' : 'Create room type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone = 'blue',
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
  tone?: 'blue' | 'green' | 'amber';
}) {
  const toneClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    amber: 'bg-amber-50 text-amber-600',
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <div className={`rounded-xl p-2.5 ${toneClasses[tone]}`}>{icon}</div>
      </div>
      <p className="mt-4 text-2xl font-bold tabular-nums text-gray-900">{value.toLocaleString()}</p>
    </div>
  );
}

function Field({
  label,
  required = false,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

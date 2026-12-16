'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Edit, Loader2, RefreshCw, Search, Tag, X } from 'lucide-react';

type HotelMembership = {
  role: string;
  hotel: {
    id: string;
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
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  isActive: boolean;
  _count?: {
    rooms?: number;
    bookings?: number;
  };
};

type RateForm = {
  amount: string;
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
  try {
    return new Intl.NumberFormat('en-ET', {
      style: 'currency',
      currency: currency || 'ETB',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency || 'ETB'}`;
  }
}

export default function PricingPage() {
  const router = useRouter();

  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
  const [form, setForm] = useState<RateForm>({ amount: '' });

  const selectedMembership = useMemo(
    () => memberships.find((item) => item.hotel.id === hotelId),
    [memberships, hotelId],
  );

  const role = selectedMembership?.role?.toLowerCase() ?? '';

  const canManage = role.includes('owner') || role.includes('manager');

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
        throw new Error(getErrorMessage(data, 'Unable to load room pricing.'));
      }

      setRoomTypes(normalizeRoomTypes(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load room pricing.');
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
          availableMemberships.find((item) => item.hotel.id === requestedHotelId) ??
          availableMemberships[0];

        setHotelId(selected.hotel.id);

        const roomTypesResponse = await fetch(
          `/api/hotels/${encodeURIComponent(selected.hotel.id)}/room-types`,
          { cache: 'no-store' },
        );

        const roomTypesData: unknown = await roomTypesResponse.json().catch(() => null);

        if (!roomTypesResponse.ok) {
          throw new Error(getErrorMessage(roomTypesData, 'Unable to load room pricing.'));
        }

        if (!cancelled) {
          setRoomTypes(normalizeRoomTypes(roomTypesData));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to initialize pricing management.');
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
    const query = search.trim().toLowerCase();

    return roomTypes.filter((roomType) => {
      const matchesSearch =
        !query ||
        roomType.name.toLowerCase().includes(query) ||
        (roomType.nameAm ?? '').toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && roomType.isActive) ||
        (statusFilter === 'inactive' && !roomType.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [roomTypes, search, statusFilter]);

  const activeCount = roomTypes.filter((item) => item.isActive).length;

  const totalRooms = roomTypes.reduce((total, item) => total + (item._count?.rooms ?? 0), 0);

  const averageRate =
    roomTypes.length > 0
      ? Math.round(
          roomTypes.reduce((total, item) => total + item.basePriceMinor, 0) / roomTypes.length,
        )
      : 0;

  function openEditor(roomType: RoomType) {
    setError('');
    setSuccess('');
    setEditingRoomType(roomType);

    setForm({
      amount: (roomType.basePriceMinor / 100).toFixed(2),
    });
  }

  function closeEditor() {
    if (saving) return;

    setEditingRoomType(null);
    setForm({ amount: '' });
  }

  async function saveRate() {
    if (!editingRoomType || !hotelId) return;

    const amount = Number(form.amount);

    if (!form.amount.trim() || !Number.isFinite(amount) || amount < 0) {
      setError('Enter a valid non-negative nightly price.');
      return;
    }

    const amountMinor = Math.round(amount * 100);

    if (!Number.isSafeInteger(amountMinor)) {
      setError('The entered price is too large.');
      return;
    }

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/room-types/${encodeURIComponent(editingRoomType.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            basePriceMinor: amountMinor,
          }),
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to update the nightly rate.'));
      }

      setRoomTypes((current) =>
        current.map((item) =>
          item.id === editingRoomType.id
            ? {
                ...item,
                basePriceMinor: amountMinor,
              }
            : item,
        ),
      );

      setSuccess(`Nightly rate updated for ${editingRoomType.name}.`);
      setEditingRoomType(null);
      setForm({ amount: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the nightly rate.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Tag className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">Room Pricing</h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Manage the default nightly rate for each accommodation category.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadRoomTypes(hotelId)}
          disabled={loading || !hotelId}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh rates
        </button>
      </div>

      {memberships.length > 1 && (
        <div className="max-w-sm">
          <label className="mb-2 block text-sm font-medium text-gray-700">Select hotel</label>
          <select
            value={hotelId}
            onChange={(event) => {
              const nextHotelId = event.target.value;
              setHotelId(nextHotelId);
              setSuccess('');
              setError('');
              void loadRoomTypes(nextHotelId);
            }}
            className={inputClass}
          >
            {memberships.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <Check className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{success}</p>
        </div>
      )}

      {!loading && memberships.length === 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <Tag className="mx-auto h-10 w-10 text-gray-400" />
          <h2 className="mt-3 font-semibold text-gray-900">No hotel membership found</h2>
          <p className="mt-1 text-sm text-gray-500">
            You need an active hotel membership to manage room pricing.
          </p>
        </div>
      )}

      {hotelId && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Room categories</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{roomTypes.length}</p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Active categories</p>
              <p className="mt-2 text-2xl font-bold text-green-700">{activeCount}</p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Physical rooms</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">{totalRooms}</p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white p-5">
              <p className="text-sm text-gray-500">Average base rate</p>
              <p className="mt-2 text-xl font-bold text-gray-900">
                {roomTypes.length > 0 ? formatMoney(averageRate, roomTypes[0].currency) : '—'}
              </p>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
            <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold text-gray-900">Nightly base rates</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Default prices configured for your room categories.
                </p>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search categories..."
                    className={`${inputClass} pl-9 sm:w-56`}
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className={inputClass}
                >
                  <option value="all">All categories</option>
                  <option value="active">Active only</option>
                  <option value="inactive">Inactive only</option>
                </select>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading room rates...
              </div>
            ) : filteredRoomTypes.length === 0 ? (
              <div className="p-12 text-center">
                <Tag className="mx-auto h-9 w-9 text-gray-300" />
                <p className="mt-3 font-medium text-gray-900">No room categories found</p>
                <p className="mt-1 text-sm text-gray-500">
                  Create room categories first, or adjust your search.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Room category</th>
                      <th className="px-5 py-3 font-semibold">Guest capacity</th>
                      <th className="px-5 py-3 font-semibold">Physical rooms</th>
                      <th className="px-5 py-3 font-semibold">Base nightly rate</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredRoomTypes.map((roomType) => (
                      <tr key={roomType.id} className="hover:bg-gray-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-gray-900">{roomType.name}</p>
                          {roomType.nameAm && (
                            <p className="mt-0.5 text-xs text-gray-500">{roomType.nameAm}</p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {roomType.maxAdults} adults
                          {roomType.maxChildren > 0 ? `, ${roomType.maxChildren} children` : ''}
                        </td>

                        <td className="px-5 py-4 text-sm text-gray-600">
                          {roomType._count?.rooms ?? 0}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-bold text-gray-900">
                            {formatMoney(roomType.basePriceMinor, roomType.currency)}
                          </p>
                          <p className="text-xs text-gray-500">Per night</p>
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                              roomType.isActive
                                ? 'bg-green-50 text-green-700'
                                : 'bg-gray-100 text-gray-600'
                            }`}
                          >
                            {roomType.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-right">
                          {canManage ? (
                            <button
                              type="button"
                              onClick={() => openEditor(roomType)}
                              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
                            >
                              <Edit className="h-4 w-4" />
                              Edit rate
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">View only</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
              Showing {filteredRoomTypes.length} of {roomTypes.length} room categories.
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4 text-sm text-blue-800">
            <p className="font-semibold">Pricing information</p>
            <p className="mt-1">
              These are default nightly room rates. Changing a base rate updates the room category's
              stored price. Seasonal rates, date-specific discounts, and promotional pricing are not
              configured on this page.
            </p>
          </div>
        </>
      )}

      {editingRoomType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Edit nightly rate</h2>
                <p className="mt-1 text-sm text-gray-500">{editingRoomType.name}</p>
              </div>

              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-6">
              <label className="mb-2 block text-sm font-medium text-gray-700">
                Nightly price ({editingRoomType.currency})
              </label>

              <input
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                value={form.amount}
                onChange={(event) => setForm({ amount: event.target.value })}
                className={inputClass}
                placeholder="Enter nightly price"
                autoFocus
              />

              <p className="mt-2 text-xs text-gray-500">
                Enter the full currency amount. For example, 1500.00 ETB.
              </p>
            </div>

            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeEditor}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={saveRate}
                disabled={saving || !canManage}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                Save rate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

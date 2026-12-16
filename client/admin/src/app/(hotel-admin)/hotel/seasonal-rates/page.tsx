'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Tag,
  ToggleLeft,
  ToggleRight,
  X,
} from 'lucide-react';

type Membership = {
  role: string;
  hotel: { id: string; name: string; nameAm?: string | null };
};

type RoomType = {
  id: string;
  name: string;
  currency?: string;
  basePriceMinor?: number;
};

type SeasonalRate = {
  id: string;
  roomTypeId: string;
  name: string;
  startDate: string;
  endDate: string;
  pricePerNightMinor: number;
  isActive: boolean;
  roomType?: RoomType;
};

type RateForm = {
  roomTypeId: string;
  name: string;
  startDate: string;
  endDate: string;
  price: string;
};

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

const emptyForm: RateForm = {
  roomTypeId: '',
  name: '',
  startDate: '',
  endDate: '',
  price: '',
};

function readMessage(data: unknown, fallback: string): string {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}

async function readResponse(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

function normalizeList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (typeof data === 'object' && data !== null) {
    const value = data as { items?: unknown; data?: unknown };
    if (Array.isArray(value.items)) return value.items as T[];
    if (Array.isArray(value.data)) return value.data as T[];
  }
  return [];
}

function formatMoney(minor: number, currency = 'ETB') {
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(minor / 100);
}

function dateOnly(value: string) {
  return value.slice(0, 10);
}

export default function SeasonalRatesPage() {
  const router = useRouter();

  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rates, setRates] = useState<SeasonalRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deactivatingId, setDeactivatingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRate, setEditingRate] = useState<SeasonalRate | null>(null);
  const [form, setForm] = useState<RateForm>(emptyForm);

  const selectedMembership = useMemo(
    () => memberships.find((item) => item.hotel.id === hotelId),
    [memberships, hotelId],
  );
  const role = selectedMembership?.role?.toUpperCase() ?? '';
  const canManage = role.includes('OWNER') || role.includes('MANAGER');

  const activeCount = rates.filter((rate) => rate.isActive).length;
  const inactiveCount = rates.length - activeCount;

  const filteredRates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rates.filter((rate) => {
      const matchesSearch =
        !query ||
        rate.name.toLowerCase().includes(query) ||
        (rate.roomType?.name ?? '').toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && rate.isActive) ||
        (statusFilter === 'inactive' && !rate.isActive);
      return matchesSearch && matchesStatus;
    });
  }, [rates, search, statusFilter]);

  const loadData = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) return;
    setLoading(true);
    setError('');

    try {
      const [ratesResponse, roomsResponse] = await Promise.all([
        fetch(`/api/hotels/${encodeURIComponent(selectedHotelId)}/seasonal-rates`, { cache: 'no-store' }),
        fetch(`/api/hotels/${encodeURIComponent(selectedHotelId)}/room-types`, { cache: 'no-store' }),
      ]);

      const [ratesData, roomsData] = await Promise.all([
        readResponse(ratesResponse),
        readResponse(roomsResponse),
      ]);

      if (!ratesResponse.ok) throw new Error(readMessage(ratesData, 'Unable to load seasonal rates.'));
      if (!roomsResponse.ok) throw new Error(readMessage(roomsData, 'Unable to load room categories.'));

      setRates(normalizeList<SeasonalRate>(ratesData));
      setRoomTypes(normalizeList<RoomType>(roomsData));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load seasonal rates.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        const data = await readResponse(response);
        if (!response.ok) throw new Error(readMessage(data, 'Unable to load your hotel account.'));

        const profile = data as { hotels?: Membership[] };
        const items = Array.isArray(profile.hotels) ? profile.hotels : [];
        if (cancelled) return;

        setMemberships(items);
        if (items.length) setHotelId(items[0].hotel.id);
        else setError('You do not have access to any hotel.');
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Unable to initialize the page.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    initialize();
    return () => { cancelled = true; };
  }, [router]);

  useEffect(() => {
    if (hotelId) loadData(hotelId);
  }, [hotelId, loadData]);

  function openCreate() {
    setEditingRate(null);
    setForm({ ...emptyForm, roomTypeId: roomTypes[0]?.id ?? '' });
    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEdit(rate: SeasonalRate) {
    setEditingRate(rate);
    setForm({
      roomTypeId: rate.roomTypeId,
      name: rate.name,
      startDate: dateOnly(rate.startDate),
      endDate: dateOnly(rate.endDate),
      price: (rate.pricePerNightMinor / 100).toFixed(2),
    });
    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hotelId || !canManage) return;

    const amount = Number(form.price);
    if (!form.roomTypeId) return setError('Select a room category.');
    if (!form.name.trim()) return setError('Enter a seasonal rate name.');
    if (!form.startDate || !form.endDate || form.endDate < form.startDate) {
      return setError('Choose a valid date range. The end date must be on or after the start date.');
    }
    if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(amount * 100)) {
      return setError('Enter a positive ETB price with up to two decimal places.');
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        roomTypeId: form.roomTypeId,
        name: form.name.trim(),
        startDate: form.startDate,
        endDate: form.endDate,
        pricePerNightMinor: Math.round(amount * 100),
      };

      const url = editingRate
        ? `/api/hotels/${encodeURIComponent(hotelId)}/seasonal-rates/${encodeURIComponent(editingRate.id)}`
        : `/api/hotels/${encodeURIComponent(hotelId)}/seasonal-rates`;

      const response = await fetch(url, {
        method: editingRate ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await readResponse(response);
      if (!response.ok) throw new Error(readMessage(data, 'Unable to save seasonal rate.'));

      setModalOpen(false);
      setEditingRate(null);
      setForm(emptyForm);
      await loadData(hotelId);
      setSuccess(editingRate ? 'Seasonal rate updated successfully.' : 'Seasonal rate created successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save seasonal rate.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDeactivate(rate: SeasonalRate) {
    if (!hotelId || !canManage || !rate.isActive) return;
    if (!window.confirm(`Deactivate "${rate.name}"? It will no longer affect booking prices.`)) return;

    setDeactivatingId(rate.id);
    setError('');
    setSuccess('');
    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/seasonal-rates/${encodeURIComponent(rate.id)}/deactivate`,
        { method: 'PATCH' },
      );
      const data = await readResponse(response);
      if (!response.ok) throw new Error(readMessage(data, 'Unable to deactivate seasonal rate.'));
      await loadData(hotelId);
      setSuccess(`${rate.name} was deactivated.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to deactivate seasonal rate.');
    } finally {
      setDeactivatingId('');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-700">
              <CalendarDays size={16} /> Hotel Management
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
              Seasonal Rates
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              Set date-based nightly prices for each room category. Matching seasonal prices are automatically applied to availability and booking totals.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => hotelId && loadData(hotelId)}
              disabled={loading || !hotelId}
              className={`${buttonClass} border border-gray-200 bg-white text-gray-700 hover:bg-gray-100`}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Refresh
            </button>
            {canManage && (
              <button
                type="button"
                onClick={openCreate}
                disabled={loading || roomTypes.length === 0}
                className={`${buttonClass} bg-blue-600 text-white shadow-sm hover:bg-blue-700`}
              >
                <Plus size={17} /> Add Seasonal Rate
              </button>
            )}
          </div>
        </header>

        {memberships.length > 1 && (
          <div className="max-w-sm">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Hotel</label>
            <select className={inputClass} value={hotelId} onChange={(event) => setHotelId(event.target.value)}>
              {memberships.map((membership) => (
                <option key={membership.hotel.id} value={membership.hotel.id}>{membership.hotel.name}</option>
              ))}
            </select>
          </div>
        )}

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <X size={18} className="mt-0.5 shrink-0" /> <p>{error}</p>
          </div>
        )}
        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> <p>{success}</p>
          </div>
        )}

        {!loading && memberships.length === 0 && (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
            <Tag className="mx-auto h-10 w-10 text-gray-400" />
            <h2 className="mt-3 font-semibold text-gray-900">No hotel membership found</h2>
            <p className="mt-1 text-sm text-gray-500">An active hotel membership is required to manage seasonal rates.</p>
          </div>
        )}

        {hotelId && (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Total seasonal rates</p>
                <p className="mt-2 text-2xl font-bold text-gray-900">{rates.length}</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Active rates</p>
                <p className="mt-2 text-2xl font-bold text-green-700">{activeCount}</p>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-white p-5">
                <p className="text-sm text-gray-500">Inactive rates</p>
                <p className="mt-2 text-2xl font-bold text-gray-700">{inactiveCount}</p>
              </div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
              <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-semibold text-gray-900">Rate calendar</h2>
                  <p className="mt-1 text-sm text-gray-500">Date ranges and nightly prices by room category.</p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search rates or rooms..."
                      className={`${inputClass} pl-9 sm:w-60`}
                    />
                  </div>
                  <select className={inputClass} value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}>
                    <option value="all">All rates</option>
                    <option value="active">Active only</option>
                    <option value="inactive">Inactive only</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="flex items-center justify-center gap-3 p-12 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" /> Loading seasonal rates...
                </div>
              ) : filteredRates.length === 0 ? (
                <div className="p-12 text-center">
                  <CalendarDays className="mx-auto h-10 w-10 text-gray-300" />
                  <h3 className="mt-3 font-semibold text-gray-900">No seasonal rates found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    {rates.length === 0 ? 'Create a seasonal rate to introduce date-based pricing.' : 'Try changing your search or filter.'}
                  </p>
                  {canManage && rates.length === 0 && roomTypes.length > 0 && (
                    <button type="button" onClick={openCreate} className={`${buttonClass} mt-4 bg-blue-600 text-white hover:bg-blue-700`}>
                      <Plus size={16} /> Create first rate
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-5 py-3 font-semibold">Season / event</th>
                        <th className="px-5 py-3 font-semibold">Room category</th>
                        <th className="px-5 py-3 font-semibold">Date range</th>
                        <th className="px-5 py-3 font-semibold">Nightly price</th>
                        <th className="px-5 py-3 font-semibold">Status</th>
                        {canManage && <th className="px-5 py-3 text-right font-semibold">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredRates.map((rate) => (
                        <tr key={rate.id} className="hover:bg-gray-50/70">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-gray-900">{rate.name}</div>
                            <div className="mt-1 text-xs text-gray-400">Seasonal pricing</div>
                          </td>
                          <td className="px-5 py-4 text-gray-700">{rate.roomType?.name ?? roomTypes.find((room) => room.id === rate.roomTypeId)?.name ?? 'Room category'}</td>
                          <td className="px-5 py-4 text-gray-600">
                            <div className="flex items-center gap-2"><CalendarDays size={15} className="text-gray-400" />{dateOnly(rate.startDate)} – {dateOnly(rate.endDate)}</div>
                          </td>
                          <td className="px-5 py-4 font-semibold text-gray-900">
                            {formatMoney(rate.pricePerNightMinor, rate.roomType?.currency ?? 'ETB')}
                            <span className="ml-1 text-xs font-normal text-gray-400">/ night</span>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${rate.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                              {rate.isActive ? <CheckCircle2 size={13} /> : <Clock size={13} />}
                              {rate.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </td>
                          {canManage && (
                            <td className="px-5 py-4">
                              <div className="flex justify-end gap-2">
                                <button type="button" onClick={() => openEdit(rate)} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-100">
                                  <Edit3 size={14} /> Edit
                                </button>
                                {rate.isActive && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeactivate(rate)}
                                    disabled={deactivatingId === rate.id}
                                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                                  >
                                    {deactivatingId === rate.id ? <Loader2 size={14} className="animate-spin" /> : <ToggleRight size={14} />}
                                    Deactivate
                                  </button>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {!canManage && (
              <p className="text-sm text-gray-500">You have view-only access. Contact a hotel owner or manager to change seasonal rates.</p>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/50 p-4">
          <div className="my-8 w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-950">{editingRate ? 'Edit seasonal rate' : 'Create seasonal rate'}</h2>
                <p className="mt-1 text-sm text-gray-500">Configure a room-specific price and date range.</p>
              </div>
              <button type="button" onClick={() => !saving && setModalOpen(false)} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700" aria-label="Close dialog">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Room category</label>
                <select required className={inputClass} value={form.roomTypeId} onChange={(event) => setForm({ ...form, roomTypeId: event.target.value })}>
                  <option value="">Select room category</option>
                  {roomTypes.map((room) => <option key={room.id} value={room.id}>{room.name}</option>)}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Season or event name</label>
                <input required maxLength={100} className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Holiday season, Timkat, New Year" />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">Start date</label>
                  <input required type="date" className={inputClass} value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">End date</label>
                  <input required type="date" min={form.startDate || undefined} className={inputClass} value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">Nightly price (ETB)</label>
                <input required type="number" min="0.01" step="0.01" inputMode="decimal" className={inputClass} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="e.g. 2500.00" />
                <p className="mt-1 text-xs text-gray-500">Enter the full nightly price in ETB, not the base-rate difference.</p>
              </div>

              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

              <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
                <button type="button" onClick={() => !saving && setModalOpen(false)} disabled={saving} className={`${buttonClass} border border-gray-200 text-gray-700 hover:bg-gray-50`}>
                  Cancel
                </button>
                <button type="submit" disabled={saving} className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}>
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  {saving ? 'Saving...' : editingRate ? 'Save changes' : 'Create rate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

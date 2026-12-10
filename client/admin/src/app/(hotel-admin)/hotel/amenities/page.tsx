'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  CircleDollarSign,
  Edit,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wifi,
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

type HotelAssignment = {
  id: string;
  hotelId: string;
  amenityId: string;
  isAvailable: boolean;
  isIncluded: boolean;
  extraChargeMinor: number | null;
  notes: string | null;
};

type Amenity = {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  category: string;
  isActive: boolean;
  hotelAssignment: HotelAssignment | null;
};

type AmenityForm = {
  amenityId: string;
  isAvailable: boolean;
  isIncluded: boolean;
  extraCharge: string;
  notes: string;
};

type FilterType = 'all' | 'assigned' | 'unassigned';

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

const emptyForm: AmenityForm = {
  amenityId: '',
  isAvailable: true,
  isIncluded: true,
  extraCharge: '',
  notes: '',
};

function getErrorMessage(data: unknown, fallback: string): string {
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

function normalizeAmenities(data: unknown): Amenity[] {
  if (Array.isArray(data)) return data as Amenity[];

  if (
    typeof data === 'object' &&
    data !== null &&
    'items' in data &&
    Array.isArray((data as { items: unknown }).items)
  ) {
    return (data as { items: Amenity[] }).items;
  }

  return [];
}

function formatCharge(amountMinor: number | null): string {
  if (amountMinor === null) return 'No additional charge';

  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency: 'ETB',
    minimumFractionDigits: 2,
  }).format(amountMinor / 100);
}

function formatCategory(category: string): string {
  return category
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

export default function AmenitiesPage() {
  const router = useRouter();

  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [amenities, setAmenities] = useState<Amenity[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<FilterType>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingAmenity, setEditingAmenity] = useState<Amenity | null>(null);
  const [form, setForm] = useState<AmenityForm>(emptyForm);

  const selectedMembership = useMemo(
    () => memberships.find((membership) => membership.hotel.id === hotelId),
    [memberships, hotelId],
  );

  const role = selectedMembership?.role?.toUpperCase() ?? '';
  const canManage = role.includes('OWNER') || role.includes('MANAGER');

  const assignedAmenities = useMemo(
    () => amenities.filter((amenity) => amenity.hotelAssignment !== null),
    [amenities],
  );

  const availableCatalog = useMemo(
    () => amenities.filter((amenity) => amenity.hotelAssignment === null),
    [amenities],
  );

  const categories = useMemo(
    () => [...new Set(amenities.map((amenity) => amenity.category))].sort(),
    [amenities],
  );

  const filteredAmenities = useMemo(() => {
    const query = search.trim().toLowerCase();

    return amenities.filter((amenity) => {
      const matchesSearch =
        !query ||
        amenity.name.toLowerCase().includes(query) ||
        amenity.slug.toLowerCase().includes(query) ||
        (amenity.nameAm ?? '').toLowerCase().includes(query);

      const matchesCategory = categoryFilter === 'all' || amenity.category === categoryFilter;

      const isAssigned = amenity.hotelAssignment !== null;

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'assigned' && isAssigned) ||
        (statusFilter === 'unassigned' && !isAssigned);

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [amenities, search, categoryFilter, statusFilter]);

  const loadAmenities = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(selectedHotelId)}/amenities`, {
        cache: 'no-store',
      });

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load hotel amenities.'));
      }

      setAmenities(normalizeAmenities(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel amenities.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        const data = await readResponse(response);

        if (!response.ok) {
          throw new Error(getErrorMessage(data, 'Unable to load your hotel account.'));
        }

        const profile = data as {
          hotels?: HotelMembership[];
        };

        const hotelMemberships = Array.isArray(profile.hotels) ? profile.hotels : [];

        if (cancelled) return;

        setMemberships(hotelMemberships);

        if (hotelMemberships.length > 0) {
          setHotelId(hotelMemberships[0].hotel.id);
        } else {
          setError('You do not have access to any hotel.');
          setLoading(false);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to initialize the amenities page.');
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    if (hotelId) {
      loadAmenities(hotelId);
    }
  }, [hotelId, loadAmenities]);

  function openAddModal() {
    setEditingAmenity(null);

    setForm({
      ...emptyForm,
      amenityId: availableCatalog[0]?.id ?? '',
    });

    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEditModal(amenity: Amenity) {
    const assignment = amenity.hotelAssignment;

    if (!assignment) return;

    setEditingAmenity(amenity);

    setForm({
      amenityId: amenity.id,
      isAvailable: assignment.isAvailable,
      isIncluded: assignment.isIncluded,
      extraCharge:
        assignment.extraChargeMinor !== null ? (assignment.extraChargeMinor / 100).toFixed(2) : '',
      notes: assignment.notes ?? '',
    });

    setError('');
    setSuccess('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingAmenity(null);
    setForm(emptyForm);
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    if (!editingAmenity && !form.amenityId) {
      setError('Please select an amenity from the catalog.');
      return;
    }

    const chargeValue = form.extraCharge.trim();
    const parsedCharge = chargeValue === '' ? null : Number(chargeValue);

    if (
      parsedCharge !== null &&
      (!Number.isFinite(parsedCharge) ||
        parsedCharge < 0 ||
        !Number.isSafeInteger(parsedCharge * 100))
    ) {
      setError('Enter a valid non-negative ETB amount with up to two decimals.');
      return;
    }

    if (form.isIncluded && parsedCharge !== null && parsedCharge > 0) {
      setError('An included amenity cannot have an additional charge.');
      return;
    }

    const extraChargeMinor = parsedCharge === null ? null : Math.round(parsedCharge * 100);

    const payload = {
      isAvailable: form.isAvailable,
      isIncluded: form.isIncluded,
      extraChargeMinor,
      notes: form.notes.trim() || null,
    };

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const isEditing = editingAmenity !== null;

      const response = await fetch(
        isEditing
          ? `/api/hotels/${encodeURIComponent(hotelId)}/amenities/${encodeURIComponent(editingAmenity.id)}`
          : `/api/hotels/${encodeURIComponent(hotelId)}/amenities`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(isEditing ? payload : { amenityId: form.amenityId, ...payload }),
        },
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to save the amenity.'));
      }

      setModalOpen(false);
      setEditingAmenity(null);
      setForm(emptyForm);

      await loadAmenities(hotelId);

      setSuccess(
        isEditing
          ? 'Amenity settings updated successfully.'
          : 'Amenity added to your hotel successfully.',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the amenity.');
    } finally {
      setSaving(false);
    }
  }

  async function handleRemove(amenity: Amenity) {
    if (!hotelId || !canManage) return;

    const confirmed = window.confirm(
      `Remove "${amenity.name}" from this hotel? This will not delete it from the shared amenity catalog.`,
    );

    if (!confirmed) return;

    setDeletingId(amenity.id);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/amenities/${encodeURIComponent(amenity.id)}`,
        { method: 'DELETE' },
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to remove the amenity.'));
      }

      await loadAmenities(hotelId);
      setSuccess(`${amenity.name} was removed from this hotel.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove the amenity.');
    } finally {
      setDeletingId('');
    }
  }

  async function handleAvailabilityToggle(amenity: Amenity) {
    if (!hotelId || !canManage || !amenity.hotelAssignment) return;

    const nextAvailability = !amenity.hotelAssignment.isAvailable;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/amenities/${encodeURIComponent(amenity.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isAvailable: nextAvailability }),
        },
      );

      const data = await readResponse(response);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to update amenity availability.'));
      }

      await loadAmenities(hotelId);
      setSuccess(`${amenity.name} availability updated.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update amenity availability.');
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-blue-700">
              <Sparkles size={16} />
              Hotel Management
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-gray-950 sm:text-3xl">
              Hotel Amenities
            </h1>

            <p className="mt-2 max-w-2xl text-sm text-gray-500">
              Manage the facilities and services available to your guests. Configure availability,
              included services, and additional charges.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => hotelId && loadAmenities(hotelId)}
              disabled={loading || !hotelId}
              className={`${buttonClass} border border-gray-200 bg-white text-gray-700 hover:bg-gray-100`}
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>

            {canManage && (
              <button
                type="button"
                onClick={openAddModal}
                disabled={availableCatalog.length === 0 || loading}
                className={`${buttonClass} bg-blue-600 text-white shadow-sm hover:bg-blue-700`}
              >
                <Plus size={17} />
                Add Amenity
              </button>
            )}
          </div>
        </div>

        {memberships.length > 1 && (
          <div className="max-w-sm">
            <label className="mb-2 block text-sm font-medium text-gray-700">Select hotel</label>
            <select
              value={hotelId}
              onChange={(event) => {
                setHotelId(event.target.value);
                setSuccess('');
                setError('');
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

        {!canManage && selectedMembership && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>
              You can view this hotel&apos;s amenities, but only hotel owners and managers can make
              changes.
            </p>
          </div>
        )}

        {error && (
          <div className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <p>{error}</p>
            <button
              type="button"
              onClick={() => setError('')}
              className="ml-auto"
              aria-label="Dismiss error"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <p>{success}</p>
            <button
              type="button"
              onClick={() => setSuccess('')}
              className="ml-auto"
              aria-label="Dismiss success message"
            >
              <X size={17} />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">Assigned Amenities</p>
              <span className="rounded-xl bg-blue-50 p-2 text-blue-600">
                <Sparkles size={19} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-950">{assignedAmenities.length}</p>
            <p className="mt-1 text-xs text-gray-500">Amenities configured for this hotel</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">Currently Available</p>
              <span className="rounded-xl bg-green-50 p-2 text-green-600">
                <CheckCircle2 size={19} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-950">
              {assignedAmenities.filter((amenity) => amenity.hotelAssignment?.isAvailable).length}
            </p>
            <p className="mt-1 text-xs text-gray-500">Services currently offered to guests</p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-gray-500">Catalog Remaining</p>
              <span className="rounded-xl bg-purple-50 p-2 text-purple-600">
                <Wifi size={19} />
              </span>
            </div>
            <p className="mt-3 text-3xl font-bold text-gray-950">{availableCatalog.length}</p>
            <p className="mt-1 text-xs text-gray-500">Amenities available to add</p>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search amenities by name..."
                className={`${inputClass} pl-10`}
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
              className={`${inputClass} lg:w-52`}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {formatCategory(category)}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as FilterType)}
              className={`${inputClass} lg:w-48`}
            >
              <option value="all">All amenities</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Not assigned</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Amenity Catalog</h2>
            <p className="mt-1 text-sm text-gray-500">
              {filteredAmenities.length} result
              {filteredAmenities.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-gray-200 bg-white">
            <div className="text-center">
              <Loader2 size={30} className="mx-auto animate-spin text-blue-600" />
              <p className="mt-3 text-sm text-gray-500">Loading hotel amenities...</p>
            </div>
          </div>
        ) : filteredAmenities.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
            <Wifi size={35} className="mx-auto text-gray-300" />
            <h3 className="mt-4 text-base font-semibold text-gray-900">No amenities found</h3>
            <p className="mt-2 text-sm text-gray-500">Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredAmenities.map((amenity) => {
              const assignment = amenity.hotelAssignment;
              const isAssigned = assignment !== null;

              return (
                <div
                  key={amenity.id}
                  className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-blue-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                        <Wifi size={21} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="font-semibold text-gray-950">{amenity.name}</h3>

                        {amenity.nameAm && (
                          <p className="mt-1 text-sm text-gray-500">{amenity.nameAm}</p>
                        )}
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                        isAssigned ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                      }`}
                    >
                      {isAssigned ? 'Assigned' : 'Not assigned'}
                    </span>
                  </div>

                  <div className="mt-4">
                    <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
                      {formatCategory(amenity.category)}
                    </span>
                  </div>

                  {isAssigned && assignment ? (
                    <>
                      <div className="mt-5 space-y-3 border-t border-gray-100 pt-4">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-gray-500">Availability</span>
                          <span
                            className={`font-semibold ${
                              assignment.isAvailable ? 'text-green-700' : 'text-gray-500'
                            }`}
                          >
                            {assignment.isAvailable ? 'Available' : 'Unavailable'}
                          </span>
                        </div>

                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="text-gray-500">Pricing</span>
                          <span className="font-semibold text-gray-800">
                            {assignment.isIncluded
                              ? 'Included'
                              : formatCharge(assignment.extraChargeMinor)}
                          </span>
                        </div>

                        {assignment.notes && (
                          <p className="rounded-lg bg-gray-50 p-3 text-xs leading-5 text-gray-600">
                            {assignment.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-auto flex flex-wrap gap-2 border-t border-gray-100 pt-4">
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleAvailabilityToggle(amenity)}
                              className={`${buttonClass} flex-1 border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`}
                            >
                              {assignment.isAvailable ? (
                                <>
                                  <X size={15} />
                                  Disable
                                </>
                              ) : (
                                <>
                                  <Check size={15} />
                                  Enable
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditModal(amenity)}
                              className={`${buttonClass} border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100`}
                              aria-label={`Edit ${amenity.name}`}
                            >
                              <Edit size={16} />
                              Edit
                            </button>

                            <button
                              type="button"
                              onClick={() => handleRemove(amenity)}
                              disabled={deletingId === amenity.id}
                              className={`${buttonClass} border border-red-200 bg-white px-3 text-red-600 hover:bg-red-50`}
                              aria-label={`Remove ${amenity.name}`}
                            >
                              {deletingId === amenity.id ? (
                                <Loader2 size={16} className="animate-spin" />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="mt-auto border-t border-gray-100 pt-5">
                      <p className="mb-3 text-sm text-gray-500">
                        This amenity is not currently offered by this hotel.
                      </p>

                      {canManage && (
                        <button
                          type="button"
                          onClick={() => {
                            setForm({
                              ...emptyForm,
                              amenityId: amenity.id,
                            });
                            setEditingAmenity(null);
                            setError('');
                            setSuccess('');
                            setModalOpen(true);
                          }}
                          disabled={saving}
                          className={`${buttonClass} w-full bg-blue-600 text-white hover:bg-blue-700`}
                        >
                          <Plus size={16} />
                          Add to Hotel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {modalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-gray-950/50 p-4"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <div className="my-auto w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-950">
                    {editingAmenity ? 'Edit Amenity' : 'Add Hotel Amenity'}
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Configure how this amenity is offered to your guests.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                  aria-label="Close modal"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSave} className="mt-6 space-y-5">
                {!editingAmenity && (
                  <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">
                      Select amenity
                    </label>

                    <select
                      required
                      value={form.amenityId}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          amenityId: event.target.value,
                        }))
                      }
                      className={inputClass}
                    >
                      <option value="">Choose an amenity</option>
                      {availableCatalog
                        .filter((amenity) => amenity.id === form.amenityId || !editingAmenity)
                        .map((amenity) => (
                          <option key={amenity.id} value={amenity.id}>
                            {amenity.name} — {formatCategory(amenity.category)}
                          </option>
                        ))}
                    </select>
                  </div>
                )}

                <div className="rounded-xl border border-gray-200 p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Available to guests</p>
                      <p className="mt-1 text-xs text-gray-500">
                        Guests can currently use this amenity.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={form.isAvailable}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          isAvailable: event.target.checked,
                        }))
                      }
                      className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </label>
                </div>

                <div className="rounded-xl border border-gray-200 p-4">
                  <label className="flex cursor-pointer items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-gray-900">Included in room price</p>
                      <p className="mt-1 text-xs text-gray-500">
                        No separate charge is applied to guests.
                      </p>
                    </div>

                    <input
                      type="checkbox"
                      checked={form.isIncluded}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          isIncluded: event.target.checked,
                          extraCharge: event.target.checked ? '' : current.extraCharge,
                        }))
                      }
                      className="h-5 w-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </label>
                </div>

                {!form.isIncluded && (
                  <div>
                    <label className="mb-2 flex items-center gap-2 text-sm font-medium text-gray-700">
                      <CircleDollarSign size={16} />
                      Additional charge (ETB)
                    </label>

                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.extraCharge}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          extraCharge: event.target.value,
                        }))
                      }
                      placeholder="e.g. 150.00"
                      className={inputClass}
                    />

                    <p className="mt-1 text-xs text-gray-500">
                      Leave empty if there is no additional charge.
                    </p>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    Guest information / internal notes
                  </label>

                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={form.notes}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Add useful details about this amenity..."
                    className={inputClass}
                  />

                  <p className="mt-1 text-right text-xs text-gray-400">{form.notes.length}/1000</p>
                </div>

                <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
                    className={`${buttonClass} border border-gray-200 bg-white text-gray-700 hover:bg-gray-50`}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving || (!editingAmenity && !form.amenityId)}
                    className={`${buttonClass} bg-blue-600 text-white hover:bg-blue-700`}
                  >
                    {saving ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        {editingAmenity ? 'Save Changes' : 'Add Amenity'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

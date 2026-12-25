'use client';

import { useCallback, useEffect, useState } from 'react';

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
  hotels: HotelAssignment[];
};

type AmenityForm = {
  isAvailable: boolean;
  isIncluded: boolean;
  extraCharge: string;
  notes: string;
};

const emptyForm: AmenityForm = {
  isAvailable: true,
  isIncluded: true,
  extraCharge: '',
  notes: '',
};

function getMessage(data: unknown, fallback: string) {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}

async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(getMessage(data, 'The request could not be completed.'));
  }

  return data as T;
}

export default function PlatformHotelAmenityManager({ hotelId }: { hotelId: string }) {
  const [amenities, setAmenities] = useState<Amenity[]>([]);
  const [selectedAmenityId, setSelectedAmenityId] = useState('');
  const [newForm, setNewForm] = useState<AmenityForm>(emptyForm);
  const [editForms, setEditForms] = useState<Record<string, AmenityForm>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const baseUrl = `/api/platform/hotels/${encodeURIComponent(hotelId)}/amenities`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(baseUrl, { cache: 'no-store' });
      const data = await readResponse<Amenity[]>(response);

      const items = Array.isArray(data) ? data : [];
      setAmenities(items);

      setEditForms((current) => {
        const next: Record<string, AmenityForm> = {};

        for (const amenity of items) {
          const assignment = amenity.hotels?.[0];

          if (assignment) {
            next[assignment.id] = {
              isAvailable: assignment.isAvailable,
              isIncluded: assignment.isIncluded,
              extraCharge:
                assignment.extraChargeMinor == null
                  ? ''
                  : String(assignment.extraChargeMinor / 100),
              notes: assignment.notes ?? '',
            };
          }
        }

        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel amenities.');
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const assignedAmenities = amenities.filter((amenity) => amenity.hotels?.length > 0);

  const unassignedAmenities = amenities.filter((amenity) => amenity.hotels?.length === 0);

  function updateNewForm<K extends keyof AmenityForm>(field: K, value: AmenityForm[K]) {
    setNewForm((current) => ({ ...current, [field]: value }));
  }

  function updateEditForm<K extends keyof AmenityForm>(
    assignmentId: string,
    field: K,
    value: AmenityForm[K],
  ) {
    setEditForms((current) => ({
      ...current,
      [assignmentId]: {
        ...current[assignmentId],
        [field]: value,
      },
    }));
  }

  function buildPayload(form: AmenityForm) {
    const extraCharge = form.extraCharge.trim() ? Number(form.extraCharge) : null;

    if (extraCharge !== null && (!Number.isFinite(extraCharge) || extraCharge < 0)) {
      throw new Error('Enter a valid non-negative additional charge.');
    }

    if (!form.isIncluded && extraCharge === null) {
      return {
        isAvailable: form.isAvailable,
        isIncluded: false,
        extraChargeMinor: null,
        notes: form.notes.trim() || null,
      };
    }

    if (form.isIncluded && extraCharge !== null && extraCharge > 0) {
      throw new Error('An included amenity cannot have an additional charge.');
    }

    return {
      isAvailable: form.isAvailable,
      isIncluded: form.isIncluded,
      extraChargeMinor: extraCharge === null ? null : Math.round(extraCharge * 100),
      notes: form.notes.trim() || null,
    };
  }

  async function addAmenity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedAmenityId) {
      setError('Select an amenity from the catalog.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amenityId: selectedAmenityId,
          ...buildPayload(newForm),
        }),
      });

      await readResponse(response);

      setSelectedAmenityId('');
      setNewForm(emptyForm);
      setNotice('Amenity assigned to the hotel.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign amenity.');
    } finally {
      setSaving(false);
    }
  }

  async function updateAmenity(assignmentId: string, form: AmenityForm) {
    setSaving(true);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${baseUrl}/${assignmentId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(buildPayload(form)),
      });

      await readResponse(response);
      setNotice('Amenity assignment updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update amenity.');
    } finally {
      setSaving(false);
    }
  }

  async function removeAmenity(amenity: Amenity) {
    const assignment = amenity.hotels?.[0];
    if (!assignment) return;

    if (!window.confirm(`Remove "${amenity.name}" from this hotel?`)) {
      return;
    }

    setRemovingId(assignment.id);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${baseUrl}/${assignment.id}`, {
        method: 'DELETE',
      });

      await readResponse(response);
      setNotice('Amenity removed from the hotel.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove amenity.');
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Hotel amenities</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage amenities assigned to this hotel and their charges.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          Refresh
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {notice && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </p>
      )}

      {loading ? (
        <p className="py-8 text-center text-sm text-slate-500">Loading amenities...</p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Catalog amenities</p>
              <p className="mt-1 text-2xl font-semibold">{amenities.length}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Assigned</p>
              <p className="mt-1 text-2xl font-semibold">{assignedAmenities.length}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">Available to assign</p>
              <p className="mt-1 text-2xl font-semibold">{unassignedAmenities.length}</p>
            </div>
          </div>

          <form onSubmit={addAmenity} className="space-y-4 rounded-lg border border-slate-200 p-4">
            <h3 className="font-semibold text-slate-900">Assign catalog amenity</h3>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Amenity
                <select
                  value={selectedAmenityId}
                  onChange={(event) => setSelectedAmenityId(event.target.value)}
                  required
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
                >
                  <option value="">Select an amenity</option>
                  {unassignedAmenities.map((amenity) => (
                    <option key={amenity.id} value={amenity.id}>
                      {amenity.name} — {amenity.category}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm font-medium text-slate-700">
                Additional charge (ETB)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={newForm.extraCharge}
                  disabled={newForm.isIncluded}
                  onChange={(event) => updateNewForm('extraCharge', event.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 disabled:bg-slate-100"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-5">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={newForm.isAvailable}
                  onChange={(event) => updateNewForm('isAvailable', event.target.checked)}
                />
                Available
              </label>

              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={newForm.isIncluded}
                  onChange={(event) => updateNewForm('isIncluded', event.target.checked)}
                />
                Included in room price
              </label>
            </div>

            <label className="block text-sm font-medium text-slate-700">
              Notes
              <textarea
                maxLength={1000}
                rows={2}
                value={newForm.notes}
                onChange={(event) => updateNewForm('notes', event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
                placeholder="Optional amenity details"
              />
            </label>

            <button
              type="submit"
              disabled={saving || unassignedAmenities.length === 0}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Assign amenity'}
            </button>

            {unassignedAmenities.length === 0 && (
              <p className="text-sm text-slate-500">
                All active catalog amenities are already assigned.
              </p>
            )}
          </form>

          <div className="space-y-4">
            <h3 className="font-semibold text-slate-900">Assigned amenities</h3>

            {assignedAmenities.length === 0 ? (
              <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
                No amenities have been assigned to this hotel.
              </p>
            ) : (
              assignedAmenities.map((amenity) => {
                const assignment = amenity.hotels[0];
                const form = editForms[assignment.id] ?? emptyForm;

                return (
                  <article
                    key={assignment.id}
                    className="space-y-4 rounded-lg border border-slate-200 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h4 className="font-semibold text-slate-900">{amenity.name}</h4>
                        {amenity.nameAm && (
                          <p className="text-sm text-slate-500">{amenity.nameAm}</p>
                        )}
                        <p className="mt-1 text-xs text-slate-500">
                          {amenity.category} · {amenity.slug}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          form.isAvailable
                            ? 'bg-green-100 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {form.isAvailable ? 'Available' : 'Unavailable'}
                      </span>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="text-sm font-medium text-slate-700">
                        Additional charge (ETB)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          disabled={form.isIncluded}
                          value={form.extraCharge}
                          onChange={(event) =>
                            updateEditForm(assignment.id, 'extraCharge', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 disabled:bg-slate-100"
                        />
                      </label>

                      <label className="text-sm font-medium text-slate-700">
                        Notes
                        <input
                          maxLength={1000}
                          value={form.notes}
                          onChange={(event) =>
                            updateEditForm(assignment.id, 'notes', event.target.value)
                          }
                          className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-5">
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.isAvailable}
                          onChange={(event) =>
                            updateEditForm(assignment.id, 'isAvailable', event.target.checked)
                          }
                        />
                        Available
                      </label>

                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input
                          type="checkbox"
                          checked={form.isIncluded}
                          onChange={(event) =>
                            updateEditForm(assignment.id, 'isIncluded', event.target.checked)
                          }
                        />
                        Included in room price
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void updateAmenity(assignment.id, form)}
                        className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-600 disabled:opacity-50"
                      >
                        Save changes
                      </button>

                      <button
                        type="button"
                        disabled={removingId === assignment.id}
                        onClick={() => void removeAmenity(amenity)}
                        className="rounded-lg border border-red-200 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        {removingId === assignment.id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </section>
  );
}

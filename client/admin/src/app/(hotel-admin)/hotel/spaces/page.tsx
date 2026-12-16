'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Edit,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Users,
  X,
  Loader2,
  Building2,
} from 'lucide-react';

type Membership = {
  role: string;
  hotel: {
    id: string;
    name: string;
    slug?: string;
  };
};

type Space = {
  id: string;
  name: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  category: string;
  capacity: number;
  location?: string | null;
  pricePerHourMinor?: number | null;
  pricePerDayMinor?: number | null;
  currency: string;
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
  isAvailable: boolean;
  _count?: {
    bookings: number;
  };
};

type SpaceBooking = {
  id: string;
  customerName: string;
  customerPhone?: string | null;
  customerEmail?: string | null;
  startAt: string;
  endAt: string;
  guestCount: number;
  totalAmountMinor: number;
  status: string;
  notes?: string | null;
};

type SpaceForm = {
  name: string;
  nameAm: string;
  description: string;
  descriptionAm: string;
  category: string;
  capacity: string;
  location: string;
  hourlyPrice: string;
  dailyPrice: string;
  currency: string;
  isAvailable: boolean;
};

type BookingForm = {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  startAt: string;
  endAt: string;
  guestCount: string;
  totalAmount: string;
  notes: string;
};

const CATEGORIES = [
  ['CONFERENCE_HALL', 'Conference hall'],
  ['EVENT_HALL', 'Event hall'],
  ['RESTAURANT', 'Restaurant'],
  ['SWIMMING_POOL', 'Swimming pool'],
  ['GYM', 'Gym'],
  ['SPA', 'Spa'],
  ['OTHER', 'Other'],
];

const BOOKING_STATUSES = ['PENDING', 'CONFIRMED', 'CANCELLED', 'REJECTED', 'COMPLETED', 'NO_SHOW'];

const EMPTY_SPACE_FORM: SpaceForm = {
  name: '',
  nameAm: '',
  description: '',
  descriptionAm: '',
  category: 'CONFERENCE_HALL',
  capacity: '50',
  location: '',
  hourlyPrice: '',
  dailyPrice: '',
  currency: 'ETB',
  isAvailable: true,
};

const EMPTY_BOOKING_FORM: BookingForm = {
  customerName: '',
  customerPhone: '',
  customerEmail: '',
  startAt: '',
  endAt: '',
  guestCount: '1',
  totalAmount: '',
  notes: '',
};

const inputClass =
  'w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50';

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}

function normalizeList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === 'object' && 'items' in data) {
    const items = (data as { items?: unknown }).items;
    if (Array.isArray(items)) return items as T[];
  }
  return [];
}

function formatMoney(minor?: number | null, currency = 'ETB') {
  if (minor === null || minor === undefined) return 'Not set';
  return new Intl.NumberFormat('en-ET', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(minor / 100);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-ET', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function Field({
  label,
  children,
  required = false,
}: {
  label: string;
  children: ReactNode;
  required?: boolean;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-gray-700">
        {label} {required && <span className="text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <span className="rounded-xl bg-blue-50 p-2.5 text-blue-600">{icon}</span>
      </div>
      <div className="mt-3 text-3xl font-bold tracking-tight text-gray-900">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACTIVE: 'bg-green-50 text-green-700',
    CONFIRMED: 'bg-green-50 text-green-700',
    COMPLETED: 'bg-blue-50 text-blue-700',
    PENDING: 'bg-amber-50 text-amber-700',
    MAINTENANCE: 'bg-amber-50 text-amber-700',
    CANCELLED: 'bg-gray-100 text-gray-600',
    REJECTED: 'bg-red-50 text-red-700',
    NO_SHOW: 'bg-red-50 text-red-700',
    INACTIVE: 'bg-gray-100 text-gray-600',
  };

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
        styles[status] ?? 'bg-gray-100 text-gray-600'
      }`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}

export default function SpacesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [bookings, setBookings] = useState<SpaceBooking[]>([]);
  const [selectedSpace, setSelectedSpace] = useState<Space | null>(null);

  const [loading, setLoading] = useState(true);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const [spaceModalOpen, setSpaceModalOpen] = useState(false);
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [editingSpace, setEditingSpace] = useState<Space | null>(null);
  const [spaceForm, setSpaceForm] = useState<SpaceForm>(EMPTY_SPACE_FORM);
  const [bookingForm, setBookingForm] = useState<BookingForm>(EMPTY_BOOKING_FORM);
  const [changingBookingId, setChangingBookingId] = useState<string | null>(null);

  const selectedMembership = memberships.find((item) => item.hotel.id === hotelId);
  const canManage =
    selectedMembership?.role?.toLowerCase() === 'hotel_owner' ||
    selectedMembership?.role?.toLowerCase() === 'hotel_manager' ||
    selectedMembership?.role?.toLowerCase() === 'owner' ||
    selectedMembership?.role?.toLowerCase() === 'manager';

  const loadSpaces = useCallback(
    async (id: string) => {
      if (!id) return;

      setLoading(true);
      setError('');

      try {
        const response = await fetch(`/api/hotels/${encodeURIComponent(id)}/spaces`, {
          cache: 'no-store',
        });
        const data: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          if (response.status === 401) {
            router.push('/login');
            return;
          }
          throw new Error(getErrorMessage(data, 'Unable to load hotel spaces.'));
        }

        setSpaces(normalizeList<Space>(data));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load hotel spaces.');
        setSpaces([]);
      } finally {
        setLoading(false);
      }
    },
    [router],
  );

  const loadBookings = useCallback(async (id: string, spaceId: string) => {
    if (!id || !spaceId) return;

    setBookingsLoading(true);

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(id)}/spaces/${encodeURIComponent(spaceId)}/bookings`,
        { cache: 'no-store' },
      );
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load reservations.'));
      }

      setBookings(normalizeList<SpaceBooking>(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load reservations.');
      setBookings([]);
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      setLoading(true);

      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });
        const data = await response.json().catch(() => null);

        if (!response.ok) {
          router.push('/login');
          return;
        }

        const available = normalizeList<Membership>(data?.hotels ?? data?.memberships ?? []);
        if (cancelled) return;

        setMemberships(available);

        const requestedHotelId = searchParams.get('hotelId');
        const initialHotel =
          available.find((item) => item.hotel.id === requestedHotelId) ?? available[0];

        if (initialHotel) {
          setHotelId(initialHotel.hotel.id);
        } else {
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setError('Unable to load your hotel membership.');
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  useEffect(() => {
    if (hotelId) {
      setSelectedSpace(null);
      setBookings([]);
      loadSpaces(hotelId);
    }
  }, [hotelId, loadSpaces]);

  const filteredSpaces = useMemo(() => {
    const query = search.trim().toLowerCase();

    return spaces.filter((space) => {
      const matchesSearch =
        !query ||
        space.name.toLowerCase().includes(query) ||
        (space.location ?? '').toLowerCase().includes(query) ||
        space.category.toLowerCase().includes(query);

      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'available' && space.status === 'ACTIVE' && space.isAvailable) ||
        (statusFilter === 'unavailable' && (space.status !== 'ACTIVE' || !space.isAvailable));

      return matchesSearch && matchesStatus;
    });
  }, [spaces, search, statusFilter]);

  const statistics = useMemo(
    () => ({
      total: spaces.length,
      active: spaces.filter((space) => space.status === 'ACTIVE').length,
      available: spaces.filter((space) => space.status === 'ACTIVE' && space.isAvailable).length,
      reservations: spaces.reduce((total, space) => total + (space._count?.bookings ?? 0), 0),
    }),
    [spaces],
  );

  function updateSpaceForm<K extends keyof SpaceForm>(key: K, value: SpaceForm[K]) {
    setSpaceForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateSpace() {
    setEditingSpace(null);
    setSpaceForm(EMPTY_SPACE_FORM);
    setError('');
    setSpaceModalOpen(true);
  }

  function openEditSpace(space: Space) {
    setEditingSpace(space);
    setSpaceForm({
      name: space.name,
      nameAm: space.nameAm ?? '',
      description: space.description ?? '',
      descriptionAm: space.descriptionAm ?? '',
      category: space.category,
      capacity: String(space.capacity),
      location: space.location ?? '',
      hourlyPrice:
        space.pricePerHourMinor == null ? '' : (space.pricePerHourMinor / 100).toFixed(2),
      dailyPrice: space.pricePerDayMinor == null ? '' : (space.pricePerDayMinor / 100).toFixed(2),
      currency: space.currency || 'ETB',
      isAvailable: space.isAvailable,
    });
    setError('');
    setSpaceModalOpen(true);
  }

  async function saveSpace(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    const capacity = Number(spaceForm.capacity);
    const hourly = spaceForm.hourlyPrice.trim() === '' ? null : Number(spaceForm.hourlyPrice);
    const daily = spaceForm.dailyPrice.trim() === '' ? null : Number(spaceForm.dailyPrice);

    if (!spaceForm.name.trim()) {
      setError('Enter a venue name.');
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 100000) {
      setError('Capacity must be a whole number between 1 and 100,000.');
      return;
    }

    if (
      (hourly !== null && (!Number.isFinite(hourly) || hourly < 0)) ||
      (daily !== null && (!Number.isFinite(daily) || daily < 0))
    ) {
      setError('Enter valid non-negative prices.');
      return;
    }

    if (hourly === null && daily === null) {
      setError('Set at least an hourly or daily price.');
      return;
    }

    if (!/^[A-Za-z]{3}$/.test(spaceForm.currency.trim())) {
      setError('Currency must be a three-letter code, such as ETB.');
      return;
    }

    const payload = {
      name: spaceForm.name.trim(),
      nameAm: spaceForm.nameAm.trim() || undefined,
      description: spaceForm.description.trim() || undefined,
      descriptionAm: spaceForm.descriptionAm.trim() || undefined,
      category: spaceForm.category,
      capacity,
      location: spaceForm.location.trim() || undefined,
      pricePerHourMinor: hourly === null ? null : Math.round(hourly * 100),
      pricePerDayMinor: daily === null ? null : Math.round(daily * 100),
      currency: spaceForm.currency.trim().toUpperCase(),
      isAvailable: spaceForm.isAvailable,
    };

    try {
      setSaving(true);
      setError('');
      setSuccess('');

      const url = editingSpace
        ? `/api/hotels/${encodeURIComponent(hotelId)}/spaces/${encodeURIComponent(editingSpace.id)}`
        : `/api/hotels/${encodeURIComponent(hotelId)}/spaces`;

      const response = await fetch(url, {
        method: editingSpace ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to save the venue.'));
      }

      setSpaceModalOpen(false);
      await loadSpaces(hotelId);
      setSuccess(editingSpace ? 'Venue updated successfully.' : 'Venue created successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the venue.');
    } finally {
      setSaving(false);
    }
  }

  async function deactivateSpace(space: Space) {
    if (!hotelId || !canManage) return;

    if (!window.confirm(`Deactivate "${space.name}"? It will no longer accept reservations.`)) {
      return;
    }

    try {
      setError('');
      setSuccess('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/spaces/${encodeURIComponent(space.id)}/deactivate`,
        { method: 'PATCH' },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to deactivate this venue.'));
      }

      if (selectedSpace?.id === space.id) setSelectedSpace(null);
      await loadSpaces(hotelId);
      setSuccess('Venue deactivated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to deactivate this venue.');
    }
  }

  function openReservations(space: Space) {
    setSelectedSpace(space);
    setError('');
    setBookingForm(EMPTY_BOOKING_FORM);
    loadBookings(hotelId, space.id);
  }

  async function createBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId || !selectedSpace || !canManage) return;

    const guestCount = Number(bookingForm.guestCount);
    const amount = Number(bookingForm.totalAmount);

    if (!bookingForm.customerName.trim()) {
      setError('Enter the customer name.');
      return;
    }

    if (!bookingForm.startAt || !bookingForm.endAt) {
      setError('Select both reservation start and end times.');
      return;
    }

    const start = new Date(bookingForm.startAt);
    const end = new Date(bookingForm.endAt);

    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      setError('Reservation end time must be later than its start time.');
      return;
    }

    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > selectedSpace.capacity) {
      setError(`Guest count must be between 1 and ${selectedSpace.capacity}.`);
      return;
    }

    if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(Math.round(amount * 100))) {
      setError('Enter a valid reservation amount.');
      return;
    }

    try {
      setSaving(true);
      setError('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/spaces/${encodeURIComponent(selectedSpace.id)}/bookings`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: bookingForm.customerName.trim(),
            customerPhone: bookingForm.customerPhone.trim() || undefined,
            customerEmail: bookingForm.customerEmail.trim() || undefined,
            startAt: start.toISOString(),
            endAt: end.toISOString(),
            guestCount,
            totalAmountMinor: Math.round(amount * 100),
            notes: bookingForm.notes.trim() || undefined,
          }),
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to create the reservation.'));
      }

      setBookingModalOpen(false);
      setBookingForm(EMPTY_BOOKING_FORM);
      await loadBookings(hotelId, selectedSpace.id);
      await loadSpaces(hotelId);
      setSuccess('Reservation created successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create the reservation.');
    } finally {
      setSaving(false);
    }
  }

  async function updateBookingStatus(booking: SpaceBooking, status: string) {
    if (!hotelId || !selectedSpace || !canManage) return;

    try {
      setChangingBookingId(booking.id);
      setError('');

      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/spaces/${encodeURIComponent(selectedSpace.id)}/bookings/${encodeURIComponent(booking.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status }),
        },
      );

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to update reservation status.'));
      }

      await loadBookings(hotelId, selectedSpace.id);
      setSuccess('Reservation status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update reservation status.');
    } finally {
      setChangingBookingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
              <Building2 className="h-4 w-4" />
              <span>Hotel Management</span>
              <span>/</span>
              <span className="text-gray-800">Spaces</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
              Spaces & Venues
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Manage conference halls, event venues, restaurants, pools, gyms, and reservations.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => hotelId && loadSpaces(hotelId)}
              disabled={loading || !hotelId}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            {canManage && (
              <button
                type="button"
                onClick={openCreateSpace}
                disabled={!hotelId}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
              >
                <Plus className="h-4 w-4" />
                Add Space
              </button>
            )}
          </div>
        </div>

        {memberships.length > 1 && (
          <div className="sm:max-w-sm">
            <Field label="Select hotel">
              <div className="relative">
                <select
                  value={hotelId}
                  onChange={(event) => {
                    setHotelId(event.target.value);
                    setSelectedSpace(null);
                    setSuccess('');
                    setError('');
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
            </Field>
          </div>
        )}

        {selectedMembership && (
          <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600">
            Managing spaces for{' '}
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
            <Building2 className="mx-auto h-10 w-10 text-gray-300" />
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
                label="Total spaces"
                value={statistics.total}
                icon={<Building2 className="h-5 w-5" />}
              />
              <StatCard
                label="Active spaces"
                value={statistics.active}
                icon={<Check className="h-5 w-5" />}
              />
              <StatCard
                label="Available now"
                value={statistics.available}
                icon={<Clock className="h-5 w-5" />}
              />
              <StatCard
                label="Reservations"
                value={statistics.reservations}
                icon={<CalendarDays className="h-5 w-5" />}
              />
            </div>

            <div className="rounded-2xl border border-gray-200 bg-white shadow-sm">
              <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-semibold text-gray-900">Hotel spaces</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    {filteredSpaces.length} of {spaces.length} venues
                  </p>
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search spaces..."
                      className={`${inputClass} pl-9 sm:w-64`}
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                    className={`${inputClass} sm:w-44`}
                    aria-label="Filter spaces"
                  >
                    <option value="all">All spaces</option>
                    <option value="available">Available</option>
                    <option value="unavailable">Unavailable</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading spaces...
                </div>
              ) : filteredSpaces.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <Building2 className="mx-auto h-10 w-10 text-gray-300" />
                  <h3 className="mt-4 font-semibold text-gray-900">
                    {spaces.length === 0 ? 'No spaces created yet' : 'No matching spaces'}
                  </h3>
                  <p className="mt-2 text-sm text-gray-500">
                    {spaces.length === 0
                      ? 'Create your first venue to start managing its availability and reservations.'
                      : 'Try changing your search or filter.'}
                  </p>
                  {canManage && spaces.length === 0 && (
                    <button
                      type="button"
                      onClick={openCreateSpace}
                      className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-4 w-4" />
                      Create first space
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[950px] text-left text-sm">
                    <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                      <tr>
                        <th className="px-5 py-4 font-semibold">Venue</th>
                        <th className="px-5 py-4 font-semibold">Category</th>
                        <th className="px-5 py-4 font-semibold">Capacity</th>
                        <th className="px-5 py-4 font-semibold">Hourly / Daily</th>
                        <th className="px-5 py-4 font-semibold">Reservations</th>
                        <th className="px-5 py-4 font-semibold">Status</th>
                        <th className="px-5 py-4 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredSpaces.map((space) => (
                        <tr key={space.id} className="transition hover:bg-gray-50/70">
                          <td className="px-5 py-4">
                            <div className="font-semibold text-gray-900">{space.name}</div>
                            {space.nameAm && (
                              <div className="mt-1 text-xs text-gray-500">{space.nameAm}</div>
                            )}
                            {space.location && (
                              <div className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                                <MapPin className="h-3 w-3" />
                                {space.location}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            {space.category.replaceAll('_', ' ')}
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="h-4 w-4 text-gray-400" />
                              {space.capacity}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-gray-700">
                            <div>{formatMoney(space.pricePerHourMinor, space.currency)} / hour</div>
                            <div className="mt-1 text-xs text-gray-400">
                              {formatMoney(space.pricePerDayMinor, space.currency)} / day
                            </div>
                          </td>
                          <td className="px-5 py-4 text-gray-700">{space._count?.bookings ?? 0}</td>
                          <td className="px-5 py-4">
                            <div className="space-y-1">
                              <StatusBadge status={space.status} />
                              <div className="text-xs text-gray-400">
                                {space.isAvailable ? 'Available' : 'Unavailable'}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => openReservations(space)}
                                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                              >
                                Reservations
                              </button>
                              {canManage && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => openEditSpace(space)}
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                                  >
                                    <Edit className="h-3.5 w-3.5" />
                                    Edit
                                  </button>
                                  {space.status !== 'INACTIVE' && (
                                    <button
                                      type="button"
                                      onClick={() => deactivateSpace(space)}
                                      className="rounded-lg border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50"
                                    >
                                      Deactivate
                                    </button>
                                  )}
                                </>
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
          </>
        )}

        {selectedSpace && (
          <section className="rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                  Venue reservations
                </div>
                <h2 className="mt-1 text-lg font-bold text-gray-900">{selectedSpace.name}</h2>
                <p className="mt-1 text-sm text-gray-500">
                  Capacity: {selectedSpace.capacity} guests
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setBookingForm(EMPTY_BOOKING_FORM);
                      setError('');
                      setBookingModalOpen(true);
                    }}
                    disabled={selectedSpace.status !== 'ACTIVE' || !selectedSpace.isAvailable}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Plus className="h-4 w-4" />
                    New reservation
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSpace(null);
                    setBookings([]);
                  }}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>

            {bookingsLoading ? (
              <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Loading reservations...
              </div>
            ) : bookings.length === 0 ? (
              <div className="p-10 text-center text-sm text-gray-500">
                No reservations have been recorded for this venue.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[900px] text-left text-sm">
                  <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                    <tr>
                      <th className="px-5 py-3">Customer</th>
                      <th className="px-5 py-3">Reservation period</th>
                      <th className="px-5 py-3">Guests</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Status</th>
                      {canManage && <th className="px-5 py-3">Update status</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td className="px-5 py-4">
                          <div className="font-semibold text-gray-900">{booking.customerName}</div>
                          <div className="mt-1 text-xs text-gray-500">
                            {booking.customerPhone ||
                              booking.customerEmail ||
                              'No contact provided'}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-gray-600">
                          <div>{formatDate(booking.startAt)}</div>
                          <div className="mt-1 text-xs text-gray-400">
                            Until {formatDate(booking.endAt)}
                          </div>
                        </td>
                        <td className="px-5 py-4">{booking.guestCount}</td>
                        <td className="px-5 py-4 font-medium">
                          {formatMoney(booking.totalAmountMinor, selectedSpace.currency)}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge status={booking.status} />
                        </td>
                        {canManage && (
                          <td className="px-5 py-4">
                            <select
                              value={booking.status}
                              disabled={changingBookingId === booking.id}
                              onChange={(event) => updateBookingStatus(booking, event.target.value)}
                              className={`${inputClass} min-w-40`}
                              aria-label={`Update status for ${booking.customerName}`}
                            >
                              {BOOKING_STATUSES.map((status) => (
                                <option key={status} value={status}>
                                  {status.replaceAll('_', ' ')}
                                </option>
                              ))}
                            </select>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {!canManage && selectedMembership && (
          <p className="text-xs text-gray-500">
            Your membership role is view-only for spaces and reservations. Contact a hotel owner or
            manager to make changes.
          </p>
        )}
      </div>

      {spaceModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  {editingSpace ? 'Edit venue' : 'Create venue'}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Configure the venue, capacity, and pricing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setSpaceModalOpen(false)}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={saveSpace}>
              <div className="max-h-[70vh] space-y-5 overflow-y-auto px-6 py-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Venue name" required>
                    <input
                      required
                      maxLength={120}
                      value={spaceForm.name}
                      onChange={(e) => updateSpaceForm('name', e.target.value)}
                      className={inputClass}
                      placeholder="Grand Conference Hall"
                    />
                  </Field>
                  <Field label="Venue name (Amharic)">
                    <input
                      maxLength={120}
                      value={spaceForm.nameAm}
                      onChange={(e) => updateSpaceForm('nameAm', e.target.value)}
                      className={inputClass}
                      placeholder="የስብሰባ አዳራሽ"
                    />
                  </Field>
                  <Field label="Category" required>
                    <select
                      value={spaceForm.category}
                      onChange={(e) => updateSpaceForm('category', e.target.value)}
                      className={inputClass}
                    >
                      {CATEGORIES.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="Maximum capacity" required>
                    <input
                      required
                      type="number"
                      min="1"
                      max="100000"
                      step="1"
                      value={spaceForm.capacity}
                      onChange={(e) => updateSpaceForm('capacity', e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Location within hotel">
                    <input
                      maxLength={200}
                      value={spaceForm.location}
                      onChange={(e) => updateSpaceForm('location', e.target.value)}
                      className={inputClass}
                      placeholder="Ground floor, east wing"
                    />
                  </Field>
                  <Field label="Currency">
                    <input
                      maxLength={3}
                      value={spaceForm.currency}
                      onChange={(e) => updateSpaceForm('currency', e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Hourly price (ETB)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={spaceForm.hourlyPrice}
                      onChange={(e) => updateSpaceForm('hourlyPrice', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 2500.00"
                    />
                  </Field>
                  <Field label="Daily price (ETB)">
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={spaceForm.dailyPrice}
                      onChange={(e) => updateSpaceForm('dailyPrice', e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 15000.00"
                    />
                  </Field>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Description">
                    <textarea
                      rows={3}
                      maxLength={3000}
                      value={spaceForm.description}
                      onChange={(e) => updateSpaceForm('description', e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Description (Amharic)">
                    <textarea
                      rows={3}
                      maxLength={3000}
                      value={spaceForm.descriptionAm}
                      onChange={(e) => updateSpaceForm('descriptionAm', e.target.value)}
                      className={inputClass}
                    />
                  </Field>
                </div>

                <label className="flex items-center gap-3 rounded-xl border border-gray-200 p-4">
                  <input
                    type="checkbox"
                    checked={spaceForm.isAvailable}
                    onChange={(e) => updateSpaceForm('isAvailable', e.target.checked)}
                    className="h-4 w-4 rounded border-gray-300 text-blue-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-gray-900">
                      Available for reservations
                    </span>
                    <span className="mt-0.5 block text-xs text-gray-500">
                      Turn off to prevent new reservations while keeping the venue record.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setSpaceModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingSpace ? 'Save changes' : 'Create venue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bookingModalOpen && selectedSpace && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">New reservation</h2>
                <p className="mt-1 text-sm text-gray-500">{selectedSpace.name}</p>
              </div>
              <button
                type="button"
                onClick={() => !saving && setBookingModalOpen(false)}
                disabled={saving}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100"
                aria-label="Close dialog"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={createBooking}>
              <div className="max-h-[70vh] space-y-4 overflow-y-auto px-6 py-5">
                <Field label="Customer name" required>
                  <input
                    required
                    maxLength={160}
                    value={bookingForm.customerName}
                    onChange={(e) =>
                      setBookingForm((f) => ({ ...f, customerName: e.target.value }))
                    }
                    className={inputClass}
                  />
                </Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Phone number">
                    <input
                      maxLength={32}
                      value={bookingForm.customerPhone}
                      onChange={(e) =>
                        setBookingForm((f) => ({ ...f, customerPhone: e.target.value }))
                      }
                      className={inputClass}
                      placeholder="+251..."
                    />
                  </Field>
                  <Field label="Email">
                    <input
                      type="email"
                      maxLength={254}
                      value={bookingForm.customerEmail}
                      onChange={(e) =>
                        setBookingForm((f) => ({ ...f, customerEmail: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label="Start date and time" required>
                    <input
                      required
                      type="datetime-local"
                      value={bookingForm.startAt}
                      onChange={(e) => setBookingForm((f) => ({ ...f, startAt: e.target.value }))}
                      className={inputClass}
                    />
                  </Field>
                  <Field label="End date and time" required>
                    <input
                      required
                      type="datetime-local"
                      value={bookingForm.endAt}
                      onChange={(e) => setBookingForm((f) => ({ ...f, endAt: e.target.value }))}
                      className={inputClass}
                    />
                  </Field>
                  <Field label={`Guest count (maximum ${selectedSpace.capacity})`} required>
                    <input
                      required
                      type="number"
                      min="1"
                      max={selectedSpace.capacity}
                      step="1"
                      value={bookingForm.guestCount}
                      onChange={(e) =>
                        setBookingForm((f) => ({ ...f, guestCount: e.target.value }))
                      }
                      className={inputClass}
                    />
                  </Field>
                  <Field label={`Agreed total (${selectedSpace.currency})`} required>
                    <input
                      required
                      type="number"
                      min="0"
                      step="0.01"
                      value={bookingForm.totalAmount}
                      onChange={(e) =>
                        setBookingForm((f) => ({ ...f, totalAmount: e.target.value }))
                      }
                      className={inputClass}
                      placeholder="0.00"
                    />
                  </Field>
                </div>
                <Field label="Notes">
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm((f) => ({ ...f, notes: e.target.value }))}
                    className={inputClass}
                    placeholder="Additional reservation details..."
                  />
                </Field>
                <p className="text-xs text-gray-500">
                  New reservations are created with PENDING status. The backend checks venue
                  availability and overlapping reservations.
                </p>
              </div>
              <div className="flex justify-end gap-2 border-t border-gray-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => setBookingModalOpen(false)}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Create reservation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  Clock,
  Save,
  RefreshCw,
  Globe,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface HotelMembership {
  id?: string;
  hotelId?: string;
  role?: string;
  isActive?: boolean;
  hotel?: {
    id: string;
    name: string;
    slug?: string;
  };
  name?: string;
}

interface HotelProfile {
  id: string;
  slug: string;
  name: string;
  nameAm: string | null;
  description: string | null;
  descriptionAm: string | null;
  status: string;
  address: string | null;
  city: string | null;
  region: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  phone: string | null;
  email: string | null;
  checkInTime: string;
  checkOutTime: string;
  currency: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ProfileForm {
  name: string;
  nameAm: string;
  description: string;
  descriptionAm: string;
  address: string;
  city: string;
  region: string;
  country: string;
  latitude: string;
  longitude: string;
  phone: string;
  email: string;
  checkInTime: string;
  checkOutTime: string;
  currency: string;
}

const emptyForm: ProfileForm = {
  name: '',
  nameAm: '',
  description: '',
  descriptionAm: '',
  address: '',
  city: '',
  region: '',
  country: 'ET',
  latitude: '',
  longitude: '',
  phone: '',
  email: '',
  checkInTime: '14:00',
  checkOutTime: '12:00',
  currency: 'ETB',
};

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message?: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return fallback;
}

function toForm(profile: HotelProfile): ProfileForm {
  return {
    name: profile.name ?? '',
    nameAm: profile.nameAm ?? '',
    description: profile.description ?? '',
    descriptionAm: profile.descriptionAm ?? '',
    address: profile.address ?? '',
    city: profile.city ?? '',
    region: profile.region ?? '',
    country: profile.country ?? 'ET',
    latitude: profile.latitude === null ? '' : String(profile.latitude),
    longitude: profile.longitude === null ? '' : String(profile.longitude),
    phone: profile.phone ?? '',
    email: profile.email ?? '',
    checkInTime: profile.checkInTime ?? '14:00',
    checkOutTime: profile.checkOutTime ?? '12:00',
    currency: profile.currency ?? 'ETB',
  };
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  required = false,
  help,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  help?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[var(--foreground)]">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--primary)]"
      />
      {help && <span className="block text-xs text-[var(--muted)]">{help}</span>}
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-[var(--foreground)]">{label}</span>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        rows={4}
        className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--background)] px-4 py-3 text-sm text-[var(--foreground)] outline-none transition focus:border-[var(--primary)]"
      />
    </label>
  );
}

function Section({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--card)]">
      <div className="flex items-start gap-3 border-b border-[var(--border)] px-5 py-4">
        <div className="rounded-xl bg-[var(--muted-background)] p-2 text-[var(--primary)]">
          {icon}
        </div>
        <div>
          <h2 className="font-semibold text-[var(--foreground)]">{title}</h2>
          <p className="mt-1 text-xs text-[var(--muted)]">{description}</p>
        </div>
      </div>
      <div className="grid gap-5 p-5 md:grid-cols-2">{children}</div>
    </section>
  );
}

export default function HotelProfilePage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [profile, setProfile] = useState<HotelProfile | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loadingHotels, setLoadingHotels] = useState(true);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedHotel = useMemo(
    () =>
      hotels.find(
        (membership) => membership.hotelId === hotelId || membership.hotel?.id === hotelId,
      ),
    [hotels, hotelId],
  );

  const updateField = (key: keyof ProfileForm, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setSuccess('');
  };

  const loadHotels = useCallback(async () => {
    setLoadingHotels(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load your hotel memberships.'));
      }

      const user = data?.data ?? data?.user ?? data;
      const memberships: HotelMembership[] = Array.isArray(user?.hotels)
        ? user.hotels
        : Array.isArray(user?.memberships)
          ? user.memberships
          : [];

      const activeHotels = memberships.filter((membership) => membership.isActive !== false);

      setHotels(activeHotels);

      if (activeHotels.length > 0) {
        const firstId = activeHotels[0].hotelId ?? activeHotels[0].hotel?.id ?? '';
        setHotelId(firstId);
      } else {
        setError('No hotel memberships were found for your account.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel memberships.');
    } finally {
      setLoadingHotels(false);
    }
  }, []);

  const loadProfile = useCallback(async (id: string) => {
    if (!id) return;

    setLoadingProfile(true);
    setError('');
    setSuccess('');
    setProfile(null);

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(id)}/profile`, {
        credentials: 'include',
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load the hotel profile.'));
      }

      const result = (data?.data ?? data) as HotelProfile;
      setProfile(result);
      setForm(toForm(result));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the hotel profile.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    void loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    if (hotelId) void loadProfile(hotelId);
  }, [hotelId, loadProfile]);

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!profile || !hotelId) return;

    if (!form.name.trim()) {
      setError('Hotel name is required.');
      return;
    }

    const latitude = form.latitude.trim() === '' ? null : Number(form.latitude);
    const longitude = form.longitude.trim() === '' ? null : Number(form.longitude);

    if (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) {
      setError('Latitude must be between -90 and 90.');
      return;
    }

    if (
      longitude !== null &&
      (!Number.isFinite(longitude) || longitude < -180 || longitude > 180)
    ) {
      setError('Longitude must be between -180 and 180.');
      return;
    }

    if ((latitude === null) !== (longitude === null)) {
      setError('Enter both latitude and longitude, or leave both empty.');
      return;
    }

    const payload = {
      name: form.name.trim(),
      nameAm: form.nameAm.trim() || null,
      description: form.description.trim() || null,
      descriptionAm: form.descriptionAm.trim() || null,
      address: form.address.trim() || null,
      city: form.city.trim() || null,
      region: form.region.trim() || null,
      country: form.country.trim().toUpperCase(),
      latitude,
      longitude,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
      checkInTime: form.checkInTime,
      checkOutTime: form.checkOutTime,
      currency: form.currency.trim().toUpperCase(),
    };

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}/profile`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to save hotel profile.'));
      }

      const updated = (data?.data ?? data) as HotelProfile;
      setProfile(updated);
      setForm(toForm(updated));
      setSuccess('Hotel profile saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save hotel profile.');
    } finally {
      setSaving(false);
    }
  }

  if (loadingHotels) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center text-sm text-[var(--muted)]">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading hotel information...
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Building2 className="h-4 w-4" />
            Hotel Management
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--foreground)]">
            Hotel Profile
          </h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your hotel's identity, contact details, location, and operating information.
          </p>
        </div>

        <button
          type="button"
          onClick={() => hotelId && void loadProfile(hotelId)}
          disabled={!hotelId || loadingProfile || saving}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] px-4 py-2.5 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--muted-background)] disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loadingProfile ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {hotels.length > 1 && (
        <div className="max-w-md">
          <label className="mb-2 block text-sm font-medium text-[var(--foreground)]">
            Select hotel
          </label>
          <select
            value={hotelId}
            onChange={(event) => setHotelId(event.target.value)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-3 text-sm text-[var(--foreground)] outline-none focus:border-[var(--primary)]"
          >
            {hotels.map((membership, index) => {
              const id = membership.hotelId ?? membership.hotel?.id ?? '';
              return (
                <option key={id || index} value={id}>
                  {membership.hotel?.name ?? membership.name ?? `Hotel ${index + 1}`}
                </option>
              );
            })}
          </select>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-green-500/30 bg-green-500/5 p-4 text-sm text-green-700">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          {success}
        </div>
      )}

      {loadingProfile ? (
        <div className="flex min-h-[35vh] items-center justify-center text-sm text-[var(--muted)]">
          <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
          Loading hotel profile...
        </div>
      ) : profile ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--muted)]">
                Current hotel
              </p>
              <h2 className="mt-1 text-lg font-semibold text-[var(--foreground)]">
                {profile.name}
              </h2>
              <p className="mt-1 text-xs text-[var(--muted)]">Hotel slug: {profile.slug}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs font-semibold text-[var(--foreground)]">
                {profile.status}
              </span>
              <span className="rounded-full bg-[var(--muted-background)] px-3 py-1.5 text-xs font-medium text-[var(--muted)]">
                {selectedHotel?.role?.replaceAll('_', ' ') ?? 'Hotel staff'}
              </span>
            </div>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            <Section
              icon={<Building2 className="h-5 w-5" />}
              title="Hotel identity"
              description="Your hotel's public name and descriptions."
            >
              <Field
                label="Hotel name"
                value={form.name}
                onChange={(value) => updateField('name', value)}
                placeholder="Enter hotel name"
                required
              />
              <Field
                label="Hotel name (Amharic)"
                value={form.nameAm}
                onChange={(value) => updateField('nameAm', value)}
                placeholder="የሆቴሉ ስም"
              />
              <div className="md:col-span-2">
                <TextAreaField
                  label="Description"
                  value={form.description}
                  onChange={(value) => updateField('description', value)}
                  placeholder="Describe your hotel and its services..."
                />
              </div>
              <div className="md:col-span-2">
                <TextAreaField
                  label="Description (Amharic)"
                  value={form.descriptionAm}
                  onChange={(value) => updateField('descriptionAm', value)}
                  placeholder="የሆቴሉን መግለጫ በአማርኛ ያስገቡ..."
                />
              </div>
            </Section>

            <Section
              icon={<MapPin className="h-5 w-5" />}
              title="Location and address"
              description="Where guests can find your hotel."
            >
              <div className="md:col-span-2">
                <Field
                  label="Street address"
                  value={form.address}
                  onChange={(value) => updateField('address', value)}
                  placeholder="Street, building, or nearby landmark"
                />
              </div>
              <Field
                label="City"
                value={form.city}
                onChange={(value) => updateField('city', value)}
                placeholder="Bahir Dar"
              />
              <Field
                label="Region / State"
                value={form.region}
                onChange={(value) => updateField('region', value)}
                placeholder="Amhara"
              />
              <Field
                label="Country code"
                value={form.country}
                onChange={(value) => updateField('country', value)}
                placeholder="ET"
                help="Use a two-letter country code."
              />
              <div className="hidden md:block" />
              <Field
                label="Latitude"
                value={form.latitude}
                onChange={(value) => updateField('latitude', value)}
                placeholder="11.5936"
                type="number"
                help="Optional geographic coordinate."
              />
              <Field
                label="Longitude"
                value={form.longitude}
                onChange={(value) => updateField('longitude', value)}
                placeholder="37.3908"
                type="number"
                help="Enter together with latitude."
              />
            </Section>

            <Section
              icon={<Phone className="h-5 w-5" />}
              title="Contact information"
              description="Contact details guests can use to reach your hotel."
            >
              <Field
                label="Phone number"
                value={form.phone}
                onChange={(value) => updateField('phone', value)}
                placeholder="+251..."
                type="tel"
              />
              <Field
                label="Email address"
                value={form.email}
                onChange={(value) => updateField('email', value)}
                placeholder="info@example.com"
                type="email"
              />
            </Section>

            <Section
              icon={<Clock className="h-5 w-5" />}
              title="Operating information"
              description="Standard guest arrival and departure times."
            >
              <Field
                label="Check-in time"
                value={form.checkInTime}
                onChange={(value) => updateField('checkInTime', value)}
                type="time"
                required
              />
              <Field
                label="Check-out time"
                value={form.checkOutTime}
                onChange={(value) => updateField('checkOutTime', value)}
                type="time"
                required
              />
              <Field
                label="Currency code"
                value={form.currency}
                onChange={(value) => updateField('currency', value)}
                placeholder="ETB"
                help="Three-letter currency code, for example ETB or USD."
                required
              />
              <div className="flex items-center gap-2 rounded-xl bg-[var(--muted-background)] p-4 text-xs text-[var(--muted)]">
                <Globe className="h-4 w-4 shrink-0" />
                Currency changes affect hotel pricing display. Review your room prices before
                changing it.
              </div>
            </Section>

            <div className="sticky bottom-4 flex flex-col justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-lg sm:flex-row sm:items-center">
              <p className="text-xs text-[var(--muted)]">Changes are saved to this hotel only.</p>
              <button
                type="submit"
                disabled={saving || loadingProfile}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saving ? 'Saving changes...' : 'Save hotel profile'}
              </button>
            </div>
          </form>
        </>
      ) : !error ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] p-10 text-center text-sm text-[var(--muted)]">
          Select a hotel to view its profile.
        </div>
      ) : null}
    </div>
  );
}

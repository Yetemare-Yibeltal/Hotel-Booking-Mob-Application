'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import HotelPaymentAccountsManager from '@/components/payments/HotelPaymentAccountsManager';

type HotelMembership = {
  hotelId?: string;
  id?: string;
  name?: string;
  hotelName?: string;
  role?: string;
  isActive?: boolean;
  hotel?: {
    id?: string;
    name?: string;
  };
};

type HotelProfile = {
  id: string;
  slug: string;
  name: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  status?: string;
  address?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  phone?: string | null;
  email?: string | null;
  checkInTime?: string;
  checkOutTime?: string;
  currency?: string;
  updatedAt?: string;
};

type GalleryImage = {
  id: string;
  imageUrl: string;
  altText?: string | null;
  caption?: string | null;
  isCover: boolean;
  sortOrder: number;
  createdAt?: string;
};

type ProfileForm = {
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
};

type GalleryForm = {
  imageUrl: string;
  altText: string;
  caption: string;
  isCover: boolean;
  sortOrder: string;
};

const EMPTY_PROFILE: ProfileForm = {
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

const EMPTY_GALLERY: GalleryForm = {
  imageUrl: '',
  altText: '',
  caption: '',
  isCover: false,
  sortOrder: '0',
};

async function readResponse(response: Response) {
  const text = await response.text();

  let data: any = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const message = Array.isArray(data.message)
      ? data.message.join(', ')
      : data.message || `Request failed (${response.status})`;

    throw new Error(message);
  }

  return data;
}

function profileToForm(profile: HotelProfile): ProfileForm {
  return {
    name: profile.name || '',
    nameAm: profile.nameAm || '',
    description: profile.description || '',
    descriptionAm: profile.descriptionAm || '',
    address: profile.address || '',
    city: profile.city || '',
    region: profile.region || '',
    country: profile.country || 'ET',
    latitude:
      profile.latitude === null || profile.latitude === undefined ? '' : String(profile.latitude),
    longitude:
      profile.longitude === null || profile.longitude === undefined
        ? ''
        : String(profile.longitude),
    phone: profile.phone || '',
    email: profile.email || '',
    checkInTime: profile.checkInTime || '14:00',
    checkOutTime: profile.checkOutTime || '12:00',
    currency: profile.currency || 'ETB',
  };
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
  disabled = false,
  required = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>

      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        maxLength={maxLength}
        className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100 disabled:text-gray-500"
      />
    </label>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  maxLength?: number;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-gray-700">{label}</span>

      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        disabled={disabled}
        maxLength={maxLength}
        rows={4}
        className="w-full resize-y rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 disabled:bg-gray-100 disabled:text-gray-500"
      />
    </label>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>

        {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
      </div>

      {children}
    </section>
  );
}

export default function HotelSettingsPage() {
  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');

  const [profile, setProfile] = useState<HotelProfile | null>(null);
  const [profileForm, setProfileForm] = useState<ProfileForm>(EMPTY_PROFILE);

  const [gallery, setGallery] = useState<GalleryImage[]>([]);
  const [galleryForm, setGalleryForm] = useState<GalleryForm>(EMPTY_GALLERY);
  const [editingImageId, setEditingImageId] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingGallery, setSavingGallery] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedMembership = useMemo(
    () =>
      memberships.find(
        (membership) => (membership.hotelId || membership.hotel?.id || membership.id) === hotelId,
      ),
    [memberships, hotelId],
  );

  const role = (selectedMembership?.role || '').toLowerCase();

  const canManage = role.includes('owner') || role.includes('manager');

  const updateProfileField = (key: keyof ProfileForm, value: string) => {
    setProfileForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const updateGalleryField = (key: keyof GalleryForm, value: string | boolean) => {
    setGalleryForm((current) => ({
      ...current,
      [key]: value,
    }));
  };

  const loadProfile = useCallback(async (id: string) => {
    setProfileLoading(true);

    try {
      const response = await fetch(`/api/hotels/${id}/profile`, {
        cache: 'no-store',
      });

      const data = await readResponse(response);

      setProfile(data);
      setProfileForm(profileToForm(data));
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const loadGallery = useCallback(async (id: string) => {
    setGalleryLoading(true);

    try {
      const response = await fetch(`/api/hotels/${id}/gallery`, {
        cache: 'no-store',
      });

      const data = await readResponse(response);

      setGallery(Array.isArray(data) ? data : []);
    } finally {
      setGalleryLoading(false);
    }
  }, []);

  const loadHotelSettings = useCallback(
    async (id: string) => {
      setError('');
      setSuccess('');

      setProfile(null);
      setGallery([]);
      setProfileForm(EMPTY_PROFILE);
      setGalleryForm(EMPTY_GALLERY);
      setEditingImageId(null);

      try {
        await Promise.all([loadProfile(id), loadGallery(id)]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load hotel settings.');
      }
    },
    [loadProfile, loadGallery],
  );

  useEffect(() => {
    let active = true;

    async function initialize() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

        const data = await readResponse(response);

        const availableHotels: HotelMembership[] = Array.isArray(data.hotels)
          ? data.hotels
          : Array.isArray(data.memberships)
            ? data.memberships
            : [];

        const activeHotels = availableHotels.filter((membership) => membership.isActive !== false);

        if (!active) return;

        setMemberships(activeHotels);

        const firstHotel = activeHotels.find(
          (membership) => membership.hotelId || membership.hotel?.id || membership.id,
        );

        const firstHotelId = firstHotel?.hotelId || firstHotel?.hotel?.id || firstHotel?.id || '';

        if (!firstHotelId) {
          setError('No hotel membership was found for this account.');
          return;
        }

        setHotelId(firstHotelId);
        await loadHotelSettings(firstHotelId);
      } catch (err) {
        if (!active) return;

        setError(err instanceof Error ? err.message : 'Unable to load your hotel account.');
      } finally {
        if (active) setLoading(false);
      }
    }

    initialize();

    return () => {
      active = false;
    };
  }, [loadHotelSettings]);

  const handleHotelChange = async (id: string) => {
    if (!id || id === hotelId) return;

    setHotelId(id);
    await loadHotelSettings(id);
  };

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    setSavingProfile(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        name: profileForm.name.trim(),
        nameAm: profileForm.nameAm.trim() || null,
        description: profileForm.description.trim() || null,
        descriptionAm: profileForm.descriptionAm.trim() || null,
        address: profileForm.address.trim() || null,
        city: profileForm.city.trim() || null,
        region: profileForm.region.trim() || null,
        country: profileForm.country.trim().toUpperCase(),
        latitude: profileForm.latitude.trim() === '' ? null : Number(profileForm.latitude),
        longitude: profileForm.longitude.trim() === '' ? null : Number(profileForm.longitude),
        phone: profileForm.phone.trim() || null,
        email: profileForm.email.trim() || null,
        checkInTime: profileForm.checkInTime,
        checkOutTime: profileForm.checkOutTime,
        currency: profileForm.currency.trim().toUpperCase(),
      };

      if (!payload.name) {
        throw new Error('Hotel name is required.');
      }

      if (!/^[A-Z]{2}$/.test(payload.country)) {
        throw new Error('Country must be a two-letter country code.');
      }

      if (!/^[A-Z]{3}$/.test(payload.currency)) {
        throw new Error('Currency must be a three-letter code.');
      }

      if (
        payload.latitude !== null &&
        (!Number.isFinite(payload.latitude) || payload.latitude < -90 || payload.latitude > 90)
      ) {
        throw new Error('Latitude must be between -90 and 90.');
      }

      if (
        payload.longitude !== null &&
        (!Number.isFinite(payload.longitude) || payload.longitude < -180 || payload.longitude > 180)
      ) {
        throw new Error('Longitude must be between -180 and 180.');
      }

      const response = await fetch(`/api/hotels/${hotelId}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      const updated = await readResponse(response);

      setProfile(updated);
      setProfileForm(profileToForm(updated));
      setSuccess('Hotel profile updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save hotel profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const resetGalleryForm = () => {
    setGalleryForm(EMPTY_GALLERY);
    setEditingImageId(null);
  };

  const saveGalleryImage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    setSavingGallery(true);
    setError('');
    setSuccess('');

    try {
      const imageUrl = galleryForm.imageUrl.trim();

      let parsedUrl: URL;

      try {
        parsedUrl = new URL(imageUrl);
      } catch {
        throw new Error('Enter a valid image URL.');
      }

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Image URL must use HTTP or HTTPS.');
      }

      const sortOrder = Number(galleryForm.sortOrder);

      if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 10000) {
        throw new Error('Display order must be between 0 and 10000.');
      }

      const payload = {
        imageUrl,
        altText: galleryForm.altText.trim() || null,
        caption: galleryForm.caption.trim() || null,
        isCover: galleryForm.isCover,
        sortOrder,
      };

      let response: Response;

      if (editingImageId) {
        response = await fetch(
          `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(editingImageId)}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload),
          },
        );
      } else {
        response = await fetch(`/api/hotels/${hotelId}/gallery`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });
      }

      await readResponse(response);
      await loadGallery(hotelId);

      setSuccess(
        editingImageId
          ? 'Gallery image updated successfully.'
          : 'Gallery image added successfully.',
      );

      resetGalleryForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery image.');
    } finally {
      setSavingGallery(false);
    }
  };

  const editGalleryImage = (image: GalleryImage) => {
    setEditingImageId(image.id);

    setGalleryForm({
      imageUrl: image.imageUrl || '',
      altText: image.altText || '',
      caption: image.caption || '',
      isCover: image.isCover,
      sortOrder: String(image.sortOrder ?? 0),
    });

    setError('');
    setSuccess('');

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: 'smooth',
    });
  };

  const deleteGalleryImage = async (image: GalleryImage) => {
    if (!hotelId || !canManage) return;

    const confirmed = window.confirm(
      `Delete this gallery image${image.caption ? `: ${image.caption}` : ''}? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(image.id)}`,
        {
          method: 'DELETE',
        },
      );

      await readResponse(response);
      await loadGallery(hotelId);

      if (editingImageId === image.id) {
        resetGalleryForm();
      }

      setSuccess('Gallery image deleted successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete gallery image.');
    }
  };

  const setCoverImage = async (image: GalleryImage) => {
    if (!hotelId || !canManage || image.isCover) return;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(image.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ isCover: true }),
        },
      );

      await readResponse(response);
      await loadGallery(hotelId);

      setSuccess('Cover image updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update cover image.');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-3 text-sm text-gray-500">Loading hotel settings...</p>
        </div>
      </div>
    );
  }

  if (!hotelId) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <h1 className="text-xl font-semibold text-gray-900">Hotel settings unavailable</h1>
        <p className="mt-2 text-sm text-gray-500">
          {error || 'Your account is not associated with an accessible hotel.'}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-medium text-indigo-600">HOTEL MANAGEMENT</p>

          <h1 className="mt-1 text-2xl font-bold tracking-tight text-gray-900">Hotel settings</h1>

          <p className="mt-1 text-sm text-gray-500">
            Manage your hotel's public information, contact details, policies, and gallery.
          </p>
        </div>

        {memberships.length > 1 && (
          <div className="w-full sm:max-w-xs">
            <label className="mb-1.5 block text-sm font-medium text-gray-700">Select hotel</label>

            <select
              value={hotelId}
              onChange={(event) => handleHotelChange(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            >
              {memberships.map((membership) => {
                const id = membership.hotelId || membership.hotel?.id || membership.id || '';

                return (
                  <option key={id} value={id}>
                    {membership.hotel?.name || membership.hotelName || membership.name || 'Hotel'}
                  </option>
                );
              })}
            </select>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>

          <button type="button" onClick={() => setError('')} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700"
        >
          <span>{success}</span>

          <button type="button" onClick={() => setSuccess('')} className="font-semibold">
            Dismiss
          </button>
        </div>
      )}

      {profile && (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-gray-900">{profile.name}</h2>

              <p className="mt-1 text-sm text-gray-500">
                {profile.city || 'Location not configured'}
                {profile.region ? `, ${profile.region}` : ''}
                {profile.country ? ` · ${profile.country}` : ''}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                {profile.status || 'STATUS UNKNOWN'}
              </span>

              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {profile.currency || 'ETB'}
              </span>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Hotel slug</p>
              <p className="mt-1 break-all text-sm font-medium text-gray-900">{profile.slug}</p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Check-in</p>
              <p className="mt-1 text-sm font-medium text-gray-900">
                {profile.checkInTime || 'Not configured'}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-xs text-gray-500">Check-out</p>
              <p className="mt-1 text-sm font-medium text-gray-900">
                {profile.checkOutTime || 'Not configured'}
              </p>
            </div>
          </div>
        </div>
      )}

      {profileLoading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-sm text-gray-500">
          Loading hotel profile...
        </div>
      ) : (
        <form onSubmit={saveProfile} className="space-y-6">
          <Section
            title="Basic hotel information"
            description="Your hotel's name and public descriptions."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field
                label="Hotel name (English)"
                value={profileForm.name}
                onChange={(value) => updateProfileField('name', value)}
                placeholder="Grace Hotel"
                required
                maxLength={160}
                disabled={!canManage}
              />

              <Field
                label="Hotel name (Amharic)"
                value={profileForm.nameAm}
                onChange={(value) => updateProfileField('nameAm', value)}
                placeholder="የሆቴሉ ስም"
                maxLength={160}
                disabled={!canManage}
              />

              <TextAreaField
                label="Description (English)"
                value={profileForm.description}
                onChange={(value) => updateProfileField('description', value)}
                placeholder="Describe your hotel and its services..."
                maxLength={5000}
                disabled={!canManage}
              />

              <TextAreaField
                label="Description (Amharic)"
                value={profileForm.descriptionAm}
                onChange={(value) => updateProfileField('descriptionAm', value)}
                placeholder="የሆቴሉን መግለጫ ያስገቡ..."
                maxLength={5000}
                disabled={!canManage}
              />
            </div>
          </Section>

          <Section
            title="Location information"
            description="Set the address and geographic coordinates of your hotel."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <Field
                  label="Street address"
                  value={profileForm.address}
                  onChange={(value) => updateProfileField('address', value)}
                  placeholder="Main Street, near the city center"
                  maxLength={500}
                  disabled={!canManage}
                />
              </div>

              <Field
                label="City"
                value={profileForm.city}
                onChange={(value) => updateProfileField('city', value)}
                placeholder="Bahir Dar"
                maxLength={100}
                disabled={!canManage}
              />

              <Field
                label="Region / State"
                value={profileForm.region}
                onChange={(value) => updateProfileField('region', value)}
                placeholder="Amhara"
                maxLength={100}
                disabled={!canManage}
              />

              <Field
                label="Country code"
                value={profileForm.country}
                onChange={(value) => updateProfileField('country', value)}
                placeholder="ET"
                maxLength={2}
                disabled={!canManage}
              />

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="Latitude"
                  value={profileForm.latitude}
                  onChange={(value) => updateProfileField('latitude', value)}
                  placeholder="11.5936"
                  type="number"
                  disabled={!canManage}
                />

                <Field
                  label="Longitude"
                  value={profileForm.longitude}
                  onChange={(value) => updateProfileField('longitude', value)}
                  placeholder="37.3908"
                  type="number"
                  disabled={!canManage}
                />
              </div>
            </div>
          </Section>

          <Section
            title="Contact information"
            description="Contact information displayed to guests."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field
                label="Phone number"
                value={profileForm.phone}
                onChange={(value) => updateProfileField('phone', value)}
                placeholder="+251911000000"
                maxLength={30}
                disabled={!canManage}
              />

              <Field
                label="Email address"
                value={profileForm.email}
                onChange={(value) => updateProfileField('email', value)}
                placeholder="info@example.com"
                type="email"
                maxLength={254}
                disabled={!canManage}
              />
            </div>
          </Section>

          <Section
            title="Check-in and check-out"
            description="Configure the standard arrival and departure times."
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <Field
                label="Check-in time"
                value={profileForm.checkInTime}
                onChange={(value) => updateProfileField('checkInTime', value)}
                type="time"
                disabled={!canManage}
              />

              <Field
                label="Check-out time"
                value={profileForm.checkOutTime}
                onChange={(value) => updateProfileField('checkOutTime', value)}
                type="time"
                disabled={!canManage}
              />
            </div>
          </Section>

          <Section
            title="Currency"
            description="The currency code used for hotel prices and transactions."
          >
            <div className="max-w-sm">
              <Field
                label="Currency code"
                value={profileForm.currency}
                onChange={(value) => updateProfileField('currency', value)}
                placeholder="ETB"
                maxLength={3}
                disabled={!canManage}
              />
            </div>
          </Section>

          {canManage ? (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile || profileLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {savingProfile ? 'Saving profile...' : 'Save hotel profile'}
              </button>
            </div>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Your current hotel role does not permit profile changes.
            </p>
          )}
        </form>
      )}

      {hotelId && (
        <HotelPaymentAccountsManager
          hotelId={hotelId}
          canManage={canManage}
        />
      )}

      <Section
        title="Hotel photo gallery"
        description="Manage the photos displayed on your hotel's public listing. Images must already be hosted at publicly accessible URLs."
      >
        {galleryLoading ? (
          <div className="py-8 text-center text-sm text-gray-500">Loading gallery...</div>
        ) : gallery.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 px-5 py-10 text-center">
            <div className="text-3xl">🖼️</div>
            <p className="mt-3 text-sm font-semibold text-gray-800">No gallery images yet</p>
            <p className="mt-1 text-sm text-gray-500">
              Add your first hotel image using a public image URL.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((image) => (
              <div
                key={image.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white"
              >
                <div className="relative aspect-[4/3] bg-gray-100">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.imageUrl}
                    alt={image.altText || image.caption || 'Hotel gallery'}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />

                  {image.isCover && (
                    <span className="absolute left-3 top-3 rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white shadow">
                      Cover image
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-3">
                  <div>
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {image.caption || 'Untitled image'}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">Display order: {image.sortOrder}</p>
                  </div>

                  {canManage && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => editGalleryImage(image)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Edit
                      </button>

                      {!image.isCover && (
                        <button
                          type="button"
                          onClick={() => setCoverImage(image)}
                          className="rounded-lg border border-indigo-200 px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
                        >
                          Set cover
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => deleteGalleryImage(image)}
                        className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {canManage && (
          <div className="mt-6 border-t border-gray-100 pt-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-gray-900">
                  {editingImageId ? 'Edit gallery image' : 'Add gallery image'}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  Use an HTTPS URL from your image hosting provider.
                </p>
              </div>

              {editingImageId && (
                <button
                  type="button"
                  onClick={resetGalleryForm}
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Cancel editing
                </button>
              )}
            </div>

            <form onSubmit={saveGalleryImage} className="space-y-4">
              <Field
                label="Image URL"
                value={galleryForm.imageUrl}
                onChange={(value) => updateGalleryField('imageUrl', value)}
                placeholder="https://example.com/hotel-image.jpg"
                required
              />

              {galleryForm.imageUrl && (
                <div className="max-w-sm overflow-hidden rounded-xl border border-gray-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={galleryForm.imageUrl}
                    alt="Gallery preview"
                    className="aspect-video w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.opacity = '0.25';
                    }}
                    onLoad={(event) => {
                      event.currentTarget.style.opacity = '1';
                    }}
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field
                  label="Alt text"
                  value={galleryForm.altText}
                  onChange={(value) => updateGalleryField('altText', value)}
                  placeholder="Exterior view of the hotel"
                  maxLength={300}
                />

                <Field
                  label="Caption"
                  value={galleryForm.caption}
                  onChange={(value) => updateGalleryField('caption', value)}
                  placeholder="Welcome to our hotel"
                  maxLength={500}
                />

                <Field
                  label="Display order"
                  value={galleryForm.sortOrder}
                  onChange={(value) => updateGalleryField('sortOrder', value)}
                  type="number"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={galleryForm.isCover}
                  onChange={(event) => updateGalleryField('isCover', event.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                />
                Make this the hotel cover image
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingGallery}
                  className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingGallery
                    ? 'Saving image...'
                    : editingImageId
                      ? 'Update image'
                      : 'Add image to gallery'}
                </button>
              </div>
            </form>
          </div>
        )}

        {!canManage && (
          <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Your current hotel role permits viewing gallery images but not managing them.
          </p>
        )}
      </Section>

      {profile?.updatedAt && (
        <p className="text-right text-xs text-gray-400">
          Last profile update: {new Date(profile.updatedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

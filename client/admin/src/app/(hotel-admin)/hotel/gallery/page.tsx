'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ImagePlus,
  Images,
  Star,
  Trash2,
  Pencil,
  X,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  GripVertical,
  ExternalLink,
} from 'lucide-react';

type HotelMembership = {
  hotelId?: string;
  role?: string;
  isActive?: boolean;
  hotel?: {
    id: string;
    name: string;
    slug?: string;
  };
};

type GalleryImage = {
  id: string;
  hotelId: string;
  imageUrl: string;
  altText: string | null;
  caption: string | null;
  isCover: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

type GalleryForm = {
  imageUrl: string;
  altText: string;
  caption: string;
  isCover: boolean;
  sortOrder: number;
};

const emptyForm: GalleryForm = {
  imageUrl: '',
  altText: '',
  caption: '',
  isCover: false,
  sortOrder: 0,
};

function getErrorMessage(data: unknown, fallback: string) {
  if (typeof data === 'object' && data !== null && 'message' in data) {
    const message = (data as { message?: unknown }).message;

    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }

  return fallback;
}

export default function HotelGalleryPage() {
  const [memberships, setMemberships] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [form, setForm] = useState<GalleryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [loadingHotels, setLoadingHotels] = useState(true);
  const [loadingImages, setLoadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedMembership = useMemo(
    () =>
      memberships.find((membership) => (membership.hotelId || membership.hotel?.id) === hotelId),
    [memberships, hotelId],
  );

  const canManage = ['HOTEL_OWNER', 'HOTEL_MANAGER'].includes(selectedMembership?.role || '');

  const selectedHotelName = selectedMembership?.hotel?.name || 'Selected hotel';

  const loadHotels = useCallback(async () => {
    setLoadingHotels(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load hotel memberships.'));
      }

      const user = data?.data ?? data?.user ?? data;
      const source = user?.hotels ?? user?.memberships ?? [];

      const activeMemberships = source.filter(
        (membership: HotelMembership) => membership.isActive !== false,
      );

      setMemberships(activeMemberships);

      if (activeMemberships.length > 0) {
        const firstHotelId = activeMemberships[0].hotelId || activeMemberships[0].hotel?.id || '';

        setHotelId((current) => {
          const stillAvailable = activeMemberships.some(
            (membership: HotelMembership) =>
              (membership.hotelId || membership.hotel?.id) === current,
          );

          return stillAvailable ? current : firstHotelId;
        });
      } else {
        setHotelId('');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel memberships.');
    } finally {
      setLoadingHotels(false);
    }
  }, []);

  const loadImages = useCallback(async () => {
    if (!hotelId) {
      setImages([]);
      return;
    }

    setLoadingImages(true);
    setError('');

    try {
      const response = await fetch(`/api/hotels/${hotelId}/gallery`, {
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load gallery images.'));
      }

      const result = Array.isArray(data) ? data : (data?.data ?? []);

      setImages(
        [...result].sort(
          (a: GalleryImage, b: GalleryImage) =>
            Number(b.isCover) - Number(a.isCover) || a.sortOrder - b.sortOrder,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load gallery images.');
    } finally {
      setLoadingImages(false);
    }
  }, [hotelId]);

  useEffect(() => {
    void loadHotels();
  }, [loadHotels]);

  useEffect(() => {
    void loadImages();
  }, [loadImages]);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const updateField = <K extends keyof GalleryForm>(field: K, value: GalleryForm[K]) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const startEditing = (image: GalleryImage) => {
    setEditingId(image.id);
    setForm({
      imageUrl: image.imageUrl,
      altText: image.altText || '',
      caption: image.caption || '',
      isCover: image.isCover,
      sortOrder: image.sortOrder,
    });

    setError('');
    setSuccess('');

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const saveImage = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!hotelId || !canManage) return;

    const imageUrl = form.imageUrl.trim();

    try {
      const parsedUrl = new URL(imageUrl);

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Image URL must use HTTP or HTTPS.');
      }
    } catch {
      setError('Please provide a valid image URL.');
      return;
    }

    if (!Number.isInteger(form.sortOrder) || form.sortOrder < 0) {
      setError('Display order must be a non-negative whole number.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const isEditing = Boolean(editingId);

      const response = await fetch(
        isEditing
          ? `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(editingId!)}`
          : `/api/hotels/${hotelId}/gallery`,
        {
          method: isEditing ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            imageUrl,
            altText: form.altText.trim() || null,
            caption: form.caption.trim() || null,
            isCover: form.isCover,
            sortOrder: form.sortOrder,
          }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to save gallery image.'));
      }

      setSuccess(isEditing ? 'Gallery image updated.' : 'Gallery image added.');
      resetForm();
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery image.');
    } finally {
      setSaving(false);
    }
  };

  const deleteImage = async (image: GalleryImage) => {
    if (!hotelId || !canManage) return;

    const confirmed = window.confirm(
      `Delete this gallery image${image.caption ? `: "${image.caption}"` : ''}? This cannot be undone.`,
    );

    if (!confirmed) return;

    setDeletingId(image.id);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(image.id)}`,
        { method: 'DELETE' },
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to delete gallery image.'));
      }

      if (editingId === image.id) resetForm();

      setSuccess('Gallery image deleted.');
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete gallery image.');
    } finally {
      setDeletingId(null);
    }
  };

  const setAsCover = async (image: GalleryImage) => {
    if (!hotelId || !canManage || image.isCover) return;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${hotelId}/gallery?imageId=${encodeURIComponent(image.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isCover: true }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to set cover image.'));
      }

      setSuccess('Cover image updated.');
      await loadImages();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to set cover image.');
    }
  };

  const totalImages = images.length;
  const coverImage = images.find((image) => image.isCover);

  if (loadingHotels) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-sm text-[var(--muted)]">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading hotel information...
      </div>
    );
  }

  if (memberships.length === 0) {
    return (
      <div className="mx-auto max-w-3xl p-8">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-8 text-center">
          <Images className="mx-auto mb-4 h-10 w-10 text-[var(--muted)]" />
          <h2 className="text-lg font-semibold">No hotel membership found</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">
            You need an active hotel membership to view its gallery.
          </p>
        </div>
      </div>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-[var(--muted)]">
            <Images className="h-4 w-4" />
            Hotel Management
            <span>/</span>
            Gallery
          </div>

          <h1 className="text-2xl font-bold tracking-tight">Hotel Gallery</h1>

          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage your hotel's photos and choose the main cover image.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadImages()}
          disabled={loadingImages || !hotelId}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--muted)]/10 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loadingImages ? 'animate-spin' : ''}`} />
          Refresh gallery
        </button>
      </div>

      {memberships.length > 1 && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-4">
          <label htmlFor="gallery-hotel" className="mb-2 block text-sm font-medium">
            Select hotel
          </label>

          <select
            id="gallery-hotel"
            value={hotelId}
            onChange={(event) => {
              setHotelId(event.target.value);
              resetForm();
              setError('');
              setSuccess('');
            }}
            className="w-full max-w-md rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
          >
            {memberships.map((membership) => {
              const id = membership.hotelId || membership.hotel?.id || '';
              return (
                <option key={id} value={id}>
                  {membership.hotel?.name || 'Hotel'} — {membership.role}
                </option>
              );
            })}
          </select>
        </section>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/5 p-3 text-sm text-red-600">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-600">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Total photos</span>
            <Images className="h-5 w-5 text-[var(--muted)]" />
          </div>
          <p className="mt-3 text-3xl font-bold">{totalImages}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Photos in {selectedHotelName}</p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Cover image</span>
            <Star className="h-5 w-5 text-amber-500" />
          </div>
          <p className="mt-3 text-xl font-bold">{coverImage ? 'Selected' : 'Not selected'}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">Main hotel gallery image</p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Your permissions</span>
            <CheckCircle2 className="h-5 w-5 text-[var(--muted)]" />
          </div>
          <p className="mt-3 text-xl font-bold">{canManage ? 'Full management' : 'View only'}</p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            {selectedMembership?.role || 'Hotel member'}
          </p>
        </div>
      </section>

      {canManage && (
        <section className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="mb-5 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">
                {editingId ? 'Edit gallery image' : 'Add gallery image'}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Add a publicly accessible image URL and its details.
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-2 text-sm"
              >
                <X className="h-4 w-4" />
                Cancel edit
              </button>
            )}
          </div>

          <form onSubmit={saveImage} className="space-y-4">
            <div>
              <label htmlFor="image-url" className="mb-1.5 block text-sm font-medium">
                Image URL *
              </label>
              <input
                id="image-url"
                type="url"
                required
                maxLength={2048}
                value={form.imageUrl}
                onChange={(event) => updateField('imageUrl', event.target.value)}
                placeholder="https://example.com/hotel-photo.jpg"
                className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
              />
            </div>

            {form.imageUrl.trim() && (
              <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--muted)]/5">
                <p className="border-b border-[var(--border)] px-3 py-2 text-xs font-medium text-[var(--muted)]">
                  Image preview
                </p>
                <div className="flex min-h-40 items-center justify-center p-2">
                  <img
                    src={form.imageUrl}
                    alt="Gallery image preview"
                    className="max-h-64 max-w-full rounded-md object-contain"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                    }}
                    onLoad={(event) => {
                      event.currentTarget.style.display = 'block';
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label htmlFor="image-alt" className="mb-1.5 block text-sm font-medium">
                  Alternative text
                </label>
                <input
                  id="image-alt"
                  type="text"
                  maxLength={300}
                  value={form.altText}
                  onChange={(event) => updateField('altText', event.target.value)}
                  placeholder="Describe what the photo shows"
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label htmlFor="image-caption" className="mb-1.5 block text-sm font-medium">
                  Caption
                </label>
                <input
                  id="image-caption"
                  type="text"
                  maxLength={500}
                  value={form.caption}
                  onChange={(event) => updateField('caption', event.target.value)}
                  placeholder="A welcoming hotel reception"
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label htmlFor="image-order" className="mb-1.5 block text-sm font-medium">
                  Display order
                </label>
                <input
                  id="image-order"
                  type="number"
                  min={0}
                  max={10000}
                  step={1}
                  value={form.sortOrder}
                  onChange={(event) => updateField('sortOrder', Number(event.target.value))}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm outline-none focus:border-[var(--primary)]"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[var(--border)] p-3">
                <input
                  type="checkbox"
                  checked={form.isCover}
                  onChange={(event) => updateField('isCover', event.target.checked)}
                  className="h-4 w-4 accent-[var(--primary)]"
                />
                <span>
                  <span className="block text-sm font-medium">Set as cover image</span>
                  <span className="block text-xs text-[var(--muted)]">
                    Replaces the previous cover image.
                  </span>
                </span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : editingId ? (
                  <Save className="h-4 w-4" />
                ) : (
                  <ImagePlus className="h-4 w-4" />
                )}
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add image'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm"
                >
                  Discard changes
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">Gallery photos</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {totalImages} {totalImages === 1 ? 'image' : 'images'} available
            </p>
          </div>
        </div>

        {loadingImages ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-[var(--muted)]">
            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            Loading gallery...
          </div>
        ) : images.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] p-12 text-center">
            <ImagePlus className="mx-auto mb-3 h-10 w-10 text-[var(--muted)]" />
            <h3 className="font-semibold">No gallery images yet</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              {canManage
                ? 'Add your first hotel photo using the form above.'
                : 'The hotel has not added any gallery photos yet.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {images.map((image) => (
              <article
                key={image.id}
                className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]"
              >
                <div className="group relative aspect-[16/10] bg-[var(--muted)]/10">
                  <img
                    src={image.imageUrl}
                    alt={image.altText || image.caption || 'Hotel gallery image'}
                    loading="lazy"
                    className="h-full w-full object-cover"
                    onError={(event) => {
                      event.currentTarget.style.opacity = '0.15';
                    }}
                  />

                  {image.isCover && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow">
                      <Star className="h-3 w-3 fill-current" />
                      Cover image
                    </span>
                  )}

                  <a
                    href={image.imageUrl}
                    target="_blank"
                    rel="noreferrer"
                    title="Open original image"
                    className="absolute right-3 top-3 rounded-lg bg-black/60 p-2 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>

                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-semibold">
                        {image.caption || 'Untitled image'}
                      </h3>
                      <p className="mt-1 truncate text-xs text-[var(--muted)]">
                        {image.altText || 'No alternative text'}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-md bg-[var(--muted)]/10 px-2 py-1 text-xs text-[var(--muted)]">
                      Order {image.sortOrder}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3">
                    {canManage ? (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {!image.isCover && (
                            <button
                              type="button"
                              onClick={() => void setAsCover(image)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-2 text-xs font-medium hover:bg-[var(--muted)]/10"
                            >
                              <Star className="h-3.5 w-3.5" />
                              Set cover
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => startEditing(image)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-2.5 py-2 text-xs font-medium hover:bg-[var(--muted)]/10"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => void deleteImage(image)}
                          disabled={deletingId === image.id}
                          title="Delete image"
                          className="rounded-lg border border-red-500/30 p-2 text-red-500 hover:bg-red-500/5 disabled:opacity-50"
                        >
                          {deletingId === image.id ? (
                            <RefreshCw className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                        <GripVertical className="h-3.5 w-3.5" />
                        Display order: {image.sortOrder}
                      </span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

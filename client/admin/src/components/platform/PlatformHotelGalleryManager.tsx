'use client';

import { useCallback, useEffect, useState } from 'react';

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
  sortOrder: string;
};

const emptyForm: GalleryForm = {
  imageUrl: '',
  altText: '',
  caption: '',
  isCover: false,
  sortOrder: '0',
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

export default function PlatformHotelGalleryManager({ hotelId }: { hotelId: string }) {
  const [images, setImages] = useState<GalleryImage[]>([]);
  const [form, setForm] = useState<GalleryForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const baseUrl = `/api/platform/hotels/${encodeURIComponent(hotelId)}/gallery`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(baseUrl, { cache: 'no-store' });
      const data = await readResponse<GalleryImage[]>(response);
      setImages(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load gallery images.');
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function updateField<K extends keyof GalleryForm>(field: K, value: GalleryForm[K]) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  function startEditing(image: GalleryImage) {
    setEditingId(image.id);
    setForm({
      imageUrl: image.imageUrl,
      altText: image.altText ?? '',
      caption: image.caption ?? '',
      isCover: image.isCover,
      sortOrder: String(image.sortOrder),
    });

    setError('');
    setNotice('');
  }

  async function saveImage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const imageUrl = form.imageUrl.trim();
    const sortOrder = Number(form.sortOrder);

    try {
      const parsedUrl = new URL(imageUrl);

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('Image URL must use HTTP or HTTPS.');
      }
    } catch {
      setError('Enter a valid HTTP or HTTPS image URL.');
      return;
    }

    if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 10000) {
      setError('Display order must be a whole number between 0 and 10000.');
      return;
    }

    setSaving(true);
    setError('');
    setNotice('');

    const payload = {
      imageUrl,
      altText: form.altText.trim() || null,
      caption: form.caption.trim() || null,
      isCover: form.isCover,
      sortOrder,
    };

    try {
      const response = await fetch(editingId ? `${baseUrl}/${editingId}` : baseUrl, {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      await readResponse<GalleryImage>(response);

      setNotice(editingId ? 'Gallery image updated.' : 'Gallery image added.');
      resetForm();
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save gallery image.');
    } finally {
      setSaving(false);
    }
  }

  async function deleteImage(image: GalleryImage) {
    if (
      !window.confirm(`Delete this gallery image${image.caption ? `: "${image.caption}"` : ''}?`)
    ) {
      return;
    }

    setDeletingId(image.id);
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${baseUrl}/${image.id}`, {
        method: 'DELETE',
      });

      await readResponse(response);

      if (editingId === image.id) {
        resetForm();
      }

      setNotice('Gallery image deleted.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete gallery image.');
    } finally {
      setDeletingId(null);
    }
  }

  async function setAsCover(image: GalleryImage) {
    if (image.isCover) return;

    setError('');
    setNotice('');

    try {
      const response = await fetch(`${baseUrl}/${image.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isCover: true }),
      });

      await readResponse<GalleryImage>(response);

      setNotice('Cover image updated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update cover image.');
    }
  }

  const coverImage = images.find((image) => image.isCover);

  return (
    <section className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Hotel gallery</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage hotel photos using publicly accessible image URLs.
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

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Total images</p>
          <p className="mt-1 text-2xl font-semibold">{images.length}</p>
        </div>
        <div className="rounded-lg bg-slate-50 p-4">
          <p className="text-sm text-slate-500">Cover image</p>
          <p className="mt-1 text-lg font-semibold">{coverImage ? 'Selected' : 'Not selected'}</p>
        </div>
      </div>

      <form onSubmit={saveImage} className="space-y-4 rounded-lg border border-slate-200 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-slate-900">
            {editingId ? 'Edit gallery image' : 'Add gallery image'}
          </h3>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel editing
            </button>
          )}
        </div>

        <label className="block text-sm font-medium text-slate-700">
          Image URL
          <input
            type="url"
            required
            maxLength={2048}
            value={form.imageUrl}
            onChange={(event) => updateField('imageUrl', event.target.value)}
            placeholder="https://example.com/hotel-image.jpg"
            className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
          />
        </label>

        {form.imageUrl.trim() && (
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <img
              src={form.imageUrl}
              alt="Gallery preview"
              className="h-48 w-full object-cover"
              onError={(event) => {
                event.currentTarget.style.display = 'none';
              }}
            />
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Alternative text
            <input
              maxLength={300}
              value={form.altText}
              onChange={(event) => updateField('altText', event.target.value)}
              placeholder="Describe the image"
              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
            />
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Display order
            <input
              type="number"
              min="0"
              max="10000"
              step="1"
              required
              value={form.sortOrder}
              onChange={(event) => updateField('sortOrder', event.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
            />
          </label>
        </div>

        <label className="block text-sm font-medium text-slate-700">
          Caption
          <textarea
            rows={2}
            maxLength={500}
            value={form.caption}
            onChange={(event) => updateField('caption', event.target.value)}
            placeholder="Optional image caption"
            className="mt-1 w-full rounded-lg border border-slate-300 p-2.5"
          />
        </label>

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={form.isCover}
            onChange={(event) => updateField('isCover', event.target.checked)}
          />
          Set as hotel cover image
        </label>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : editingId ? 'Save image changes' : 'Add image'}
        </button>
      </form>

      <div className="space-y-4">
        <h3 className="font-semibold text-slate-900">Gallery images</h3>

        {loading ? (
          <p className="py-8 text-center text-sm text-slate-500">Loading gallery...</p>
        ) : images.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No gallery images have been added.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((image) => (
              <article
                key={image.id}
                className="overflow-hidden rounded-lg border border-slate-200"
              >
                <div className="relative">
                  <img
                    src={image.imageUrl}
                    alt={image.altText || image.caption || 'Hotel gallery image'}
                    className="h-48 w-full bg-slate-100 object-cover"
                    loading="lazy"
                  />

                  {image.isCover && (
                    <span className="absolute left-3 top-3 rounded-full bg-blue-700 px-3 py-1 text-xs font-semibold text-white">
                      Cover image
                    </span>
                  )}
                </div>

                <div className="space-y-3 p-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      {image.caption || 'Untitled image'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">Display order: {image.sortOrder}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!image.isCover && (
                      <button
                        type="button"
                        onClick={() => void setAsCover(image)}
                        className="rounded-md border border-blue-200 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50"
                      >
                        Set as cover
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => startEditing(image)}
                      className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === image.id}
                      onClick={() => void deleteImage(image)}
                      className="rounded-md border border-red-200 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {deletingId === image.id ? 'Deleting...' : 'Delete'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

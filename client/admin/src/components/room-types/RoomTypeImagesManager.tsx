'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, Check, ImagePlus, Loader2, Star, Trash2, Upload, X } from 'lucide-react';

interface RoomTypeImage {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
  isPrimary: boolean;
}

interface RoomTypeImagesManagerProps {
  hotelId: string;
  roomTypeId: string;
  roomTypeName: string;
  canManage: boolean;
}

function getErrorMessage(data: unknown, fallback: string): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message;

    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }

  return fallback;
}

export default function RoomTypeImagesManager({
  hotelId,
  roomTypeId,
  roomTypeName,
  canManage,
}: RoomTypeImagesManagerProps) {
  const [open, setOpen] = useState(false);
  const [images, setImages] = useState<RoomTypeImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [changingImageId, setChangingImageId] = useState<string | null>(null);
  const [deletingImageId, setDeletingImageId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const baseUrl =
    `/api/hotels/${encodeURIComponent(hotelId)}` +
    `/room-types/${encodeURIComponent(roomTypeId)}/images`;

  const loadImages = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch(baseUrl, { cache: 'no-store' });
      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load room photos.'));
      }

      if (Array.isArray(data)) {
        setImages(data as RoomTypeImage[]);
      } else if (
        data &&
        typeof data === 'object' &&
        'items' in data &&
        Array.isArray((data as { items: unknown }).items)
      ) {
        setImages((data as { items: RoomTypeImage[] }).items);
      } else {
        setImages([]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load room photos.');
    } finally {
      setLoading(false);
    }
  }, [baseUrl]);

  useEffect(() => {
    if (open) {
      void loadImages();
    }
  }, [open, loadImages]);

  async function uploadImages(event: React.ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files ?? []);
    event.target.value = '';

    if (selectedFiles.length === 0) return;
    if (!canManage || uploading || loading) return;

    const remainingSlots = Math.max(0, 10 - images.length);

    if (remainingSlots === 0) {
      setError('This room type already has the maximum of 10 photos.');
      return;
    }

    if (selectedFiles.length > remainingSlots) {
      setError(
        `You can upload ${remainingSlots} more photo${remainingSlots === 1 ? '' : 's'}. The maximum is 10 per room type.`,
      );
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

    for (const file of selectedFiles) {
      if (!allowedTypes.includes(file.type)) {
        setError(`${file.name}: only JPEG, PNG, WebP and AVIF images are allowed.`);
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setError(`${file.name}: image size must not exceed 5 MB.`);
        return;
      }
    }

    try {
      setUploading(true);
      setError('');
      setSuccess('');

      let uploadedCount = 0;

      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append('file', file);

        const response = await fetch(baseUrl, {
          method: 'POST',
          body: formData,
        });

        const data: unknown = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(`${file.name}: ${getErrorMessage(data, 'Upload failed.')}`);
        }

        uploadedCount += 1;
      }

      await loadImages();
      setSuccess(
        uploadedCount === 1
          ? 'Photo uploaded successfully.'
          : `${uploadedCount} photos uploaded successfully.`,
      );
    } catch (err) {
      await loadImages();
      setError(err instanceof Error ? err.message : 'Unable to upload photos.');
    } finally {
      setUploading(false);
    }
  }

  async function setPrimary(image: RoomTypeImage) {
    if (!canManage || image.isPrimary || changingImageId || deletingImageId) return;

    try {
      setChangingImageId(image.id);
      setError('');
      setSuccess('');

      const response = await fetch(`${baseUrl}/${encodeURIComponent(image.id)}/primary`, {
        method: 'PATCH',
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to set the primary photo.'));
      }

      await loadImages();
      setSuccess('Primary photo updated successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update the primary photo.');
    } finally {
      setChangingImageId(null);
    }
  }

  async function deleteImage(image: RoomTypeImage) {
    if (!canManage || deletingImageId || changingImageId) return;

    const confirmed = window.confirm(
      `Delete this photo from "${roomTypeName}"? This cannot be undone.`,
    );

    if (!confirmed) return;

    try {
      setDeletingImageId(image.id);
      setError('');
      setSuccess('');

      const response = await fetch(`${baseUrl}/${encodeURIComponent(image.id)}`, {
        method: 'DELETE',
      });

      const data: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to delete the photo.'));
      }

      await loadImages();
      setSuccess('Photo deleted successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete the photo.');
    } finally {
      setDeletingImageId(null);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-medium text-blue-700 transition hover:bg-blue-50"
      >
        <ImagePlus className="h-3.5 w-3.5" />
        Photos
        <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px]">{images.length}</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/60 p-3 sm:p-6"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !uploading) {
              setOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`room-images-title-${roomTypeId}`}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-100 p-5 sm:p-6">
              <div>
                <h2
                  id={`room-images-title-${roomTypeId}`}
                  className="text-lg font-bold text-gray-900"
                >
                  Room type photos
                </h2>
                <p className="mt-1 text-sm text-gray-500">{roomTypeName}</p>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={uploading}
                aria-label="Close photo manager"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 sm:p-6">
              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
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
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
                  <Check className="h-4 w-4 shrink-0" />
                  {success}
                </div>
              )}

              {canManage && (
                <label className="mb-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-4 py-8 text-center transition hover:border-blue-400 hover:bg-blue-50">
                  {uploading ? (
                    <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                  ) : (
                    <Upload className="h-8 w-8 text-blue-600" />
                  )}

                  <span className="mt-3 text-sm font-semibold text-gray-900">
                    {uploading ? 'Uploading photos...' : 'Choose room photos'}
                  </span>
                  <span className="mt-1 text-xs text-gray-500">
                    Select multiple JPEG, PNG, WebP or AVIF files. Maximum 5 MB each.
                  </span>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    disabled={uploading || loading || images.length >= 10}
                    onChange={uploadImages}
                    className="sr-only"
                  />
                </label>
              )}

              {loading ? (
                <div className="flex min-h-40 items-center justify-center gap-3 text-sm text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Loading photos...
                </div>
              ) : images.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-12 text-center">
                  <ImagePlus className="mx-auto h-10 w-10 text-gray-300" />
                  <p className="mt-3 text-sm font-semibold text-gray-800">No photos uploaded yet</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Upload photos to showcase this room type to customers.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {images.map((image) => (
                    <article
                      key={image.id}
                      className="overflow-hidden rounded-xl border border-gray-200 bg-white"
                    >
                      <div className="relative aspect-[4/3] bg-gray-100">
                        <img
                          src={image.imageUrl}
                          alt={image.altText || `${roomTypeName} room photo`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />

                        {image.isPrimary && (
                          <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-950 shadow">
                            <Star className="h-3 w-3 fill-current" />
                            Primary
                          </span>
                        )}
                      </div>

                      <div className="space-y-3 p-3">
                        <p className="truncate text-xs text-gray-500">
                          {image.altText || 'Room photo'}
                        </p>

                        {canManage && (
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setPrimary(image)}
                              disabled={
                                image.isPrimary ||
                                changingImageId !== null ||
                                deletingImageId !== null
                              }
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-amber-200 px-2 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {changingImageId === image.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Star className="h-3.5 w-3.5" />
                              )}
                              {image.isPrimary ? 'Primary' : 'Set primary'}
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteImage(image)}
                              disabled={
                                deletingImageId !== null || changingImageId !== null || uploading
                              }
                              aria-label="Delete photo"
                              className="inline-flex items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-xs text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {deletingImageId === image.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50 px-5 py-4">
              <span className="text-xs text-gray-500">
                {images.length} {images.length === 1 ? 'photo' : 'photos'}
              </span>

              <button
                type="button"
                onClick={() => setOpen(false)}
                disabled={uploading}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
}

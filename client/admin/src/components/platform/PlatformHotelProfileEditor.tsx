'use client';

import { useEffect, useState } from 'react';

type HotelProfile = {
  id: string;
  name: string;
  nameAm: string | null;
  description: string | null;
  descriptionAm: string | null;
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
};

type ProfileDraft = {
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

type Props = {
  hotel: HotelProfile;
  onSaved: () => Promise<void>;
};

function toDraft(hotel: HotelProfile): ProfileDraft {
  return {
    name: hotel.name,
    nameAm: hotel.nameAm ?? '',
    description: hotel.description ?? '',
    descriptionAm: hotel.descriptionAm ?? '',
    address: hotel.address ?? '',
    city: hotel.city ?? '',
    region: hotel.region ?? '',
    country: hotel.country,
    latitude: hotel.latitude?.toString() ?? '',
    longitude: hotel.longitude?.toString() ?? '',
    phone: hotel.phone ?? '',
    email: hotel.email ?? '',
    checkInTime: hotel.checkInTime,
    checkOutTime: hotel.checkOutTime,
    currency: hotel.currency,
  };
}

export default function PlatformHotelProfileEditor({ hotel, onSaved }: Props) {
  const [draft, setDraft] = useState<ProfileDraft>(() => toDraft(hotel));
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setDraft(toDraft(hotel));
  }, [hotel]);

  const updateField = (field: keyof ProfileDraft, value: string) => {
    setDraft((current) => ({ ...current, [field]: value }));
  };

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving) return;

    if (!draft.name.trim() || !draft.address.trim() || !draft.city.trim() || !draft.phone.trim()) {
      setError('Hotel name, address, city and phone are required.');
      return;
    }

    const hasLatitude = draft.latitude.trim() !== '';
    const hasLongitude = draft.longitude.trim() !== '';

    if (hasLatitude !== hasLongitude) {
      setError('Enter both latitude and longitude, or leave both empty.');
      return;
    }

    const latitude = hasLatitude ? Number(draft.latitude) : null;
    const longitude = hasLongitude ? Number(draft.longitude) : null;

    if (
      (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      setError('Please enter valid geographic coordinates.');
      return;
    }

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`/api/platform/hotels/${encodeURIComponent(hotel.id)}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...draft,
          latitude,
          longitude,
          name: draft.name.trim(),
          address: draft.address.trim(),
          city: draft.city.trim(),
          region: draft.region.trim() || null,
          nameAm: draft.nameAm.trim() || null,
          description: draft.description.trim() || null,
          descriptionAm: draft.descriptionAm.trim() || null,
          email: draft.email.trim() || null,
          phone: draft.phone.trim(),
          country: draft.country.trim().toUpperCase(),
          currency: draft.currency.trim().toUpperCase(),
        }),
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || 'Unable to save hotel profile.');
      }

      await onSaved();
      setEditing(false);
      setMessage('Hotel profile saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save hotel profile.');
    } finally {
      setSaving(false);
    }
  };

  const fields: {
    key: keyof ProfileDraft;
    label: string;
    type?: string;
    required?: boolean;
    wide?: boolean;
  }[] = [
    { key: 'name', label: 'Hotel name', required: true },
    { key: 'nameAm', label: 'Hotel name (Amharic)' },
    { key: 'phone', label: 'Phone number', required: true },
    { key: 'email', label: 'Email address', type: 'email' },
    { key: 'address', label: 'Address', required: true, wide: true },
    { key: 'city', label: 'City', required: true },
    { key: 'region', label: 'Region' },
    { key: 'country', label: 'Country code', required: true },
    { key: 'latitude', label: 'Latitude', type: 'number' },
    { key: 'longitude', label: 'Longitude', type: 'number' },
    { key: 'currency', label: 'Currency code', required: true },
    { key: 'checkInTime', label: 'Check-in time', type: 'time', required: true },
    { key: 'checkOutTime', label: 'Check-out time', type: 'time', required: true },
  ];

  return (
    <section className="profile-editor">
      <div className="heading">
        <div>
          <h2>Hotel profile editor</h2>
          <p>Manage the information for this hotel using the shared platform profile.</p>
        </div>

        {!editing && (
          <button
            type="button"
            className="edit-button"
            onClick={() => {
              setDraft(toDraft(hotel));
              setError('');
              setMessage('');
              setEditing(true);
            }}
          >
            Edit hotel profile
          </button>
        )}
      </div>

      {message && (
        <p className="feedback success" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="feedback failure" role="alert">
          {error}
        </p>
      )}

      {editing ? (
        <form onSubmit={saveProfile}>
          <div className="fields">
            {fields.map((field) => (
              <label key={field.key} className={field.wide ? 'wide' : ''}>
                <span>
                  {field.label}
                  {field.required ? ' *' : ''}
                </span>
                <input
                  type={field.type || 'text'}
                  value={draft[field.key]}
                  required={field.required}
                  step={field.type === 'number' ? 'any' : undefined}
                  onChange={(event) => updateField(field.key, event.target.value)}
                />
              </label>
            ))}

            <label className="wide">
              <span>Description (English)</span>
              <textarea
                rows={4}
                maxLength={3000}
                value={draft.description}
                onChange={(event) => updateField('description', event.target.value)}
              />
            </label>

            <label className="wide">
              <span>Description (Amharic)</span>
              <textarea
                rows={4}
                maxLength={3000}
                value={draft.descriptionAm}
                onChange={(event) => updateField('descriptionAm', event.target.value)}
              />
            </label>
          </div>

          <div className="actions">
            <button
              type="button"
              className="cancel-button"
              disabled={saving}
              onClick={() => {
                setDraft(toDraft(hotel));
                setEditing(false);
                setError('');
              }}
            >
              Cancel
            </button>

            <button type="submit" className="save-button" disabled={saving}>
              {saving ? 'Saving...' : 'Save hotel profile'}
            </button>
          </div>
        </form>
      ) : (
        <p className="readonly-note">
          Profile editing is available to authorized platform administrators. Changes are recorded
          in the platform audit log.
        </p>
      )}

      <style jsx>{`
        .profile-editor {
          overflow: hidden;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: white;
          color: #172033;
        }

        .heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 18px 20px;
          border-bottom: 1px solid #edf0f4;
        }

        .heading h2 {
          margin: 0;
          font-size: 16px;
        }

        .heading p,
        .readonly-note {
          color: #64748b;
          font-size: 12px;
          line-height: 1.6;
        }

        .heading p {
          margin: 6px 0 0;
        }

        .fields {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          padding: 20px;
        }

        label {
          display: flex;
          flex-direction: column;
          gap: 7px;
          min-width: 0;
        }

        label span {
          color: #475569;
          font-size: 12px;
          font-weight: 650;
        }

        input,
        textarea {
          width: 100%;
          box-sizing: border-box;
          padding: 10px 11px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          background: white;
          color: #172033;
          font: inherit;
          font-size: 13px;
        }

        input:focus,
        textarea:focus {
          outline: 2px solid #bfdbfe;
          border-color: #2563eb;
        }

        textarea {
          resize: vertical;
        }

        .wide {
          grid-column: 1 / -1;
        }

        .actions {
          display: flex;
          justify-content: flex-end;
          gap: 10px;
          padding: 0 20px 20px;
        }

        button {
          padding: 10px 15px;
          border: 0;
          border-radius: 7px;
          font-size: 12px;
          font-weight: 650;
          cursor: pointer;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .edit-button,
        .save-button {
          background: #1d4ed8;
          color: white;
        }

        .cancel-button {
          border: 1px solid #dbe2ea;
          background: white;
          color: #334155;
        }

        .feedback {
          margin: 16px 20px 0;
          padding: 11px 13px;
          border-radius: 8px;
          font-size: 13px;
        }

        .success {
          background: #dcfce7;
          color: #166534;
        }

        .failure {
          background: #fee2e2;
          color: #991b1b;
        }

        .readonly-note {
          margin: 0;
          padding: 18px 20px;
        }

        @media (max-width: 640px) {
          .heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .fields {
            grid-template-columns: 1fr;
          }

          .wide {
            grid-column: auto;
          }

          .actions {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </section>
  );
}

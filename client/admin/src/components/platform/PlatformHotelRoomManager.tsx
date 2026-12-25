'use client';

import { useCallback, useEffect, useState } from 'react';

type RoomType = {
  id: string;
  name: string;
  nameAm?: string | null;
  description?: string | null;
  basePriceMinor: number;
  currency: string;
  maxAdults: number;
  maxChildren: number;
  bedConfig?: string | null;
  sizeSqm?: number | null;
  isActive: boolean;
  _count?: { rooms: number; bookings: number };
};

type PhysicalRoom = {
  id: string;
  roomNumber: string;
  floor?: number | null;
  status: string;
  roomTypeId: string;
  roomType?: { id: string; name: string; currency?: string };
};

type RoomTypeForm = {
  name: string;
  nameAm: string;
  basePrice: string;
  currency: string;
  maxAdults: string;
  maxChildren: string;
  bedConfig: string;
  sizeSqm: string;
  description: string;
};

type RoomForm = {
  roomNumber: string;
  roomTypeId: string;
  floor: string;
};

const emptyRoomType: RoomTypeForm = {
  name: '',
  nameAm: '',
  basePrice: '',
  currency: 'ETB',
  maxAdults: '2',
  maxChildren: '0',
  bedConfig: '',
  sizeSqm: '',
  description: '',
};

const emptyRoom: RoomForm = {
  roomNumber: '',
  roomTypeId: '',
  floor: '',
};

function messageFrom(data: unknown, fallback: string) {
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
    throw new Error(messageFrom(data, 'The request could not be completed.'));
  }
  return data as T;
}

export default function PlatformHotelRoomManager({ hotelId }: { hotelId: string }) {
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [rooms, setRooms] = useState<PhysicalRoom[]>([]);
  const [roomTypeForm, setRoomTypeForm] = useState<RoomTypeForm>(emptyRoomType);
  const [roomForm, setRoomForm] = useState<RoomForm>(emptyRoom);
  const [editingRoomTypeId, setEditingRoomTypeId] = useState<string | null>(null);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'types' | 'rooms'>('types');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const roomTypesUrl = `/api/platform/hotels/${encodeURIComponent(hotelId)}/room-types`;
  const roomsUrl = `/api/platform/hotels/${encodeURIComponent(hotelId)}/rooms`;

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [typeResponse, roomResponse] = await Promise.all([
        fetch(roomTypesUrl, { cache: 'no-store' }),
        fetch(roomsUrl, { cache: 'no-store' }),
      ]);

      const [typeData, roomData] = await Promise.all([
        readResponse<RoomType[]>(typeResponse),
        readResponse<PhysicalRoom[]>(roomResponse),
      ]);

      setRoomTypes(Array.isArray(typeData) ? typeData : []);
      setRooms(Array.isArray(roomData) ? roomData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel inventory.');
    } finally {
      setLoading(false);
    }
  }, [roomTypesUrl, roomsUrl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function saveRoomType(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const payload = {
      name: roomTypeForm.name.trim(),
      nameAm: roomTypeForm.nameAm.trim() || null,
      description: roomTypeForm.description.trim() || null,
      basePriceMinor: Math.round(Number(roomTypeForm.basePrice) * 100),
      currency: roomTypeForm.currency.trim().toUpperCase(),
      maxAdults: Number(roomTypeForm.maxAdults),
      maxChildren: Number(roomTypeForm.maxChildren),
      bedConfig: roomTypeForm.bedConfig.trim() || null,
      sizeSqm: roomTypeForm.sizeSqm ? Number(roomTypeForm.sizeSqm) : null,
    };

    try {
      const response = await fetch(
        editingRoomTypeId ? `${roomTypesUrl}/${editingRoomTypeId}` : roomTypesUrl,
        {
          method: editingRoomTypeId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );

      await readResponse<RoomType>(response);
      setRoomTypeForm(emptyRoomType);
      setEditingRoomTypeId(null);
      setNotice(editingRoomTypeId ? 'Room type updated.' : 'Room type created.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save room type.');
    } finally {
      setSaving(false);
    }
  }

  function editRoomType(roomType: RoomType) {
    setActiveTab('types');
    setEditingRoomTypeId(roomType.id);
    setRoomTypeForm({
      name: roomType.name,
      nameAm: roomType.nameAm ?? '',
      basePrice: (roomType.basePriceMinor / 100).toString(),
      currency: roomType.currency,
      maxAdults: String(roomType.maxAdults),
      maxChildren: String(roomType.maxChildren),
      bedConfig: roomType.bedConfig ?? '',
      sizeSqm: roomType.sizeSqm == null ? '' : String(roomType.sizeSqm),
      description: roomType.description ?? '',
    });
  }

  async function toggleRoomType(roomType: RoomType) {
    setError('');
    setNotice('');

    try {
      const response = await fetch(`${roomTypesUrl}/${roomType.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !roomType.isActive }),
      });

      await readResponse<RoomType>(response);
      setNotice(roomType.isActive ? 'Room type deactivated.' : 'Room type activated.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to change room type status.');
    }
  }

  async function saveRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');

    const payload = {
      roomNumber: roomForm.roomNumber.trim(),
      roomTypeId: roomForm.roomTypeId,
      floor: roomForm.floor.trim() === '' ? null : Number(roomForm.floor),
    };

    try {
      const response = await fetch(editingRoomId ? `${roomsUrl}/${editingRoomId}` : roomsUrl, {
        method: editingRoomId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      await readResponse<PhysicalRoom>(response);
      setRoomForm(emptyRoom);
      setEditingRoomId(null);
      setNotice(editingRoomId ? 'Room updated.' : 'Room created.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save room.');
    } finally {
      setSaving(false);
    }
  }

  function editRoom(room: PhysicalRoom) {
    setActiveTab('rooms');
    setEditingRoomId(room.id);
    setRoomForm({
      roomNumber: room.roomNumber,
      roomTypeId: room.roomTypeId,
      floor: room.floor == null ? '' : String(room.floor),
    });
  }

  const statusCounts = rooms.reduce<Record<string, number>>((counts, room) => {
    const status = room.status || 'UNKNOWN';
    counts[status] = (counts[status] ?? 0) + 1;
    return counts;
  }, {});

  const activeRoomTypes = roomTypes.filter((roomType) => roomType.isActive);

  return (
    <section className="platform-room-manager">
      <div className="prm-heading">
        <div>
          <h2>Room Management</h2>
          <p>Manage room categories, pricing, and physical room inventory.</p>
        </div>
        <button type="button" className="prm-secondary" onClick={() => void loadData()}>
          Refresh
        </button>
      </div>

      <div className="prm-summary">
        <div className="prm-stat">
          <span>Total physical rooms</span>
          <strong>{rooms.length}</strong>
        </div>
        <div className="prm-stat">
          <span>Room types</span>
          <strong>{roomTypes.length}</strong>
        </div>
        <div className="prm-stat">
          <span>Active room types</span>
          <strong>{activeRoomTypes.length}</strong>
        </div>
        {Object.entries(statusCounts).map(([status, count]) => (
          <div className="prm-stat" key={status}>
            <span>{status.replaceAll('_', ' ').toLowerCase()}</span>
            <strong>{count}</strong>
          </div>
        ))}
      </div>

      {error && <div className="prm-alert prm-error">{error}</div>}
      {notice && <div className="prm-alert prm-success">{notice}</div>}

      <div className="prm-tabs">
        <button
          type="button"
          className={activeTab === 'types' ? 'selected' : ''}
          onClick={() => setActiveTab('types')}
        >
          Room types
        </button>
        <button
          type="button"
          className={activeTab === 'rooms' ? 'selected' : ''}
          onClick={() => setActiveTab('rooms')}
        >
          Physical rooms
        </button>
      </div>

      {loading ? (
        <p className="prm-muted">Loading hotel inventory...</p>
      ) : activeTab === 'types' ? (
        <div className="prm-layout">
          <div className="prm-panel">
            <h3>{editingRoomTypeId ? 'Edit room type' : 'Create room type'}</h3>
            <form onSubmit={saveRoomType} className="prm-form">
              <label>
                Room type name *
                <input
                  required
                  maxLength={100}
                  value={roomTypeForm.name}
                  onChange={(event) =>
                    setRoomTypeForm({ ...roomTypeForm, name: event.target.value })
                  }
                />
              </label>
              <label>
                Amharic name
                <input
                  maxLength={100}
                  value={roomTypeForm.nameAm}
                  onChange={(event) =>
                    setRoomTypeForm({ ...roomTypeForm, nameAm: event.target.value })
                  }
                />
              </label>
              <div className="prm-fields">
                <label>
                  Nightly price *
                  <input
                    required
                    type="number"
                    min="0"
                    step="0.01"
                    value={roomTypeForm.basePrice}
                    onChange={(event) =>
                      setRoomTypeForm({ ...roomTypeForm, basePrice: event.target.value })
                    }
                  />
                </label>
                <label>
                  Currency
                  <input
                    required
                    maxLength={3}
                    minLength={3}
                    value={roomTypeForm.currency}
                    onChange={(event) =>
                      setRoomTypeForm({ ...roomTypeForm, currency: event.target.value })
                    }
                  />
                </label>
              </div>
              <div className="prm-fields">
                <label>
                  Maximum adults *
                  <input
                    required
                    type="number"
                    min="1"
                    max="20"
                    value={roomTypeForm.maxAdults}
                    onChange={(event) =>
                      setRoomTypeForm({ ...roomTypeForm, maxAdults: event.target.value })
                    }
                  />
                </label>
                <label>
                  Maximum children
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={roomTypeForm.maxChildren}
                    onChange={(event) =>
                      setRoomTypeForm({ ...roomTypeForm, maxChildren: event.target.value })
                    }
                  />
                </label>
              </div>
              <label>
                Bed configuration
                <input
                  maxLength={200}
                  placeholder="Example: 1 king bed"
                  value={roomTypeForm.bedConfig}
                  onChange={(event) =>
                    setRoomTypeForm({ ...roomTypeForm, bedConfig: event.target.value })
                  }
                />
              </label>
              <label>
                Room size (m²)
                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={roomTypeForm.sizeSqm}
                  onChange={(event) =>
                    setRoomTypeForm({ ...roomTypeForm, sizeSqm: event.target.value })
                  }
                />
              </label>
              <label>
                Description
                <textarea
                  maxLength={2000}
                  rows={3}
                  value={roomTypeForm.description}
                  onChange={(event) =>
                    setRoomTypeForm({ ...roomTypeForm, description: event.target.value })
                  }
                />
              </label>
              <div className="prm-actions">
                <button type="submit" disabled={saving}>
                  {saving ? 'Saving...' : editingRoomTypeId ? 'Save changes' : 'Create room type'}
                </button>
                {editingRoomTypeId && (
                  <button
                    type="button"
                    className="prm-secondary"
                    onClick={() => {
                      setEditingRoomTypeId(null);
                      setRoomTypeForm(emptyRoomType);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="prm-panel">
            <h3>Room types ({roomTypes.length})</h3>
            {roomTypes.length === 0 ? (
              <p className="prm-muted">No room types have been created for this hotel.</p>
            ) : (
              <div className="prm-list">
                {roomTypes.map((roomType) => (
                  <article className="prm-item" key={roomType.id}>
                    <div className="prm-item-top">
                      <div>
                        <strong>{roomType.name}</strong>
                        {roomType.nameAm && <p>{roomType.nameAm}</p>}
                      </div>
                      <span className={roomType.isActive ? 'prm-active' : 'prm-inactive'}>
                        {roomType.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p>
                      {roomType.currency} {(roomType.basePriceMinor / 100).toLocaleString()} / night
                    </p>
                    <p className="prm-muted">
                      {roomType.bedConfig || 'Bed configuration not set'} · {roomType.maxAdults}{' '}
                      adults · {roomType._count?.rooms ?? 0} rooms ·{' '}
                      {roomType._count?.bookings ?? 0} bookings
                    </p>
                    <div className="prm-actions">
                      <button
                        type="button"
                        className="prm-secondary"
                        onClick={() => editRoomType(roomType)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="prm-secondary"
                        onClick={() => void toggleRoomType(roomType)}
                      >
                        {roomType.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="prm-layout">
          <div className="prm-panel">
            <h3>{editingRoomId ? 'Edit physical room' : 'Add physical room'}</h3>
            <form onSubmit={saveRoom} className="prm-form">
              <label>
                Room number *
                <input
                  required
                  maxLength={30}
                  value={roomForm.roomNumber}
                  onChange={(event) => setRoomForm({ ...roomForm, roomNumber: event.target.value })}
                />
              </label>
              <label>
                Room type *
                <select
                  required
                  value={roomForm.roomTypeId}
                  onChange={(event) => setRoomForm({ ...roomForm, roomTypeId: event.target.value })}
                >
                  <option value="">Select room type</option>
                  {activeRoomTypes.map((roomType) => (
                    <option value={roomType.id} key={roomType.id}>
                      {roomType.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Floor
                <input
                  type="number"
                  min="-1000"
                  max="1000"
                  value={roomForm.floor}
                  onChange={(event) => setRoomForm({ ...roomForm, floor: event.target.value })}
                />
              </label>
              <div className="prm-actions">
                <button type="submit" disabled={saving || activeRoomTypes.length === 0}>
                  {saving ? 'Saving...' : editingRoomId ? 'Save changes' : 'Add room'}
                </button>
                {editingRoomId && (
                  <button
                    type="button"
                    className="prm-secondary"
                    onClick={() => {
                      setEditingRoomId(null);
                      setRoomForm(emptyRoom);
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
              {activeRoomTypes.length === 0 && (
                <p className="prm-muted">Create and activate a room type before adding rooms.</p>
              )}
            </form>
          </div>

          <div className="prm-panel">
            <h3>Physical rooms ({rooms.length})</h3>
            {rooms.length === 0 ? (
              <p className="prm-muted">No physical rooms have been added for this hotel.</p>
            ) : (
              <div className="prm-table-wrap">
                <table className="prm-table">
                  <thead>
                    <tr>
                      <th>Room</th>
                      <th>Room type</th>
                      <th>Floor</th>
                      <th>Current status</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.map((room) => (
                      <tr key={room.id}>
                        <td>{room.roomNumber}</td>
                        <td>
                          {room.roomType?.name ??
                            roomTypes.find((type) => type.id === room.roomTypeId)?.name ??
                            'Unknown'}
                        </td>
                        <td>{room.floor ?? '—'}</td>
                        <td>{(room.status || 'UNKNOWN').replaceAll('_', ' ')}</td>
                        <td>
                          <button
                            type="button"
                            className="prm-secondary"
                            disabled={room.status === 'OCCUPIED' || room.status === 'RESERVED'}
                            title={
                              room.status === 'OCCUPIED' || room.status === 'RESERVED'
                                ? 'Occupied or reserved rooms cannot be edited.'
                                : 'Edit room'
                            }
                            onClick={() => editRoom(room)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="prm-muted prm-footnote">
              Room status is controlled by the booking and hotel operations workflow. It cannot be
              changed here.
            </p>
          </div>
        </div>
      )}

      <style jsx>{`
        .platform-room-manager {
          margin-top: 28px;
          color: #172033;
        }
        .prm-heading,
        .prm-item-top,
        .prm-actions {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }
        .prm-heading h2 {
          margin: 0;
          font-size: 20px;
        }
        .prm-heading p,
        .prm-muted {
          color: #64748b;
          font-size: 13px;
        }
        .prm-summary {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin: 18px 0;
        }
        .prm-stat {
          flex: 1 1 125px;
          padding: 14px;
          border: 1px solid #e2e8f0;
          border-radius: 10px;
          background: #fff;
        }
        .prm-stat span {
          display: block;
          color: #64748b;
          font-size: 12px;
          text-transform: capitalize;
        }
        .prm-stat strong {
          display: block;
          margin-top: 5px;
          font-size: 22px;
        }
        .prm-alert {
          padding: 11px 14px;
          border-radius: 8px;
          margin: 12px 0;
          font-size: 13px;
        }
        .prm-error {
          background: #fef2f2;
          color: #991b1b;
        }
        .prm-success {
          background: #f0fdf4;
          color: #166534;
        }
        .prm-tabs {
          display: flex;
          gap: 8px;
          margin: 18px 0;
          border-bottom: 1px solid #e2e8f0;
        }
        .prm-tabs button {
          border: 0;
          border-bottom: 2px solid transparent;
          background: transparent;
          padding: 10px 14px;
          color: #64748b;
          cursor: pointer;
          font-weight: 600;
        }
        .prm-tabs button.selected {
          color: #1d4ed8;
          border-bottom-color: #2563eb;
        }
        .prm-layout {
          display: grid;
          grid-template-columns: minmax(260px, 0.85fr) minmax(0, 1.5fr);
          gap: 16px;
        }
        .prm-panel {
          min-width: 0;
          padding: 18px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: #fff;
        }
        .prm-panel h3 {
          margin: 0 0 16px;
          font-size: 16px;
        }
        .prm-form {
          display: grid;
          gap: 12px;
        }
        .prm-form label {
          display: grid;
          gap: 6px;
          color: #475569;
          font-size: 12px;
          font-weight: 600;
        }
        .prm-form input,
        .prm-form select,
        .prm-form textarea {
          width: 100%;
          min-width: 0;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          padding: 9px 10px;
          color: #172033;
          background: #fff;
          font: inherit;
          font-weight: 400;
        }
        .prm-fields {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }
        .prm-actions {
          justify-content: flex-start;
          flex-wrap: wrap;
          margin-top: 8px;
        }
        .prm-actions button,
        .prm-heading button {
          border: 0;
          border-radius: 7px;
          padding: 9px 13px;
          background: #1d4ed8;
          color: #fff;
          cursor: pointer;
          font-size: 12px;
          font-weight: 600;
        }
        .prm-actions button:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .prm-actions button.prm-secondary,
        .prm-heading button.prm-secondary {
          border: 1px solid #cbd5e1;
          background: #fff;
          color: #334155;
        }
        .prm-list {
          display: grid;
          gap: 10px;
        }
        .prm-item {
          padding: 14px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
        }
        .prm-item p {
          margin: 8px 0 0;
          font-size: 13px;
        }
        .prm-item-top strong {
          font-size: 14px;
        }
        .prm-item-top p {
          color: #64748b;
        }
        .prm-active,
        .prm-inactive {
          border-radius: 20px;
          padding: 4px 9px;
          font-size: 11px;
        }
        .prm-active {
          background: #dcfce7;
          color: #166534;
        }
        .prm-inactive {
          background: #f1f5f9;
          color: #475569;
        }
        .prm-table-wrap {
          overflow-x: auto;
        }
        .prm-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          text-align: left;
        }
        .prm-table th,
        .prm-table td {
          padding: 11px 9px;
          border-bottom: 1px solid #e2e8f0;
          white-space: nowrap;
        }
        .prm-table th {
          color: #64748b;
          font-weight: 600;
        }
        .prm-table td button {
          padding: 6px 9px;
        }
        .prm-footnote {
          margin-top: 14px;
        }
        @media (max-width: 850px) {
          .prm-layout {
            grid-template-columns: 1fr;
          }
        }
        @media (max-width: 480px) {
          .prm-heading {
            align-items: flex-start;
          }
          .prm-fields {
            grid-template-columns: 1fr;
          }
          .prm-panel {
            padding: 13px;
          }
        }
      `}</style>
    </section>
  );
}

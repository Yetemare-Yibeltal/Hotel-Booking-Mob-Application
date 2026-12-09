'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  ChevronDown,
  Filter,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';

type RoomStatus =
  | 'AVAILABLE'
  | 'OCCUPIED'
  | 'RESERVED'
  | 'CLEANING'
  | 'MAINTENANCE'
  | 'OUT_OF_SERVICE';

interface HotelMembership {
  role: string;
  hotel: {
    id: string;
    slug: string;
    name: string;
    nameAm?: string | null;
  };
}

interface ProfileResponse {
  hotels?: HotelMembership[];
}

interface RoomType {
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
  _count?: {
    rooms: number;
    bookings: number;
  };
}

interface HotelRoom {
  id: string;
  hotelId: string;
  roomTypeId: string;
  roomNumber: string;
  floor: number | null;
  status: RoomStatus;
  createdAt: string;
  updatedAt: string;
  roomType: {
    id: string;
    name: string;
    nameAm?: string | null;
    basePriceMinor: number;
    currency: string;
    maxAdults?: number;
    maxChildren?: number;
    bedConfig?: string | null;
    sizeSqm?: number | null;
  };
}

interface RoomFormData {
  roomNumber: string;
  roomTypeId: string;
  floor: string;
}

const STATUS_OPTIONS: { value: RoomStatus; label: string }[] = [
  { value: 'AVAILABLE', label: 'Available' },
  { value: 'OCCUPIED', label: 'Occupied' },
  { value: 'RESERVED', label: 'Reserved' },
  { value: 'CLEANING', label: 'Cleaning' },
  { value: 'MAINTENANCE', label: 'Maintenance' },
  { value: 'OUT_OF_SERVICE', label: 'Out of service' },
];

const EMPTY_FORM: RoomFormData = {
  roomNumber: '',
  roomTypeId: '',
  floor: '',
};

function formatMoney(amountMinor: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(amountMinor / 100);
  } catch {
    return `${(amountMinor / 100).toFixed(2)} ${currency}`;
  }
}

function statusStyle(status: RoomStatus) {
  const styles: Record<RoomStatus, { background: string; color: string }> = {
    AVAILABLE: { background: '#e8f5ee', color: '#187346' },
    OCCUPIED: { background: '#e8f0ff', color: '#2456a6' },
    RESERVED: { background: '#fff7e6', color: '#a15c00' },
    CLEANING: { background: '#f1eaff', color: '#7042a5' },
    MAINTENANCE: { background: '#fff0ef', color: '#b42318' },
    OUT_OF_SERVICE: { background: '#f2f3f5', color: '#5f6872' },
  };

  return styles[status];
}

function statusLabel(status: RoomStatus) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function isRoomStatus(value: string): value is RoomStatus {
  return STATUS_OPTIONS.some((option) => option.value === value);
}

function extractArray<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];

  if (data && typeof data === 'object' && 'items' in data) {
    const items = (data as { items?: unknown }).items;
    if (Array.isArray(items)) return items as T[];
  }

  return [];
}

export default function HotelRoomsPage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [hotelId, setHotelId] = useState('');
  const [hotelName, setHotelName] = useState('');

  const [rooms, setRooms] = useState<HotelRoom[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roomTypeFilter, setRoomTypeFilter] = useState('');

  const [initializing, setInitializing] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<HotelRoom | null>(null);
  const [form, setForm] = useState<RoomFormData>(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const selectedHotel = useMemo(
    () => hotels.find((membership) => membership.hotel.id === hotelId),
    [hotels, hotelId],
  );

  const canManageRooms = ['HOTEL_OWNER', 'HOTEL_MANAGER'].includes(selectedHotel?.role ?? '');

  const canUpdateStatus = ['HOTEL_OWNER', 'HOTEL_MANAGER', 'RECEPTIONIST', 'HOUSEKEEPING'].includes(
    selectedHotel?.role ?? '',
  );

  const activeRoomTypes = useMemo(
    () => roomTypes.filter((roomType) => roomType.isActive),
    [roomTypes],
  );

  const filteredRooms = useMemo(() => {
    const normalizedSearch = search.toLowerCase();

    return rooms.filter((room) => {
      const matchesSearch =
        !normalizedSearch ||
        room.roomNumber.toLowerCase().includes(normalizedSearch) ||
        room.roomType.name.toLowerCase().includes(normalizedSearch);

      const matchesStatus = !statusFilter || room.status === statusFilter;

      const matchesType = !roomTypeFilter || room.roomTypeId === roomTypeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [rooms, search, statusFilter, roomTypeFilter]);

  const statistics = useMemo(() => {
    return {
      total: rooms.length,
      available: rooms.filter((room) => room.status === 'AVAILABLE').length,
      occupied: rooms.filter((room) => room.status === 'OCCUPIED').length,
      reserved: rooms.filter((room) => room.status === 'RESERVED').length,
      attention: rooms.filter(
        (room) =>
          room.status === 'CLEANING' ||
          room.status === 'MAINTENANCE' ||
          room.status === 'OUT_OF_SERVICE',
      ).length,
    };
  }, [rooms]);

  useEffect(() => {
    let active = true;

    async function initialize() {
      setInitializing(true);
      setError('');

      try {
        const response = await fetch('/api/auth/me', {
          method: 'GET',
          cache: 'no-store',
        });

        if (response.status === 401) {
          window.location.assign('/login');
          return;
        }

        if (!response.ok) {
          throw new Error('Unable to load your hotel account.');
        }

        const profile = (await response.json()) as ProfileResponse;
        const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

        if (!active) return;

        setHotels(memberships);

        const requestedHotelId = new URLSearchParams(window.location.search).get('hotelId');

        const selectedMembership =
          memberships.find((membership) => membership.hotel.id === requestedHotelId) ??
          memberships[0];

        if (selectedMembership) {
          setHotelId(selectedMembership.hotel.id);
          setHotelName(selectedMembership.hotel.name);
        }
      } catch (cause) {
        if (active) {
          setError(cause instanceof Error ? cause.message : 'Unable to initialize hotel rooms.');
        }
      } finally {
        if (active) setInitializing(false);
      }
    }

    void initialize();

    return () => {
      active = false;
    };
  }, []);

  const loadRooms = useCallback(
    async (signal?: AbortSignal) => {
      if (!hotelId) return;

      setLoading(true);
      setError('');

      try {
        const basePath = `/api/hotels/${encodeURIComponent(hotelId)}`;

        const [roomsResponse, typesResponse] = await Promise.all([
          fetch(`${basePath}/rooms`, {
            method: 'GET',
            cache: 'no-store',
            signal,
          }),
          fetch(`${basePath}/room-types`, {
            method: 'GET',
            cache: 'no-store',
            signal,
          }),
        ]);

        if (roomsResponse.status === 401 || typesResponse.status === 401) {
          window.location.assign('/login');
          return;
        }

        const [roomsData, typesData] = await Promise.all([
          roomsResponse.json(),
          typesResponse.json(),
        ]);

        if (!roomsResponse.ok) {
          throw new Error(roomsData.message || 'Unable to load hotel rooms.');
        }

        if (!typesResponse.ok) {
          throw new Error(typesData.message || 'Unable to load hotel room types.');
        }

        const roomItems = extractArray<HotelRoom>(roomsData);
        const typeItems = extractArray<RoomType>(typesData);

        setRooms(roomItems);
        setRoomTypes(typeItems);

        const membership = hotels.find((item) => item.hotel.id === hotelId);

        setHotelName(membership?.hotel.name ?? 'Hotel');
      } catch (cause) {
        if (cause instanceof Error && cause.name === 'AbortError') return;

        setError(cause instanceof Error ? cause.message : 'Unable to retrieve hotel rooms.');
        setRooms([]);
        setRoomTypes([]);
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [hotelId, hotels],
  );

  useEffect(() => {
    if (!hotelId || initializing) return;

    const controller = new AbortController();

    void loadRooms(controller.signal);

    return () => controller.abort();
  }, [hotelId, initializing, loadRooms]);

  function changeHotel(nextHotelId: string) {
    if (!nextHotelId || nextHotelId === hotelId) return;

    window.location.assign(`/hotel/rooms?hotelId=${encodeURIComponent(nextHotelId)}`);
  }

  function openCreateModal() {
    setEditingRoom(null);
    setForm({
      ...EMPTY_FORM,
      roomTypeId: activeRoomTypes[0]?.id ?? '',
    });
    setFormError('');
    setSuccess('');
    setModalOpen(true);
  }

  function openEditModal(room: HotelRoom) {
    setEditingRoom(room);
    setForm({
      roomNumber: room.roomNumber,
      roomTypeId: room.roomTypeId,
      floor: room.floor === null ? '' : String(room.floor),
    });
    setFormError('');
    setSuccess('');
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingRoom(null);
    setForm(EMPTY_FORM);
    setFormError('');
  }

  async function submitRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!hotelId) return;

    setFormError('');
    setSuccess('');

    const roomNumber = form.roomNumber.trim();

    if (!roomNumber) {
      setFormError('Room number is required.');
      return;
    }

    if (!form.roomTypeId) {
      setFormError('Select a room type.');
      return;
    }

    let floor: number | null = null;

    if (form.floor.trim() !== '') {
      floor = Number(form.floor);

      if (!Number.isSafeInteger(floor) || Math.abs(floor) > 1000) {
        setFormError('Floor must be a whole number between -1000 and 1000.');
        return;
      }
    }

    setSaving(true);

    try {
      const basePath = `/api/hotels/${encodeURIComponent(hotelId)}/rooms`;

      const endpoint = editingRoom ? `${basePath}/${encodeURIComponent(editingRoom.id)}` : basePath;

      const response = await fetch(endpoint, {
        method: editingRoom ? 'PATCH' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          roomNumber,
          roomTypeId: form.roomTypeId,
          floor,
        }),
      });

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to save the room.');
      }

      setModalOpen(false);
      setEditingRoom(null);
      setForm(EMPTY_FORM);
      setSuccess(editingRoom ? 'Room details updated successfully.' : 'Room created successfully.');

      await loadRooms();
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'Unable to save the room.');
    } finally {
      setSaving(false);
    }
  }

  async function updateRoomStatus(room: HotelRoom, nextStatus: string) {
    if (!hotelId || !isRoomStatus(nextStatus)) return;
    if (room.status === nextStatus) return;

    setError('');
    setSuccess('');

    const previousStatus = room.status;

    setRooms((current) =>
      current.map((item) => (item.id === room.id ? { ...item, status: nextStatus } : item)),
    );

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/rooms/${encodeURIComponent(room.id)}/status`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({ status: nextStatus }),
        },
      );

      if (response.status === 401) {
        window.location.assign('/login');
        return;
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Unable to update room status.');
      }

      setSuccess(`Room ${room.roomNumber} status changed to ${statusLabel(nextStatus)}.`);

      await loadRooms();
    } catch (cause) {
      setRooms((current) =>
        current.map((item) => (item.id === room.id ? { ...item, status: previousStatus } : item)),
      );

      setError(cause instanceof Error ? cause.message : 'Unable to update room status.');
    }
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput('');
    setSearch('');
    setStatusFilter('');
    setRoomTypeFilter('');
  }

  if (initializing) {
    return (
      <div className="loading-screen">
        <LoaderCircle className="animate-spin" size={28} />
        <p>Loading hotel rooms...</p>
      </div>
    );
  }

  if (hotels.length === 0) {
    return (
      <section className="dashboard-card" style={{ padding: 32 }}>
        <AlertCircle size={28} />
        <h2>No hotel workspace available</h2>
        <p>Your account does not have an active hotel membership.</p>
      </section>
    );
  }

  return (
    <div>
      <div
        className="page-heading"
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <span
            style={{
              color: 'var(--primary)',
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            HOTEL OPERATIONS
          </span>
          <h1>Rooms Management</h1>
          <p>Manage physical rooms, room assignments, and operational status.</p>
        </div>

        <div style={{ display: 'flex', gap: 9, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void loadRooms()}
            disabled={loading}
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          {canManageRooms && (
            <button
              type="button"
              className="primary-button"
              onClick={openCreateModal}
              disabled={activeRoomTypes.length === 0}
              title={
                activeRoomTypes.length === 0
                  ? 'Create an active room type before adding rooms.'
                  : 'Add a physical room'
              }
            >
              <Plus size={17} />
              Add room
            </button>
          )}
        </div>
      </div>

      {hotels.length > 1 && (
        <div
          className="hotel-selector-card"
          style={{
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <BedDouble size={20} />
          <div style={{ flex: 1 }}>
            <strong>{hotelName || 'Select hotel'}</strong>
            <p
              style={{
                margin: '3px 0 0',
                color: 'var(--muted)',
                fontSize: 12,
              }}
            >
              Current hotel workspace
            </p>
          </div>

          <div style={{ position: 'relative' }}>
            <select
              aria-label="Select hotel"
              value={hotelId}
              onChange={(event) => changeHotel(event.target.value)}
              style={{
                appearance: 'none',
                padding: '10px 34px 10px 12px',
                border: '1px solid var(--border)',
                borderRadius: 9,
                background: 'white',
                maxWidth: 220,
              }}
            >
              {hotels.map((membership) => (
                <option key={membership.hotel.id} value={membership.hotel.id}>
                  {membership.hotel.name}
                </option>
              ))}
            </select>
            <ChevronDown
              size={15}
              style={{
                position: 'absolute',
                right: 10,
                top: 12,
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 14,
            marginBottom: 18,
            background: '#fff0ef',
            color: '#a12c2c',
            borderRadius: 10,
          }}
        >
          <AlertCircle size={18} />
          <span style={{ flex: 1 }}>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            style={{ border: 0, background: 'transparent', cursor: 'pointer' }}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {success && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: 14,
            marginBottom: 18,
            background: '#e8f5ee',
            color: '#187346',
            borderRadius: 10,
          }}
        >
          <CheckCircle2 size={18} />
          <span style={{ flex: 1 }}>{success}</span>
          <button
            type="button"
            onClick={() => setSuccess('')}
            aria-label="Dismiss message"
            style={{ border: 0, background: 'transparent', cursor: 'pointer' }}
          >
            <X size={17} />
          </button>
        </div>
      )}

      <div
        className="dashboard-grid"
        style={{
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          marginBottom: 20,
        }}
      >
        {[
          { label: 'Total rooms', value: statistics.total, color: 'var(--text)' },
          { label: 'Available', value: statistics.available, color: '#187346' },
          { label: 'Occupied', value: statistics.occupied, color: '#2456a6' },
          { label: 'Reserved', value: statistics.reserved, color: '#a15c00' },
          { label: 'Needs attention', value: statistics.attention, color: '#b42318' },
        ].map((item) => (
          <article className="dashboard-card" key={item.label}>
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>{item.label}</span>
            <strong
              style={{
                display: 'block',
                fontSize: 27,
                marginTop: 8,
                color: item.color,
              }}
            >
              {item.value}
            </strong>
          </article>
        ))}
      </div>

      <section className="dashboard-card" style={{ padding: 20, marginBottom: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 9,
            marginBottom: 16,
          }}
        >
          <Filter size={18} />
          <h2 style={{ margin: 0, fontSize: 16 }}>Find rooms</h2>
        </div>

        <form onSubmit={submitSearch}>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <label>
              <span
                style={{
                  display: 'block',
                  fontSize: 12,
                  marginBottom: 7,
                }}
              >
                Room number or type
              </span>
              <div style={{ position: 'relative' }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 11,
                    top: 12,
                    color: 'var(--muted)',
                  }}
                />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search rooms..."
                  maxLength={100}
                  style={{
                    width: '100%',
                    padding: '10px 10px 10px 34px',
                    border: '1px solid var(--border)',
                    borderRadius: 8,
                  }}
                />
              </div>
            </label>

            <label>
              <span
                style={{
                  display: 'block',
                  fontSize: 12,
                  marginBottom: 7,
                }}
              >
                Room status
              </span>
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'white',
                }}
              >
                <option value="">All statuses</option>
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>

            <label>
              <span
                style={{
                  display: 'block',
                  fontSize: 12,
                  marginBottom: 7,
                }}
              >
                Room type
              </span>
              <select
                value={roomTypeFilter}
                onChange={(event) => setRoomTypeFilter(event.target.value)}
                style={{
                  width: '100%',
                  padding: 10,
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  background: 'white',
                }}
              >
                <option value="">All room types</option>
                {roomTypes.map((roomType) => (
                  <option key={roomType.id} value={roomType.id}>
                    {roomType.name}
                    {!roomType.isActive ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>
            </label>

            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className="secondary-button" disabled={loading}>
                <Search size={15} />
                Search
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={resetFilters}
                title="Clear all filters"
              >
                <X size={15} />
                Clear
              </button>
            </div>
          </div>
        </form>
      </section>

      <section className="dashboard-card" style={{ padding: 20 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18 }}>Room inventory</h2>
            <p
              style={{
                color: 'var(--muted)',
                fontSize: 12,
                margin: '5px 0 0',
              }}
            >
              Showing {filteredRooms.length} of {rooms.length} rooms
            </p>
          </div>

          <span style={{ fontSize: 12, color: 'var(--muted)' }}>
            {loading ? 'Updating inventory...' : 'Live data from hotel API'}
          </span>
        </div>

        {loading && rooms.length === 0 ? (
          <div style={{ padding: 40, textAlign: 'center' }}>
            <LoaderCircle className="animate-spin" size={28} style={{ margin: '0 auto 12px' }} />
            <p style={{ color: 'var(--muted)' }}>Loading room inventory...</p>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div style={{ padding: '36px 16px', textAlign: 'center' }}>
            <BedDouble size={36} style={{ margin: '0 auto 12px', color: 'var(--muted)' }} />
            <h3 style={{ margin: '0 0 8px' }}>
              {rooms.length === 0 ? 'No rooms have been added yet' : 'No matching rooms'}
            </h3>
            <p
              style={{
                color: 'var(--muted)',
                fontSize: 13,
                margin: '0 auto 16px',
                maxWidth: 420,
              }}
            >
              {rooms.length === 0
                ? 'Add physical rooms to start managing your hotel inventory.'
                : 'Try changing your search or filters.'}
            </p>

            {rooms.length === 0 && canManageRooms && activeRoomTypes.length > 0 && (
              <button type="button" className="primary-button" onClick={openCreateModal}>
                <Plus size={16} />
                Add your first room
              </button>
            )}

            {rooms.length > 0 && (
              <button type="button" className="secondary-button" onClick={resetFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                minWidth: 850,
              }}
            >
              <thead>
                <tr style={{ borderBottom: '1px solid var(--border)' }}>
                  {[
                    'Room',
                    'Room type',
                    'Floor',
                    'Capacity',
                    'Nightly rate',
                    'Status',
                    'Actions',
                  ].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        padding: '12px 10px',
                        textAlign: 'left',
                        color: 'var(--muted)',
                        fontSize: 11,
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {filteredRooms.map((room) => {
                  const style = statusStyle(room.status);

                  return (
                    <tr key={room.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: 13 }}>
                        <strong>{room.roomNumber}</strong>
                        <div
                          style={{
                            color: 'var(--muted)',
                            fontSize: 11,
                            marginTop: 4,
                          }}
                        >
                          Room ID: {room.id.slice(0, 8)}
                        </div>
                      </td>

                      <td style={{ padding: 13 }}>
                        <strong style={{ fontSize: 13 }}>{room.roomType.name}</strong>
                        {room.roomType.bedConfig && (
                          <div
                            style={{
                              color: 'var(--muted)',
                              fontSize: 11,
                              marginTop: 4,
                            }}
                          >
                            {room.roomType.bedConfig}
                          </div>
                        )}
                      </td>

                      <td style={{ padding: 13, fontSize: 13 }}>
                        {room.floor === null ? '—' : room.floor}
                      </td>

                      <td style={{ padding: 13, fontSize: 13 }}>
                        {room.roomType.maxAdults ?? '—'} adults
                        <div
                          style={{
                            color: 'var(--muted)',
                            fontSize: 11,
                            marginTop: 4,
                          }}
                        >
                          {room.roomType.maxChildren ?? 0} children
                        </div>
                      </td>

                      <td style={{ padding: 13, fontSize: 13 }}>
                        {formatMoney(room.roomType.basePriceMinor, room.roomType.currency)}
                      </td>

                      <td style={{ padding: 13 }}>
                        {canUpdateStatus ? (
                          <select
                            aria-label={`Status for room ${room.roomNumber}`}
                            value={room.status}
                            onChange={(event) => void updateRoomStatus(room, event.target.value)}
                            style={{
                              padding: '7px 9px',
                              border: '1px solid var(--border)',
                              borderRadius: 8,
                              background: style.background,
                              color: style.color,
                              fontWeight: 700,
                              fontSize: 11,
                              maxWidth: 160,
                            }}
                          >
                            {STATUS_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '6px 9px',
                              borderRadius: 20,
                              background: style.background,
                              color: style.color,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            {statusLabel(room.status)}
                          </span>
                        )}
                      </td>

                      <td style={{ padding: 13 }}>
                        {canManageRooms ? (
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => openEditModal(room)}
                            disabled={room.status === 'OCCUPIED' || room.status === 'RESERVED'}
                            title={
                              room.status === 'OCCUPIED' || room.status === 'RESERVED'
                                ? 'Room details cannot be edited while occupied or reserved.'
                                : 'Edit room details'
                            }
                            style={{ fontSize: 12, padding: '7px 10px' }}
                          >
                            Edit
                          </button>
                        ) : (
                          <span style={{ color: 'var(--muted)', fontSize: 12 }}>View only</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {canManageRooms && activeRoomTypes.length === 0 && (
        <div
          style={{
            marginTop: 16,
            padding: 15,
            background: '#fff7e6',
            color: '#805000',
            borderRadius: 10,
            fontSize: 13,
          }}
        >
          <strong>No active room types available.</strong>
          <p style={{ margin: '5px 0 0' }}>
            Create or activate a room type before adding physical rooms.
          </p>
        </div>
      )}

      {modalOpen && (
        <div
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="room-modal-title"
            className="dashboard-card"
            style={{
              width: '100%',
              maxWidth: 520,
              padding: 24,
              margin: 'auto',
              background: 'white',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 20,
              }}
            >
              <div>
                <h2 id="room-modal-title" style={{ margin: 0, fontSize: 20 }}>
                  {editingRoom ? 'Edit room' : 'Add physical room'}
                </h2>
                <p
                  style={{
                    color: 'var(--muted)',
                    fontSize: 12,
                    margin: '6px 0 0',
                  }}
                >
                  {editingRoom
                    ? `Update room ${editingRoom.roomNumber} details.`
                    : 'Register a physical room in your hotel inventory.'}
                </p>
              </div>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close dialog"
                style={{
                  border: 0,
                  background: 'transparent',
                  cursor: 'pointer',
                }}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                style={{
                  padding: 12,
                  marginBottom: 16,
                  background: '#fff0ef',
                  color: '#a12c2c',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                {formError}
              </div>
            )}

            <form onSubmit={submitRoom}>
              <div style={{ display: 'grid', gap: 16 }}>
                <label>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 7,
                    }}
                  >
                    Room number *
                  </span>
                  <input
                    required
                    autoFocus
                    value={form.roomNumber}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        roomNumber: event.target.value,
                      }))
                    }
                    maxLength={30}
                    placeholder="e.g. 101"
                    style={{
                      width: '100%',
                      padding: 11,
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                    }}
                  />
                </label>

                <label>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 7,
                    }}
                  >
                    Room type *
                  </span>
                  <select
                    required
                    value={form.roomTypeId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        roomTypeId: event.target.value,
                      }))
                    }
                    style={{
                      width: '100%',
                      padding: 11,
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      background: 'white',
                    }}
                  >
                    <option value="">Select room type</option>
                    {roomTypes
                      .filter((type) => type.isActive || type.id === editingRoom?.roomTypeId)
                      .map((type) => (
                        <option key={type.id} value={type.id}>
                          {type.name} — {formatMoney(type.basePriceMinor, type.currency)}
                          {!type.isActive ? ' (Inactive)' : ''}
                        </option>
                      ))}
                  </select>
                </label>

                <label>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 13,
                      fontWeight: 600,
                      marginBottom: 7,
                    }}
                  >
                    Floor
                  </span>
                  <input
                    type="number"
                    step="1"
                    min="-1000"
                    max="1000"
                    value={form.floor}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        floor: event.target.value,
                      }))
                    }
                    placeholder="Leave empty if not applicable"
                    style={{
                      width: '100%',
                      padding: 11,
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                    }}
                  />
                </label>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 9,
                  marginTop: 24,
                }}
              >
                <button
                  type="button"
                  className="secondary-button"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button" disabled={saving}>
                  {saving ? (
                    <LoaderCircle size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle2 size={16} />
                  )}
                  {saving ? 'Saving...' : editingRoom ? 'Save changes' : 'Create room'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

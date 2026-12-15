'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Mail,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shield,
  UserRound,
  Users,
  X,
} from 'lucide-react';

type HotelRole = 'HOTEL_OWNER' | 'HOTEL_MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'HOUSEKEEPING';

type HotelMembership = {
  role: HotelRole;
  hotel: {
    id: string;
    name: string;
    slug: string;
  };
};

type StaffMember = {
  id: string;
  hotelId: string;
  role: HotelRole;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string | null;
    phone: string | null;
    isActive?: boolean;
    createdAt?: string;
  };
};

type AuthProfile = {
  id: string;
  fullName: string;
  hotels?: HotelMembership[];
};

const ROLE_LABELS: Record<HotelRole, string> = {
  HOTEL_OWNER: 'Hotel Owner',
  HOTEL_MANAGER: 'Hotel Manager',
  RECEPTIONIST: 'Receptionist',
  ACCOUNTANT: 'Accountant',
  HOUSEKEEPING: 'Housekeeping',
};

const STAFF_ROLES: HotelRole[] = ['HOTEL_MANAGER', 'RECEPTIONIST', 'ACCOUNTANT', 'HOUSEKEEPING'];

function getErrorMessage(data: unknown, fallback: string) {
  if (data && typeof data === 'object' && 'message' in data) {
    const message = (data as { message: unknown }).message;

    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }

  return fallback;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function HotelStaffPage() {
  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [hotelId, setHotelId] = useState('');
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [newRole, setNewRole] = useState<HotelRole>('RECEPTIONIST');

  const [editingId, setEditingId] = useState('');
  const [editingRole, setEditingRole] = useState<HotelRole>('RECEPTIONIST');

  const currentMembership = useMemo(
    () => profile?.hotels?.find((membership) => membership.hotel.id === hotelId),
    [profile, hotelId],
  );

  const isOwner = currentMembership?.role === 'HOTEL_OWNER';
  const canManage = isOwner || currentMembership?.role === 'HOTEL_MANAGER';

  const loadStaff = useCallback(async (selectedHotelId: string) => {
    if (!selectedHotelId) return;

    const response = await fetch(
      `/api/hotels/${encodeURIComponent(selectedHotelId)}/staff/members`,
      { cache: 'no-store' },
    );

    const data = await response.json().catch(() => null);

    if (response.status === 401) {
      window.location.href = '/login';
      return;
    }

    if (!response.ok) {
      throw new Error(getErrorMessage(data, 'Unable to load hotel staff.'));
    }

    if (!Array.isArray(data)) {
      throw new Error('The staff service returned an unexpected response.');
    }

    setStaff(data);
  }, []);

  const initialize = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        cache: 'no-store',
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to load your account.'));
      }

      const user = (data?.user ?? data?.data?.user ?? data?.data ?? data) as AuthProfile;

      if (!user?.id || !Array.isArray(user.hotels)) {
        throw new Error('Your hotel membership information could not be loaded.');
      }

      const manageableHotels = user.hotels.filter(
        (membership) => membership.role === 'HOTEL_OWNER' || membership.role === 'HOTEL_MANAGER',
      );

      setProfile(user);

      if (manageableHotels.length === 0) {
        setHotelId('');
        setStaff([]);
        return;
      }

      const selectedHotel = manageableHotels[0].hotel.id;
      setHotelId(selectedHotel);
      await loadStaff(selectedHotel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, [loadStaff]);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  async function changeHotel(nextHotelId: string) {
    setHotelId(nextHotelId);
    setStaff([]);
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      await loadStaff(nextHotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff.');
    } finally {
      setLoading(false);
    }
  }

  async function refreshStaff() {
    setLoading(true);
    setError('');

    try {
      await loadStaff(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to refresh staff.');
    } finally {
      setLoading(false);
    }
  }

  async function addStaff(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!email.trim() && !phone.trim()) {
      setError('Enter an email address or phone number.');
      return;
    }

    if (email.trim() && phone.trim()) {
      setError('Provide either email or phone, not both.');
      return;
    }

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`/api/hotels/${encodeURIComponent(hotelId)}/staff/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(email.trim() ? { email: email.trim() } : {}),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          role: newRole,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to add this staff member.'));
      }

      setEmail('');
      setPhone('');
      setNewRole('RECEPTIONIST');
      setShowAddModal(false);
      setSuccess('Staff member added successfully.');
      await loadStaff(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add staff member.');
    } finally {
      setSaving(false);
    }
  }

  async function updateStaff(
    member: StaffMember,
    changes: { role?: HotelRole; isActive?: boolean },
  ) {
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(hotelId)}/staff/members/${encodeURIComponent(member.id)}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(changes),
        },
      );

      const data = await response.json().catch(() => null);

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error(getErrorMessage(data, 'Unable to update this staff member.'));
      }

      setEditingId('');
      setSuccess('Staff membership updated successfully.');
      await loadStaff(hotelId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff.');
    } finally {
      setSaving(false);
    }
  }

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase();

    return staff.filter((member) => {
      const matchesSearch =
        !term ||
        member.user.fullName.toLowerCase().includes(term) ||
        (member.user.email ?? '').toLowerCase().includes(term) ||
        (member.user.phone ?? '').toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' && member.isActive) ||
        (statusFilter === 'INACTIVE' && !member.isActive);

      return matchesSearch && matchesStatus;
    });
  }, [staff, search, statusFilter]);

  const activeCount = staff.filter((member) => member.isActive).length;
  const inactiveCount = staff.length - activeCount;

  const manageableHotels =
    profile?.hotels?.filter(
      (membership) => membership.role === 'HOTEL_OWNER' || membership.role === 'HOTEL_MANAGER',
    ) ?? [];

  if (loading && !profile) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
        <span className="ml-3 text-sm text-[var(--muted)]">Loading staff management...</span>
      </main>
    );
  }

  if (error && !profile) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
          <button onClick={() => void initialize()} className="ml-3 font-semibold underline">
            Retry
          </button>
        </div>
      </main>
    );
  }

  if (manageableHotels.length === 0) {
    return (
      <main className="mx-auto max-w-4xl p-6">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-8 text-center">
          <Shield className="mx-auto mb-3 h-10 w-10 text-[var(--muted)]" />
          <h1 className="text-xl font-semibold">Staff Management</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Only hotel owners and hotel managers can manage staff memberships.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
            <Users size={17} />
            Hotel Operations
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Staff Management</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Manage hotel team members, roles, and membership status.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => void refreshStaff()}
            disabled={loading || saving}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--muted)]/10 disabled:opacity-50"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
          <button
            onClick={() => {
              setError('');
              setShowAddModal(true);
            }}
            disabled={!canManage || saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            <Plus size={17} />
            Add Staff
          </button>
        </div>
      </header>

      {manageableHotels.length > 1 && (
        <div className="max-w-md">
          <label className="mb-2 block text-sm font-medium">Select hotel</label>
          <select
            value={hotelId}
            onChange={(event) => void changeHotel(event.target.value)}
            className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm"
          >
            {manageableHotels.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError('')} className="ml-auto" aria-label="Dismiss error">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
          <CheckCircle2 size={18} />
          {success}
          <button onClick={() => setSuccess('')} className="ml-auto" aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Total staff</span>
            <Users size={19} className="text-[var(--muted)]" />
          </div>
          <p className="mt-3 text-3xl font-bold">{staff.length}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Active members</span>
            <CheckCircle2 size={19} className="text-green-600" />
          </div>
          <p className="mt-3 text-3xl font-bold">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--background)] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm text-[var(--muted)]">Inactive members</span>
            <AlertCircle size={19} className="text-[var(--muted)]" />
          </div>
          <p className="mt-3 text-3xl font-bold">{inactiveCount}</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--background)]">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Hotel team</h2>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {filteredStaff.length} of {staff.length} members
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search staff..."
                className="w-full rounded-lg border border-[var(--border)] bg-transparent py-2 pl-9 pr-3 text-sm sm:w-64"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2 text-sm"
            >
              <option value="ALL">All statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-3 p-12 text-sm text-[var(--muted)]">
            <Loader2 size={20} className="animate-spin" />
            Loading hotel staff...
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="p-12 text-center">
            <UserRound className="mx-auto mb-3 h-10 w-10 text-[var(--muted)]" />
            <h3 className="font-semibold">No staff members found</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Try changing your search or add an existing registered user.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-[var(--muted)]/10 text-xs uppercase text-[var(--muted)]">
                <tr>
                  <th className="px-5 py-4 font-semibold">Staff member</th>
                  <th className="px-5 py-4 font-semibold">Role</th>
                  <th className="px-5 py-4 font-semibold">Joined</th>
                  <th className="px-5 py-4 font-semibold">Status</th>
                  <th className="px-5 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredStaff.map((member) => {
                  const isSelf = member.user.id === profile?.id;
                  const isProtectedOwner = member.role === 'HOTEL_OWNER';
                  const canEditMember =
                    canManage &&
                    !isProtectedOwner &&
                    !(
                      currentMembership?.role === 'HOTEL_MANAGER' && member.role === 'HOTEL_MANAGER'
                    ) &&
                    !isSelf;

                  return (
                    <tr key={member.id} className="hover:bg-[var(--muted)]/5">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--muted)]/15 font-semibold">
                            {member.user.fullName.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold">
                              {member.user.fullName}
                              {isSelf && (
                                <span className="ml-2 text-xs text-[var(--muted)]">You</span>
                              )}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
                              {member.user.email && (
                                <span className="inline-flex items-center gap-1">
                                  <Mail size={12} />
                                  {member.user.email}
                                </span>
                              )}
                              {member.user.phone && (
                                <span className="inline-flex items-center gap-1">
                                  <Phone size={12} />
                                  {member.user.phone}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        {editingId === member.id ? (
                          <select
                            value={editingRole}
                            onChange={(event) => setEditingRole(event.target.value as HotelRole)}
                            className="rounded-lg border border-[var(--border)] bg-[var(--background)] px-2 py-2 text-sm"
                          >
                            {STAFF_ROLES.filter((role) => isOwner || role !== 'HOTEL_MANAGER').map(
                              (role) => (
                                <option key={role} value={role}>
                                  {ROLE_LABELS[role]}
                                </option>
                              ),
                            )}
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--muted)]/10 px-2.5 py-1 text-xs font-medium">
                            <Shield size={13} />
                            {ROLE_LABELS[member.role]}
                          </span>
                        )}
                      </td>

                      <td className="px-5 py-4 text-[var(--muted)]">
                        {formatDate(member.createdAt)}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                            member.isActive
                              ? 'bg-green-100 text-green-800'
                              : 'bg-gray-100 text-gray-700'
                          }`}
                        >
                          {member.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {editingId === member.id ? (
                            <>
                              <button
                                onClick={() =>
                                  void updateStaff(member, {
                                    role: editingRole,
                                  })
                                }
                                disabled={saving || editingRole === member.role}
                                className="rounded-lg bg-[var(--primary)] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                              >
                                Save
                              </button>
                              <button
                                onClick={() => setEditingId('')}
                                className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs"
                              >
                                Cancel
                              </button>
                            </>
                          ) : canEditMember ? (
                            <>
                              <button
                                onClick={() => {
                                  setEditingId(member.id);
                                  setEditingRole(member.role);
                                }}
                                className="rounded-lg border border-[var(--border)] px-3 py-2 text-xs font-medium hover:bg-[var(--muted)]/10"
                              >
                                Change role
                              </button>
                              <button
                                onClick={() =>
                                  void updateStaff(member, {
                                    isActive: !member.isActive,
                                  })
                                }
                                disabled={saving}
                                className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                                  member.isActive
                                    ? 'border border-red-200 text-red-700 hover:bg-red-50'
                                    : 'border border-green-200 text-green-700 hover:bg-green-50'
                                }`}
                              >
                                {member.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-[var(--muted)]">Protected</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--background)] p-6 shadow-xl">
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold">Add hotel staff</h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Add an existing registered user to this hotel.
                </p>
              </div>
              <button
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-2 hover:bg-[var(--muted)]/10"
                aria-label="Close dialog"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={addStaff} className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-medium">Email address</label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="staff@example.com"
                  disabled={saving}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm"
                />
              </div>

              <div className="text-center text-xs text-[var(--muted)]">OR</div>

              <div>
                <label className="mb-2 block text-sm font-medium">Phone number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="+251 9..."
                  disabled={saving}
                  className="w-full rounded-lg border border-[var(--border)] bg-transparent px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">Hotel role</label>
                <select
                  value={newRole}
                  onChange={(event) => setNewRole(event.target.value as HotelRole)}
                  disabled={saving}
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--background)] px-3 py-2.5 text-sm"
                >
                  {STAFF_ROLES.filter((role) => isOwner || role !== 'HOTEL_MANAGER').map((role) => (
                    <option key={role} value={role}>
                      {ROLE_LABELS[role]}
                    </option>
                  ))}
                </select>
                {!isOwner && (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    Only the hotel owner can assign the manager role.
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  disabled={saving}
                  className="rounded-lg border border-[var(--border)] px-4 py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving && <Loader2 size={16} className="animate-spin" />}
                  Add staff member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

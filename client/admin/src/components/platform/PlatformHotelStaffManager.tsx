'use client';

import { useCallback, useEffect, useState } from 'react';

type StaffMembership = {
  id: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    isActive: boolean;
  };
};

type StaffUser = {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  isActive: boolean;
  membership?: {
    id: string;
    role: string;
    isActive: boolean;
  } | null;
};

type StaffRole = 'HOTEL_OWNER' | 'HOTEL_MANAGER' | 'RECEPTIONIST' | 'ACCOUNTANT' | 'HOUSEKEEPING';

const STAFF_ROLES: StaffRole[] = [
  'HOTEL_OWNER',
  'HOTEL_MANAGER',
  'RECEPTIONIST',
  'ACCOUNTANT',
  'HOUSEKEEPING',
];

function formatRole(role: string) {
  return role.replaceAll('_', ' ');
}

export default function PlatformHotelStaffManager({ hotelId }: { hotelId: string }) {
  const [memberships, setMemberships] = useState<StaffMembership[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [search, setSearch] = useState('');
  const [users, setUsers] = useState<StaffUser[]>([]);
  const [searching, setSearching] = useState(false);
  const [selectedUser, setSelectedUser] = useState<StaffUser | null>(null);
  const [selectedRole, setSelectedRole] = useState<StaffRole>('RECEPTIONIST');
  const [assigning, setAssigning] = useState(false);
  const [updatingMembership, setUpdatingMembership] = useState<string | null>(null);

  const loadStaff = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/platform/hotels/${hotelId}/staff`, { cache: 'no-store' });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to load hotel staff.');
      }

      setMemberships(Array.isArray(data) ? data : (data?.memberships ?? []));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel staff.');
    } finally {
      setLoading(false);
    }
  }, [hotelId]);

  useEffect(() => {
    void loadStaff();
  }, [loadStaff]);

  useEffect(() => {
    const query = search.trim();

    if (query.length < 2) {
      setUsers([]);
      setSearching(false);
      return;
    }

    let cancelled = false;

    const timer = setTimeout(async () => {
      setSearching(true);

      try {
        const response = await fetch(
          `/api/platform/hotels/${hotelId}/staff/users?q=${encodeURIComponent(query)}`,
          { cache: 'no-store' },
        );

        const data = await response.json().catch(() => null);

        if (!response.ok) {
          throw new Error(data?.message || 'Unable to search users.');
        }

        if (!cancelled) {
          setUsers(Array.isArray(data) ? data : (data?.users ?? []));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to search users.');
        }
      } finally {
        if (!cancelled) {
          setSearching(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [hotelId, search]);

  async function assignStaff() {
    if (!selectedUser) return;

    setAssigning(true);
    setError('');
    setMessage('');

    try {
      const response = await fetch(`/api/platform/hotels/${hotelId}/staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUser.id,
          role: selectedRole,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to assign hotel staff.');
      }

      setMessage(`${selectedUser.fullName} was assigned successfully.`);
      setSelectedUser(null);
      setSearch('');
      setUsers([]);
      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to assign hotel staff.');
    } finally {
      setAssigning(false);
    }
  }

  async function updateMembership(membership: StaffMembership) {
    const nextActive = !membership.isActive;

    if (
      !window.confirm(
        `${nextActive ? 'Reactivate' : 'Deactivate'} ${membership.user.fullName}'s hotel membership?`,
      )
    ) {
      return;
    }

    setUpdatingMembership(membership.id);
    setError('');
    setMessage('');

    try {
      const response = await fetch(
        `/api/platform/hotels/${hotelId}/staff/${membership.id}/status`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ isActive: nextActive }),
        },
      );

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.message || 'Unable to update staff membership.');
      }

      setMessage(
        `${membership.user.fullName}'s membership was ${
          nextActive ? 'reactivated' : 'deactivated'
        }.`,
      );

      await loadStaff();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update staff membership.');
    } finally {
      setUpdatingMembership(null);
    }
  }

  return (
    <section className="platform-staff-manager">
      <div className="staff-heading">
        <div>
          <h2>Hotel staff management</h2>
          <p>Assign users to this hotel and manage their staff memberships.</p>
        </div>

        <button type="button" onClick={() => void loadStaff()} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh staff'}
        </button>
      </div>

      {message && (
        <p className="staff-feedback success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="staff-feedback failure" role="alert">
          {error}
        </p>
      )}

      <div className="staff-assignment">
        <h3>Assign an existing user</h3>

        <label htmlFor="staff-user-search">Search by name, email, or phone</label>
        <input
          id="staff-user-search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setSelectedUser(null);
          }}
          placeholder="Enter at least two characters"
        />

        {searching && <p className="staff-hint">Searching users...</p>}

        {users.length > 0 && (
          <div className="staff-search-results">
            {users.map((user) => (
              <button
                type="button"
                key={user.id}
                className={selectedUser?.id === user.id ? 'selected-user' : ''}
                onClick={() => setSelectedUser(user)}
              >
                <strong>{user.fullName}</strong>
                <span>{user.email}</span>
                {user.phone && <span>{user.phone}</span>}
                {user.membership?.isActive && (
                  <span className="staff-hint">Already has an active hotel membership</span>
                )}
              </button>
            ))}
          </div>
        )}

        {search.trim().length >= 2 && !searching && users.length === 0 && (
          <p className="staff-hint">No matching users found.</p>
        )}

        {selectedUser && (
          <div className="selected-user-panel">
            <p>
              Selected: <strong>{selectedUser.fullName}</strong>
            </p>

            <label htmlFor="staff-role">Hotel role</label>
            <select
              id="staff-role"
              value={selectedRole}
              onChange={(event) => setSelectedRole(event.target.value as StaffRole)}
            >
              {STAFF_ROLES.map((role) => (
                <option key={role} value={role}>
                  {formatRole(role)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void assignStaff()}
              disabled={assigning || !selectedUser.isActive}
            >
              {assigning ? 'Assigning...' : 'Assign to hotel'}
            </button>

            {!selectedUser.isActive && (
              <p className="staff-hint">This user account is inactive and cannot be assigned.</p>
            )}
          </div>
        )}
      </div>

      <div className="staff-list-heading">
        <h3>Staff memberships</h3>
        <span>{memberships.filter((item) => item.isActive).length} active</span>
      </div>

      {loading ? (
        <p className="staff-empty">Loading staff memberships...</p>
      ) : memberships.length === 0 ? (
        <p className="staff-empty">No staff memberships were found.</p>
      ) : (
        <div className="staff-table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Hotel role</th>
                <th>Membership</th>
                <th>User account</th>
                <th>Joined</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {memberships.map((membership) => (
                <tr key={membership.id}>
                  <td className="staff-name">{membership.user.fullName}</td>
                  <td>{membership.user.email}</td>
                  <td>{membership.user.phone || '—'}</td>
                  <td>{formatRole(membership.role)}</td>
                  <td>
                    <span
                      className={membership.isActive ? 'membership-active' : 'membership-inactive'}
                    >
                      {membership.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>{membership.user.isActive ? 'Active' : 'Inactive'}</td>
                  <td>{new Date(membership.createdAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      type="button"
                      className={membership.isActive ? 'deactivate-staff' : 'activate-staff'}
                      disabled={updatingMembership === membership.id}
                      onClick={() => void updateMembership(membership)}
                    >
                      {updatingMembership === membership.id
                        ? 'Updating...'
                        : membership.isActive
                          ? 'Deactivate'
                          : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <style jsx>{`
        .platform-staff-manager {
          display: flex;
          flex-direction: column;
          gap: 18px;
          padding: 20px;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          background: white;
          color: #172033;
        }

        .staff-heading,
        .staff-list-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 12px;
        }

        h2,
        h3,
        p {
          margin-top: 0;
        }

        .staff-heading h2,
        .staff-list-heading h3 {
          margin-bottom: 5px;
        }

        .staff-heading p {
          margin-bottom: 0;
          color: #64748b;
          font-size: 13px;
        }

        .staff-heading button,
        .selected-user-panel button {
          padding: 9px 13px;
          border: 0;
          border-radius: 7px;
          background: #1d4ed8;
          color: white;
          cursor: pointer;
        }

        button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .staff-assignment {
          display: flex;
          flex-direction: column;
          gap: 9px;
          padding: 16px;
          border: 1px solid #e2e8f0;
          border-radius: 9px;
          background: #f8fafc;
        }

        .staff-assignment h3 {
          margin-bottom: 4px;
          font-size: 15px;
        }

        label {
          color: #475569;
          font-size: 12px;
          font-weight: 650;
        }

        input,
        select {
          width: 100%;
          max-width: 480px;
          padding: 10px 12px;
          border: 1px solid #cbd5e1;
          border-radius: 7px;
          background: white;
          color: #172033;
        }

        .staff-search-results {
          display: flex;
          flex-direction: column;
          gap: 6px;
          max-width: 480px;
        }

        .staff-search-results button {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 4px;
          padding: 11px;
          border: 1px solid #e2e8f0;
          border-radius: 7px;
          background: white;
          color: #334155;
          text-align: left;
          cursor: pointer;
        }

        .staff-search-results button.selected-user {
          border-color: #2563eb;
          background: #eff6ff;
        }

        .staff-search-results span,
        .staff-hint {
          color: #64748b;
          font-size: 12px;
        }

        .selected-user-panel {
          display: flex;
          flex-direction: column;
          align-items: flex-start;
          gap: 9px;
          margin-top: 8px;
        }

        .selected-user-panel p {
          margin-bottom: 0;
          font-size: 13px;
        }

        .staff-list-heading {
          padding-top: 8px;
          border-top: 1px solid #e2e8f0;
        }

        .staff-list-heading span {
          color: #475569;
          font-size: 12px;
          font-weight: 650;
        }

        .staff-table-scroll {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          font-size: 12px;
          text-align: left;
        }

        th,
        td {
          padding: 12px 10px;
          border-bottom: 1px solid #e2e8f0;
          white-space: nowrap;
        }

        th {
          background: #f8fafc;
          color: #64748b;
          font-weight: 700;
        }

        .staff-name {
          color: #172033;
          font-weight: 650;
        }

        .membership-active,
        .membership-inactive {
          font-weight: 650;
        }

        .membership-active {
          color: #15803d;
        }

        .membership-inactive {
          color: #b91c1c;
        }

        .deactivate-staff,
        .activate-staff {
          padding: 7px 10px;
          border: 1px solid #cbd5e1;
          border-radius: 6px;
          background: white;
          cursor: pointer;
        }

        .deactivate-staff {
          color: #b91c1c;
        }

        .activate-staff {
          color: #15803d;
        }

        .staff-feedback {
          margin: 0;
          padding: 10px 12px;
          border-radius: 7px;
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

        .staff-empty {
          margin: 0;
          padding: 16px;
          color: #64748b;
          font-size: 13px;
        }
      `}</style>
    </section>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';

type PlatformRole = {
  id: string;
  code: string;
  name: string;
  createdAt: string;
  assignedUsers: number;
};

type RolesResponse = {
  summary: {
    totalRoles: number;
    totalAssignments: number;
  };
  roles: PlatformRole[];
};

export default function PlatformStaffPage() {
  const [data, setData] = useState<RolesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/platform/roles', {
        cache: 'no-store',
      });

      if (!response.ok) {
        throw new Error('Unable to load platform role information.');
      }

      const result: RolesResponse = await response.json();
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const administratorCount =
    data?.roles.find((role) => role.code === 'PLATFORM_ADMIN')?.assignedUsers ?? 0;

  return (
    <main className="space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Staff</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review platform administrator role assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRoles()}
          disabled={loading}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          {loading ? 'Refreshing...' : 'Refresh'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Platform administrator assignments</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? '—' : administratorCount}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total platform roles</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? '—' : (data?.summary.totalRoles ?? 0)}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 p-5">
          <h2 className="font-semibold text-gray-900">Platform access roles</h2>
          <p className="mt-1 text-sm text-gray-500">
            These assignments are sourced from the database.
          </p>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-gray-500">Loading staff access information...</p>
        ) : data?.roles.length ? (
          <div className="divide-y divide-gray-100">
            {data.roles
              .filter((role) => role.code !== 'CUSTOMER')
              .map((role) => (
                <div
                  key={role.id}
                  className="flex flex-wrap items-center justify-between gap-4 p-5"
                >
                  <div>
                    <p className="font-medium text-gray-900">{role.name}</p>
                    <p className="mt-1 font-mono text-xs text-gray-500">{role.code}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-semibold text-gray-900">{role.assignedUsers}</p>
                    <p className="text-xs text-gray-500">Assigned users</p>
                  </div>
                </div>
              ))}
          </div>
        ) : (
          <p className="p-6 text-sm text-gray-500">No platform roles are currently available.</p>
        )}
      </section>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
        <h2 className="font-semibold text-amber-900">Staff management not yet enabled</h2>
        <p className="mt-2 text-sm text-amber-800">
          The current database supports platform role assignments but does not yet provide a
          dedicated platform staff directory, invitation workflow, or staff-management API. Hotel
          employees are managed separately through hotel memberships.
        </p>
      </div>
    </main>
  );
}

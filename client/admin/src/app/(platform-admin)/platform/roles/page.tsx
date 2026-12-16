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

export default function PlatformRolesPage() {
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
        throw new Error(
          response.status === 401
            ? 'Your session has expired. Please sign in again.'
            : 'Unable to load platform roles.',
        );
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

  return (
    <main className="space-y-8 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Platform Roles</h1>
          <p className="mt-1 text-sm text-gray-500">
            View platform-level roles and their assigned users.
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
        <div className="rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void loadRoles()}
            className="mt-2 text-sm font-semibold text-red-700 underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total platform roles</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? '—' : (data?.summary.totalRoles ?? 0)}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Total role assignments</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {loading ? '—' : (data?.summary.totalAssignments ?? 0)}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Available roles</h2>
          <p className="mt-1 text-sm text-gray-500">
            Platform roles are separate from hotel staff memberships.
          </p>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">Loading platform roles...</div>
        ) : data?.roles.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Role</th>
                  <th className="px-5 py-3 font-semibold">Role code</th>
                  <th className="px-5 py-3 font-semibold">Assigned users</th>
                  <th className="px-5 py-3 font-semibold">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.roles.map((role) => (
                  <tr key={role.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-medium text-gray-900">{role.name}</td>
                    <td className="px-5 py-4">
                      <span className="rounded-md bg-gray-100 px-2 py-1 font-mono text-xs text-gray-700">
                        {role.code}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-gray-700">{role.assignedUsers}</td>
                    <td className="px-5 py-4 text-gray-500">
                      {new Date(role.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-sm text-gray-500">No platform roles were found.</div>
        )}
      </section>

      <p className="text-xs text-gray-500">
        Role management and permission editing are not enabled because the current database does not
        define a platform permission system.
      </p>
    </main>
  );
}

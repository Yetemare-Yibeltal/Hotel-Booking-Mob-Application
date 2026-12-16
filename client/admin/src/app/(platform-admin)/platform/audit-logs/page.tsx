export default function PlatformAuditLogsPage() {
  return (
    <main className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Audit Logs</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review and monitor administrative activity across the platform.
        </p>
      </div>

      <section className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-lg bg-amber-100 p-2 text-amber-700">
            <svg
              aria-hidden="true"
              className="h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3m0 4h.01M10.3 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.7 3.86a2 2 0 0 0-3.4 0Z"
              />
            </svg>
          </div>

          <div>
            <h2 className="font-semibold text-amber-900">Audit logging is not configured yet</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-amber-800">
              The platform does not currently persist audit events. This page will display
              administrative actions, actor information, timestamps, and affected records once audit
              logging has been implemented.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

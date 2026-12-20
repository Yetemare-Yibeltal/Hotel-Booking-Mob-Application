'use client';

import { useEffect, useState } from 'react';

type MaintenanceTaskEvent = {
  id: string;
  eventType: string;
  description: string | null;
  createdAt: string;
  actor: {
    id: string;
    fullName: string | null;
    email: string;
  };
};

type Props = {
  hotelId: string;
  taskId: string;
};

const EVENT_LABELS: Record<string, string> = {
  CREATED: 'Task created',
  ASSIGNED: 'Staff assigned',
  UNASSIGNED: 'Staff unassigned',
  STARTED: 'Work started',
  COMPLETED: 'Task completed',
  CANCELLED: 'Task cancelled',
  STATUS_CHANGED: 'Status changed',
};

export default function MaintenanceTaskActivity({
  hotelId,
  taskId,
}: Props) {
  const [events, setEvents] = useState<MaintenanceTaskEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    async function loadActivity() {
      setLoading(true);
      setError('');

      try {
        const response = await fetch(
          `/api/hotels/${encodeURIComponent(hotelId)}/maintenance/tasks/${encodeURIComponent(taskId)}/events`,
          { cache: 'no-store' },
        );

        const data: unknown = await response.json();

        if (!response.ok) {
          throw new Error('Unable to load maintenance activity.');
        }

        if (!Array.isArray(data)) {
          throw new Error('Invalid maintenance activity response.');
        }

        if (!cancelled) {
          setEvents(data as MaintenanceTaskEvent[]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load maintenance activity.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadActivity();

    return () => {
      cancelled = true;
    };
  }, [hotelId, taskId]);

  return (
    <section className="mt-5 rounded-xl border border-gray-200 bg-white p-4">
      <h3 className="text-sm font-semibold text-gray-900">
        Activity history
      </h3>

      {loading && (
        <p className="mt-3 text-sm text-gray-500">Loading activity...</p>
      )}

      {!loading && error && (
        <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>
      )}

      {!loading && !error && events.length === 0 && (
        <p className="mt-3 text-sm text-gray-500">
          No activity recorded yet.
        </p>
      )}

      {!loading && !error && events.length > 0 && (
        <ol className="mt-4 space-y-4">
          {events.map((event, index) => (
            <li key={event.id} className="flex gap-3">
              <div className="flex shrink-0 flex-col items-center">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-blue-600" />
                {index !== events.length - 1 && (
                  <span className="mt-1 min-h-8 w-px flex-1 bg-gray-200" />
                )}
              </div>

              <div className="min-w-0 flex-1 pb-2">
                <p className="text-sm font-medium text-gray-900">
                  {EVENT_LABELS[event.eventType] ?? event.eventType}
                </p>

                {event.description && (
                  <p className="mt-1 break-words text-sm text-gray-600">
                    {event.description}
                  </p>
                )}

                <p className="mt-1 text-xs text-gray-500">
                  {event.actor?.fullName || event.actor?.email || 'Unknown staff'}
                  {' · '}
                  {new Date(event.createdAt).toLocaleString()}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

'use client';

import { useState } from 'react';

export default function PlatformSupportPage() {
  const [category, setCategory] = useState('booking');
  const [message, setMessage] = useState('');

  return (
    <main className="space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Support</h1>
        <p className="mt-1 text-sm text-gray-500">
          Support operations and issue management for the hotel platform.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Open tickets</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">—</p>
          <p className="mt-1 text-xs text-gray-400">No ticket API connected</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Resolved tickets</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">—</p>
          <p className="mt-1 text-xs text-gray-400">No ticket API connected</p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-gray-500">Average response time</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">—</p>
          <p className="mt-1 text-xs text-gray-400">No support metrics available</p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Support system status</h2>

        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="font-medium text-amber-900">Ticket management is not connected</p>
          <p className="mt-2 text-sm text-amber-800">
            The current Prisma schema does not contain a support-ticket model, and the backend does
            not expose ticket-management endpoints. Ticket counts and response metrics will become
            available after that functionality is implemented.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Support issue categories</h2>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            {
              title: 'Booking issues',
              description: 'Reservations, cancellations, and availability.',
            },
            {
              title: 'Payment issues',
              description: 'Payment verification, transactions, and refunds.',
            },
            {
              title: 'Hotel management',
              description: 'Hotel onboarding, room configuration, and access.',
            },
            {
              title: 'Account access',
              description: 'Authentication, passwords, and user accounts.',
            },
          ].map((item) => (
            <div key={item.title} className="rounded-lg border border-gray-200 p-4">
              <h3 className="font-medium text-gray-900">{item.title}</h3>
              <p className="mt-1 text-sm text-gray-500">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Internal issue note</h2>
        <p className="mt-1 text-sm text-gray-500">
          Prepare an issue description for your development workflow. This note is temporary and is
          not submitted or saved.
        </p>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="support-category"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Issue category
            </label>
            <select
              id="support-category"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="booking">Booking</option>
              <option value="payment">Payment</option>
              <option value="hotel">Hotel management</option>
              <option value="account">Account access</option>
              <option value="technical">Technical issue</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="support-message"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Issue description
            </label>
            <textarea
              id="support-message"
              rows={4}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Describe the issue..."
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-xs font-semibold uppercase text-gray-500">Temporary note preview</p>
            <p className="mt-2 text-sm text-gray-700">Category: {category}</p>
            <p className="mt-1 whitespace-pre-wrap text-sm text-gray-700">
              {message || 'No description entered.'}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}

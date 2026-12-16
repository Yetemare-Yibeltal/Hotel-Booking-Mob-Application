'use client';

import { useState } from 'react';

export default function PlatformSettingsPage() {
  const [language, setLanguage] = useState('en');
  const [currency, setCurrency] = useState('ETB');
  const [timezone, setTimezone] = useState('Africa/Addis_Ababa');

  return (
    <main className="space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Platform Settings</h1>
        <p className="mt-1 text-sm text-gray-500">
          Review the platform's operational configuration.
        </p>
      </div>

      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-medium text-amber-800">Configuration preview</p>
        <p className="mt-1 text-sm text-amber-700">
          These preferences are temporary page previews. They are not saved to the database because
          persistent platform settings are not yet implemented.
        </p>
      </div>

      <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="font-semibold text-gray-900">General preferences</h2>
          <p className="mt-1 text-sm text-gray-500">
            Preview the default platform display preferences.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label
              htmlFor="platform-language"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Display language
            </label>
            <select
              id="platform-language"
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="am">Amharic</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="platform-currency"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Default display currency
            </label>
            <select
              id="platform-currency"
              value={currency}
              onChange={(event) => setCurrency(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="ETB">Ethiopian Birr (ETB)</option>
              <option value="USD">US Dollar (USD)</option>
              <option value="EUR">Euro (EUR)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="platform-timezone"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Platform timezone
            </label>
            <select
              id="platform-timezone"
              value={timezone}
              onChange={(event) => setTimezone(event.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
            >
              <option value="Africa/Addis_Ababa">Africa/Addis_Ababa</option>
              <option value="UTC">UTC</option>
              <option value="Africa/Nairobi">Africa/Nairobi</option>
            </select>
          </div>
        </div>

        <div className="rounded-lg bg-gray-50 p-4">
          <h3 className="text-sm font-semibold text-gray-800">Current preview</h3>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-gray-500">Language</dt>
              <dd className="mt-1 font-medium text-gray-900">
                {language === 'am' ? 'Amharic' : 'English'}
              </dd>
            </div>
            <div>
              <dt className="text-gray-500">Currency</dt>
              <dd className="mt-1 font-medium text-gray-900">{currency}</dd>
            </div>
            <div>
              <dt className="text-gray-500">Timezone</dt>
              <dd className="mt-1 font-medium text-gray-900">{timezone}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-gray-900">Platform architecture</h2>
        <div className="mt-4 divide-y divide-gray-100">
          <div className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span className="text-gray-600">Platform model</span>
            <span className="font-medium text-gray-900">Multi-hotel booking platform</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span className="text-gray-600">Backend</span>
            <span className="font-medium text-gray-900">NestJS API</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span className="text-gray-600">Database</span>
            <span className="font-medium text-gray-900">PostgreSQL with Prisma</span>
          </div>
          <div className="flex flex-wrap justify-between gap-2 py-3 text-sm">
            <span className="text-gray-600">Default currency</span>
            <span className="font-medium text-gray-900">ETB</span>
          </div>
        </div>
      </section>
    </main>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';

type AccountType = 'BANK_TRANSFER' | 'TELEBIRR';

type PaymentAccount = {
  id: string;
  type: AccountType;
  providerName: string;
  accountNumber: string | null;
  phoneNumber: string | null;
  accountHolderName: string;
  instructions: string | null;
  isActive: boolean;
  displayOrder: number;
};

type AccountForm = {
  type: AccountType;
  providerName: string;
  accountNumber: string;
  phoneNumber: string;
  accountHolderName: string;
  instructions: string;
  displayOrder: number;
};

const EMPTY_FORM: AccountForm = {
  type: 'BANK_TRANSFER',
  providerName: '',
  accountNumber: '',
  phoneNumber: '',
  accountHolderName: '',
  instructions: '',
  displayOrder: 0,
};

type Props = {
  hotelId: string;
  canManage: boolean;
};

async function readResponse(response: Response) {
  const text = await response.text();

  let data: any = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    throw new Error(data.message || 'The payment account request failed.');
  }

  return data;
}

export default function HotelPaymentAccountsManager({ hotelId, canManage }: Props) {
  const [accounts, setAccounts] = useState<PaymentAccount[]>([]);
  const [form, setForm] = useState<AccountForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const endpoint = `/api/hotels/${encodeURIComponent(hotelId)}/payment-accounts`;

  const loadAccounts = useCallback(async () => {
    if (!hotelId) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(endpoint, {
        cache: 'no-store',
      });

      const data = await readResponse(response);

      setAccounts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load payment accounts.');
    } finally {
      setLoading(false);
    }
  }, [endpoint, hotelId]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  function updateForm<K extends keyof AccountForm>(field: K, value: AccountForm[K]) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function resetForm() {
    setForm(EMPTY_FORM);
    setEditingId(null);
  }

  function startEditing(account: PaymentAccount) {
    setEditingId(account.id);
    setForm({
      type: account.type,
      providerName: account.providerName,
      accountNumber: account.accountNumber || '',
      phoneNumber: account.phoneNumber || '',
      accountHolderName: account.accountHolderName,
      instructions: account.instructions || '',
      displayOrder: account.displayOrder ?? 0,
    });

    setError('');
    setSuccess('');
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canManage) return;

    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const payload = {
        type: form.type,
        providerName: form.providerName.trim(),
        accountNumber: form.type === 'BANK_TRANSFER' ? form.accountNumber.trim() : null,
        phoneNumber: form.type === 'TELEBIRR' ? form.phoneNumber.trim() : null,
        accountHolderName: form.accountHolderName.trim(),
        instructions: form.instructions.trim() || null,
        displayOrder: Number(form.displayOrder) || 0,
      };

      const response = await fetch(
        editingId ? `${endpoint}?accountId=${encodeURIComponent(editingId)}` : endpoint,
        {
          method: editingId ? 'PATCH' : 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        },
      );

      await readResponse(response);

      setSuccess(
        editingId ? 'Payment account updated successfully.' : 'Payment account added successfully.',
      );

      resetForm();
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save the payment account.');
    } finally {
      setSaving(false);
    }
  }

  async function toggleAccount(account: PaymentAccount) {
    if (!canManage) return;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${endpoint}?accountId=${encodeURIComponent(account.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          isActive: !account.isActive,
        }),
      });

      await readResponse(response);

      setSuccess(account.isActive ? 'Payment account deactivated.' : 'Payment account activated.');

      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update account status.');
    }
  }

  async function deleteAccount(account: PaymentAccount) {
    if (!canManage) return;

    const confirmed = window.confirm(
      `Delete the ${account.providerName} payment account? This cannot be undone.`,
    );

    if (!confirmed) return;

    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${endpoint}?accountId=${encodeURIComponent(account.id)}`, {
        method: 'DELETE',
      });

      await readResponse(response);

      if (editingId === account.id) {
        resetForm();
      }

      setSuccess('Payment account deleted.');
      await loadAccounts();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete payment account.');
    }
  }

  return (
    <section className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold text-gray-900">Payment accounts</h2>
        <p className="mt-1 text-sm text-gray-600">
          Manage the bank accounts and Telebirr destinations customers can use to pay this hotel.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
        >
          {success}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-500">Loading payment accounts...</p>
      ) : accounts.length === 0 ? (
        <div className="rounded-lg border border-dashed border-gray-300 p-5 text-center">
          <p className="font-medium text-gray-800">No payment accounts added yet</p>
          <p className="mt-1 text-sm text-gray-500">
            Add verified payment details so customers can see where to send their payments.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => (
            <div
              key={account.id}
              className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-gray-900">{account.providerName}</h3>

                  <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
                    {account.type === 'TELEBIRR' ? 'Telebirr' : 'Bank transfer'}
                  </span>

                  <span
                    className={`rounded-full px-2 py-1 text-xs ${
                      account.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {account.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>

                <p className="mt-1 text-sm text-gray-600">
                  Account holder: {account.accountHolderName}
                </p>

                <p className="text-sm text-gray-600">
                  {account.type === 'TELEBIRR'
                    ? `Phone: ${account.phoneNumber || 'Not provided'}`
                    : `Account number: ${account.accountNumber || 'Not provided'}`}
                </p>

                {account.instructions && (
                  <p className="mt-1 text-sm text-gray-500">{account.instructions}</p>
                )}
              </div>

              {canManage && (
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => startEditing(account)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleAccount(account)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                  >
                    {account.isActive ? 'Deactivate' : 'Activate'}
                  </button>

                  <button
                    type="button"
                    onClick={() => void deleteAccount(account)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {canManage && (
        <div className="border-t border-gray-200 pt-6">
          <h3 className="text-lg font-semibold text-gray-900">
            {editingId ? 'Edit payment account' : 'Add payment account'}
          </h3>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="payment-account-type"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Payment type
              </label>

              <select
                id="payment-account-type"
                value={form.type}
                onChange={(event) => {
                  const type = event.target.value as AccountType;

                  setForm((current) => ({
                    ...current,
                    type,
                    accountNumber: '',
                    phoneNumber: '',
                    providerName: type === 'TELEBIRR' ? 'Telebirr' : '',
                  }));
                }}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="BANK_TRANSFER">Bank transfer</option>
                <option value="TELEBIRR">Telebirr</option>
              </select>
            </div>

            {form.type === 'BANK_TRANSFER' && (
              <div>
                <label
                  htmlFor="payment-provider"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Bank name
                </label>

                <input
                  id="payment-provider"
                  required
                  maxLength={100}
                  value={form.providerName}
                  onChange={(event) => updateForm('providerName', event.target.value)}
                  placeholder="e.g. Commercial Bank of Ethiopia"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
                <p className="mt-1 text-xs text-gray-500">
                  Enter the actual bank name. Other Ethiopian banks are supported.
                </p>
              </div>
            )}

            {form.type === 'TELEBIRR' && (
              <div>
                <label
                  htmlFor="telebirr-provider"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Provider
                </label>

                <input
                  id="telebirr-provider"
                  required
                  maxLength={100}
                  value={form.providerName}
                  onChange={(event) => updateForm('providerName', event.target.value)}
                  placeholder="Telebirr"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            {form.type === 'BANK_TRANSFER' ? (
              <div>
                <label
                  htmlFor="payment-account-number"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Bank account number
                </label>

                <input
                  id="payment-account-number"
                  required
                  maxLength={100}
                  value={form.accountNumber}
                  onChange={(event) => updateForm('accountNumber', event.target.value)}
                  placeholder="Enter the hotel's bank account number"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            ) : (
              <div>
                <label
                  htmlFor="payment-phone-number"
                  className="mb-1 block text-sm font-medium text-gray-700"
                >
                  Telebirr phone number
                </label>

                <input
                  id="payment-phone-number"
                  required
                  maxLength={30}
                  value={form.phoneNumber}
                  onChange={(event) => updateForm('phoneNumber', event.target.value)}
                  placeholder="Enter the registered Telebirr number"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="payment-account-holder"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Account holder name
              </label>

              <input
                id="payment-account-holder"
                required
                maxLength={150}
                value={form.accountHolderName}
                onChange={(event) => updateForm('accountHolderName', event.target.value)}
                placeholder="Official account holder name"
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="payment-instructions"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Customer instructions (optional)
              </label>

              <textarea
                id="payment-instructions"
                rows={3}
                maxLength={500}
                value={form.instructions}
                onChange={(event) => updateForm('instructions', event.target.value)}
                placeholder="Explain any payment reference or confirmation instructions."
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="payment-display-order"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Display order
              </label>

              <input
                id="payment-display-order"
                type="number"
                min={0}
                max={10000}
                value={form.displayOrder}
                onChange={(event) =>
                  updateForm('displayOrder', Math.max(0, Number(event.target.value) || 0))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Save changes' : 'Add payment account'}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {!canManage && (
        <p className="border-t border-gray-200 pt-4 text-sm text-gray-500">
          You can view payment destinations, but only hotel owners and managers can change them.
        </p>
      )}
    </section>
  );
}

'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownToLine,
  Banknote,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  Hotel,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react';

interface HotelInfo {
  id: string;
  slug?: string;
  name: string;
  nameAm?: string | null;
}

interface HotelMembership {
  role: string;
  hotel: HotelInfo;
}

interface UserProfile {
  id?: string;
  fullName?: string;
  email?: string;
  roles?: string[];
  hotels?: HotelMembership[];
}

interface PaymentBooking {
  bookingReference: string;
  checkInDate: string;
  checkOutDate: string;
  totalAmountMinor: number;
  currency: string;
  user?: {
    fullName?: string;
    email?: string;
    phone?: string;
  };
  roomType?: {
    name?: string;
  };
}

interface Payment {
  id?: string;
  paymentReference: string;
  method: string;
  status: string;
  amountMinor: number;
  currency: string;
  instructions?: string | null;
  createdAt: string;
  paidAt?: string | null;
  booking: PaymentBooking;
}

type FilterStatus = 'ALL' | 'PENDING';

const currencyFormatter = new Intl.NumberFormat('en-ET', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(amountMinor: number, currency = 'ETB') {
  const amount = Number(amountMinor);

  if (!Number.isFinite(amount)) {
    return `${currency} 0.00`;
  }

  return `${currency} ${currencyFormatter.format(amount / 100)}`;
}

function formatDate(value?: string | null) {
  if (!value) return 'Not available';

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 'Not available';
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

function formatMethod(method: string) {
  const labels: Record<string, string> = {
    PAY_AT_HOTEL: 'Pay at hotel',
    BANK_TRANSFER: 'Bank transfer',
  };

  return labels[method] || method.replaceAll('_', ' ');
}

function getPaymentMethodIcon(method: string) {
  if (method === 'BANK_TRANSFER') return Banknote;
  if (method === 'PAY_AT_HOTEL') return Wallet;
  return CreditCard;
}

function getGuestName(payment: Payment) {
  return payment.booking?.user?.fullName || 'Guest';
}

function getGuestContact(payment: Payment) {
  return payment.booking?.user?.email || payment.booking?.user?.phone || 'No contact information';
}

function extractPayments(payload: unknown): Payment[] {
  if (Array.isArray(payload)) {
    return payload as Payment[];
  }

  if (
    payload &&
    typeof payload === 'object' &&
    'data' in payload &&
    Array.isArray((payload as { data: unknown }).data)
  ) {
    return (payload as { data: Payment[] }).data;
  }

  return [];
}

export default function PaymentsPage() {
  const [hotels, setHotels] = useState<HotelMembership[]>([]);
  const [selectedHotelId, setSelectedHotelId] = useState('');
  const [payments, setPayments] = useState<Payment[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterStatus>('PENDING');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingPayments, setLoadingPayments] = useState(false);
  const [verifyingReference, setVerifyingReference] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const selectedHotel = useMemo(
    () => hotels.find((membership) => membership.hotel.id === selectedHotelId),
    [hotels, selectedHotelId],
  );

  const loadHotelProfile = useCallback(async () => {
    setLoadingProfile(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        method: 'GET',
        cache: 'no-store',
      });

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (!response.ok) {
        throw new Error('Unable to load your hotel memberships.');
      }

      const payload = await response.json();

      const profile: UserProfile =
        payload?.user && typeof payload.user === 'object' ? payload.user : payload;

      const roles = Array.isArray(profile.roles) ? profile.roles : [];

      if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
        window.location.replace('/platform/overview');
        return;
      }

      const memberships = Array.isArray(profile.hotels)
        ? profile.hotels.filter((membership) => membership?.hotel?.id && membership?.hotel?.name)
        : [];

      setHotels(memberships);

      setSelectedHotelId((current) => {
        if (current && memberships.some((membership) => membership.hotel.id === current)) {
          return current;
        }

        return memberships[0]?.hotel.id || '';
      });

      if (memberships.length === 0) {
        setError('Your account does not have an active hotel membership.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your hotel information.');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  const loadPayments = useCallback(async () => {
    if (!selectedHotelId) return;

    setLoadingPayments(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(selectedHotelId)}/payments/pending`,
        {
          method: 'GET',
          cache: 'no-store',
        },
      );

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      if (response.status === 403) {
        throw new Error('You do not have permission to access payments for this hotel.');
      }

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));

        throw new Error(body.message || 'Unable to load pending payments.');
      }

      const payload = await response.json();
      setPayments(extractPayments(payload));
    } catch (err) {
      setPayments([]);
      setError(
        err instanceof Error ? err.message : 'An unexpected error occurred while loading payments.',
      );
    } finally {
      setLoadingPayments(false);
    }
  }, [selectedHotelId]);

  useEffect(() => {
    void loadHotelProfile();
  }, [loadHotelProfile]);

  useEffect(() => {
    if (!loadingProfile && selectedHotelId) {
      void loadPayments();
    }
  }, [loadingProfile, selectedHotelId, loadPayments]);

  const filteredPayments = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return payments.filter((payment) => {
      const matchesStatus = filter === 'ALL' || payment.status === 'PENDING';

      const searchableValues = [
        payment.paymentReference,
        payment.booking?.bookingReference,
        getGuestName(payment),
        getGuestContact(payment),
        payment.method,
      ];

      const matchesSearch =
        !normalizedSearch ||
        searchableValues.some((value) =>
          String(value || '')
            .toLowerCase()
            .includes(normalizedSearch),
        );

      return matchesStatus && matchesSearch;
    });
  }, [payments, search, filter]);

  const totalPendingMinor = payments.reduce(
    (total, payment) => total + Number(payment.amountMinor || 0),
    0,
  );

  const handleVerifyPayment = async (payment: Payment) => {
    if (!selectedHotelId || verifyingReference) return;

    const guestName = getGuestName(payment);

    const confirmed = window.confirm(
      `Verify payment ${payment.paymentReference} for ${guestName}?\n\nAmount: ${formatMoney(payment.amountMinor, payment.currency)}\nBooking: ${payment.booking.bookingReference}\n\nThis action will mark the payment as PAID and confirm the booking.`,
    );

    if (!confirmed) return;

    setVerifyingReference(payment.paymentReference);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `/api/hotels/${encodeURIComponent(selectedHotelId)}/payments/${encodeURIComponent(payment.paymentReference)}/verify`,
        {
          method: 'PATCH',
          headers: {
            Accept: 'application/json',
          },
        },
      );

      if (response.status === 401) {
        window.location.href = '/login';
        return;
      }

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || 'Payment verification failed.');
      }

      setPayments((current) =>
        current.filter((item) => item.paymentReference !== payment.paymentReference),
      );

      setSuccess(
        `Payment ${payment.paymentReference} was verified successfully. The associated booking has been confirmed.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify this payment.');
    } finally {
      setVerifyingReference('');
    }
  };

  const handleRefresh = () => {
    if (selectedHotelId) {
      void loadPayments();
    }
  };

  const pendingCount = payments.filter((payment) => payment.status === 'PENDING').length;

  return (
    <main className="payments-page">
      <style jsx>{`
        .payments-page {
          width: 100%;
          max-width: 1500px;
          margin: 0 auto;
          padding: 32px;
          color: #172a28;
        }

        .page-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 20px;
          margin-bottom: 28px;
        }

        .eyebrow {
          color: #17836f;
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 1.6px;
          text-transform: uppercase;
          margin-bottom: 9px;
        }

        .page-title {
          font-size: clamp(26px, 3vw, 34px);
          font-weight: 800;
          letter-spacing: -1.1px;
          margin: 0;
        }

        .page-description {
          color: #71817e;
          font-size: 14px;
          margin: 9px 0 0;
          line-height: 1.6;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .hotel-select {
          min-width: 190px;
          max-width: 260px;
          height: 43px;
          border: 1px solid #dce7e3;
          background: white;
          border-radius: 10px;
          padding: 0 12px;
          color: #243c37;
          font-size: 13px;
          font-weight: 600;
          outline: none;
        }

        .refresh-button {
          height: 43px;
          width: 43px;
          display: grid;
          place-items: center;
          border: 1px solid #dce7e3;
          background: white;
          color: #31564e;
          border-radius: 10px;
          cursor: pointer;
        }

        .refresh-button:hover {
          background: #f0f8f5;
        }

        .stats-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }

        .stat-card {
          background: white;
          border: 1px solid #e6eeeb;
          border-radius: 15px;
          padding: 21px;
          min-width: 0;
        }

        .stat-top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-bottom: 19px;
        }

        .stat-label {
          color: #71817e;
          font-size: 13px;
          font-weight: 600;
        }

        .stat-icon {
          width: 38px;
          height: 38px;
          display: grid;
          place-items: center;
          border-radius: 11px;
          background: #e9f6f1;
          color: #16836e;
        }

        .stat-value {
          font-size: 27px;
          font-weight: 800;
          letter-spacing: -0.8px;
          color: #19352f;
          overflow-wrap: anywhere;
        }

        .stat-note {
          margin-top: 7px;
          color: #82918e;
          font-size: 12px;
        }

        .content-panel {
          background: white;
          border: 1px solid #e6eeeb;
          border-radius: 16px;
          overflow: hidden;
        }

        .panel-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 22px 23px;
          border-bottom: 1px solid #edf1ef;
        }

        .panel-title {
          font-size: 17px;
          font-weight: 800;
          margin: 0;
        }

        .panel-subtitle {
          font-size: 12px;
          color: #82918e;
          margin: 6px 0 0;
        }

        .toolbar {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 17px 23px;
          border-bottom: 1px solid #edf1ef;
        }

        .search-box {
          display: flex;
          align-items: center;
          gap: 9px;
          flex: 1;
          max-width: 380px;
          height: 41px;
          border: 1px solid #e1eae6;
          border-radius: 9px;
          padding: 0 12px;
          color: #82918e;
        }

        .search-box input {
          width: 100%;
          min-width: 0;
          border: 0;
          outline: 0;
          color: #253c37;
          background: transparent;
          font-size: 13px;
        }

        .filter-select {
          height: 41px;
          border: 1px solid #e1eae6;
          border-radius: 9px;
          padding: 0 12px;
          background: white;
          color: #38534c;
          font-size: 13px;
          outline: none;
        }

        .table-scroll {
          width: 100%;
          overflow-x: auto;
        }

        .payments-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 940px;
          text-align: left;
        }

        .payments-table th {
          padding: 14px 18px;
          background: #f8faf9;
          color: #788985;
          font-size: 10px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          white-space: nowrap;
        }

        .payments-table td {
          padding: 17px 18px;
          border-top: 1px solid #edf1ef;
          vertical-align: middle;
          font-size: 12px;
        }

        .payments-table tbody tr:hover {
          background: #fbfdfc;
        }

        .primary-cell {
          color: #213d36;
          font-weight: 750;
          font-size: 12px;
        }

        .secondary-cell {
          display: block;
          color: #8a9995;
          font-size: 11px;
          font-weight: 450;
          margin-top: 5px;
        }

        .guest-cell {
          display: flex;
          align-items: center;
          gap: 10px;
          min-width: 175px;
        }

        .guest-avatar {
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
          border-radius: 50%;
          background: #e9f5f1;
          color: #16836e;
        }

        .method-cell {
          display: flex;
          align-items: center;
          gap: 8px;
          color: #526a63;
          white-space: nowrap;
        }

        .status-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 9px;
          border-radius: 30px;
          background: #fff5e5;
          color: #a56c13;
          font-size: 10px;
          font-weight: 800;
          white-space: nowrap;
        }

        .verify-button {
          display: inline-flex;
          justify-content: center;
          align-items: center;
          gap: 7px;
          min-height: 34px;
          padding: 0 11px;
          border: 0;
          border-radius: 8px;
          background: #16836e;
          color: white;
          font-size: 11px;
          font-weight: 750;
          cursor: pointer;
          white-space: nowrap;
        }

        .verify-button:hover:not(:disabled) {
          background: #116b5a;
        }

        .verify-button:disabled {
          opacity: 0.55;
          cursor: not-allowed;
        }

        .empty-state {
          padding: 65px 20px;
          text-align: center;
          color: #81918c;
        }

        .empty-icon {
          width: 52px;
          height: 52px;
          display: grid;
          place-items: center;
          margin: 0 auto 15px;
          border-radius: 15px;
          background: #eff7f3;
          color: #16836e;
        }

        .empty-title {
          color: #304b43;
          font-weight: 800;
          font-size: 15px;
          margin-bottom: 7px;
        }

        .empty-description {
          font-size: 12px;
          line-height: 1.6;
        }

        .notice {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          padding: 13px 15px;
          border-radius: 10px;
          margin-bottom: 18px;
          font-size: 12px;
          line-height: 1.6;
        }

        .notice-error {
          background: #fff1ef;
          border: 1px solid #f5d2cd;
          color: #a83d30;
        }

        .notice-success {
          background: #eaf8f1;
          border: 1px solid #ccebdc;
          color: #18734f;
        }

        .loading-state {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 10px;
          min-height: 190px;
          color: #758983;
          font-size: 13px;
        }

        .instructions {
          max-width: 220px;
          color: #71817e;
          line-height: 1.5;
          font-size: 11px;
        }

        @media (max-width: 900px) {
          .payments-page {
            padding: 24px 18px;
          }

          .stats-grid {
            gap: 12px;
          }

          .stat-card {
            padding: 17px;
          }

          .page-header {
            flex-direction: column;
          }

          .header-actions {
            width: 100%;
          }

          .hotel-select {
            flex: 1;
            max-width: none;
          }
        }

        @media (max-width: 600px) {
          .payments-page {
            padding: 20px 13px;
          }

          .stats-grid {
            grid-template-columns: 1fr;
          }

          .stat-card {
            padding: 16px;
          }

          .stat-top {
            margin-bottom: 10px;
          }

          .stat-value {
            font-size: 24px;
          }

          .panel-header {
            padding: 17px;
          }

          .toolbar {
            padding: 13px;
            flex-wrap: wrap;
          }

          .search-box {
            max-width: none;
            flex-basis: 100%;
          }

          .filter-select {
            flex: 1;
          }
        }
      `}</style>

      <div className="page-header">
        <div>
          <div className="eyebrow">Financial operations</div>
          <h1 className="page-title">Payments</h1>
          <p className="page-description">
            Review guest payments, verify transactions and manage hotel booking payment records.
          </p>
        </div>

        <div className="header-actions">
          <select
            className="hotel-select"
            value={selectedHotelId}
            onChange={(event) => setSelectedHotelId(event.target.value)}
            disabled={loadingProfile || hotels.length === 0}
            aria-label="Select hotel"
          >
            {hotels.map((membership) => (
              <option key={membership.hotel.id} value={membership.hotel.id}>
                {membership.hotel.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            className="refresh-button"
            onClick={handleRefresh}
            disabled={loadingPayments || !selectedHotelId}
            title="Refresh payments"
            aria-label="Refresh payments"
          >
            <RefreshCw size={17} className={loadingPayments ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {error && (
        <div className="notice notice-error" role="alert">
          <AlertCircle size={17} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="notice notice-success" role="status">
          <CheckCircle2 size={17} />
          <span>{success}</span>
        </div>
      )}

      <section className="stats-grid">
        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Pending payments</span>
            <span className="stat-icon">
              <Clock3 size={19} />
            </span>
          </div>
          <div className="stat-value">{loadingPayments ? '—' : pendingCount}</div>
          <div className="stat-note">Payments awaiting staff verification</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Pending amount</span>
            <span className="stat-icon">
              <Wallet size={19} />
            </span>
          </div>
          <div className="stat-value">
            {loadingPayments ? '—' : formatMoney(totalPendingMinor, payments[0]?.currency || 'ETB')}
          </div>
          <div className="stat-note">Total value of currently pending payments</div>
        </article>

        <article className="stat-card">
          <div className="stat-top">
            <span className="stat-label">Selected hotel</span>
            <span className="stat-icon">
              <Hotel size={19} />
            </span>
          </div>
          <div className="stat-value" style={{ fontSize: 20 }}>
            {selectedHotel?.hotel.name || 'Not selected'}
          </div>
          <div className="stat-note">Payments are scoped to this hotel</div>
        </article>
      </section>

      <section className="content-panel">
        <div className="panel-header">
          <div>
            <h2 className="panel-title">Payment records</h2>
            <p className="panel-subtitle">
              Verify payments only after confirming receipt through the hotel's approved process.
            </p>
          </div>

          <ShieldCheck size={22} color="#16836e" />
        </div>

        <div className="toolbar">
          <div className="search-box">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search payment, booking or guest..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search payment records"
            />
          </div>

          <select
            className="filter-select"
            value={filter}
            onChange={(event) => setFilter(event.target.value as FilterStatus)}
            aria-label="Filter payment status"
          >
            <option value="PENDING">Pending payments</option>
            <option value="ALL">All loaded records</option>
          </select>
        </div>

        {loadingProfile || loadingPayments ? (
          <div className="loading-state">
            <LoaderCircle size={19} className="animate-spin" />
            Loading payment records...
          </div>
        ) : !selectedHotelId ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Hotel size={24} />
            </div>
            <div className="empty-title">No hotel available</div>
            <div className="empty-description">
              Your account needs an active hotel membership to manage payments.
            </div>
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <CheckCircle2 size={24} />
            </div>
            <div className="empty-title">
              {search ? 'No matching payments' : 'No pending payments'}
            </div>
            <div className="empty-description">
              {search
                ? 'Try another payment reference, booking reference or guest name.'
                : 'There are currently no payments waiting for verification at this hotel.'}
            </div>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="payments-table">
              <thead>
                <tr>
                  <th>Payment / Booking</th>
                  <th>Guest</th>
                  <th>Room / Stay</th>
                  <th>Method</th>
                  <th>Amount</th>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredPayments.map((payment) => {
                  const MethodIcon = getPaymentMethodIcon(payment.method);

                  const isVerifying = verifyingReference === payment.paymentReference;

                  return (
                    <tr key={payment.paymentReference}>
                      <td>
                        <span className="primary-cell">{payment.paymentReference}</span>
                        <span className="secondary-cell">
                          Booking: {payment.booking.bookingReference}
                        </span>
                      </td>

                      <td>
                        <div className="guest-cell">
                          <span className="guest-avatar">
                            <UserRound size={16} />
                          </span>
                          <div>
                            <span className="primary-cell">{getGuestName(payment)}</span>
                            <span className="secondary-cell">{getGuestContact(payment)}</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="primary-cell">
                          {payment.booking.roomType?.name || 'Room information unavailable'}
                        </span>
                        <span className="secondary-cell">
                          <CalendarDays
                            size={11}
                            style={{
                              display: 'inline',
                              verticalAlign: 'middle',
                              marginRight: 4,
                            }}
                          />
                          {formatDate(payment.booking.checkInDate)}
                          {' – '}
                          {formatDate(payment.booking.checkOutDate)}
                        </span>
                      </td>

                      <td>
                        <div className="method-cell">
                          <MethodIcon size={15} />
                          {formatMethod(payment.method)}
                        </div>
                        {payment.instructions && (
                          <span className="secondary-cell">Instructions available</span>
                        )}
                      </td>

                      <td>
                        <span className="primary-cell">
                          {formatMoney(payment.amountMinor, payment.currency)}
                        </span>
                        <span className="secondary-cell">
                          Booking total:{' '}
                          {formatMoney(payment.booking.totalAmountMinor, payment.booking.currency)}
                        </span>
                      </td>

                      <td>
                        <span className="primary-cell">{formatDate(payment.createdAt)}</span>
                      </td>

                      <td>
                        <span className="status-pill">
                          <Clock3 size={12} />
                          {payment.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="verify-button"
                          onClick={() => void handleVerifyPayment(payment)}
                          disabled={Boolean(verifyingReference)}
                        >
                          {isVerifying ? (
                            <>
                              <LoaderCircle size={13} className="animate-spin" />
                              Verifying
                            </>
                          ) : (
                            <>
                              <Check size={14} />
                              Verify
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}

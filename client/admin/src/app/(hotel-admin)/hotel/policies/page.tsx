'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  RefreshCw,
  ShieldCheck,
  Clock,
  CalendarDays,
  CreditCard,
  Users,
  Ban,
  Info,
  FileText,
  CheckCircle2,
} from 'lucide-react';

type Hotel = {
  id: string;
  name: string;
  checkInTime?: string;
  checkOutTime?: string;
  currency?: string;
};

type PolicySection = {
  title: string;
  description: string;
  icon: typeof ShieldCheck;
  items: { label: string; detail: string }[];
};

const sections: PolicySection[] = [
  {
    title: 'Reservation Policy',
    description: 'Rules applied during the reservation process.',
    icon: CalendarDays,
    items: [
      {
        label: 'Date validation',
        detail: 'Check-out must be later than check-in.',
      },
      {
        label: 'Room inventory',
        detail:
          'Room availability is validated by the booking service before a reservation is created.',
      },
      {
        label: 'Booking status',
        detail: 'New reservations are created with PENDING status.',
      },
      {
        label: 'Capacity validation',
        detail: 'Guest counts must fit the selected room type capacity.',
      },
    ],
  },
  {
    title: 'Check-in & Check-out',
    description: 'Guest arrival and departure information.',
    icon: Clock,
    items: [
      {
        label: 'Check-in time',
        detail: 'The hotel-configured check-in time is shown below when available.',
      },
      {
        label: 'Check-out time',
        detail: 'The hotel-configured check-out time is shown below when available.',
      },
      {
        label: 'Room assignment',
        detail: 'Physical rooms can be assigned to eligible confirmed or checked-in bookings.',
      },
      {
        label: 'Room release',
        detail:
          'Room assignments can be released when a booking reaches an eligible terminal status.',
      },
    ],
  },
  {
    title: 'Cancellation Policy',
    description: 'Cancellation behavior supported by the current booking workflow.',
    icon: Ban,
    items: [
      {
        label: 'Customer cancellation',
        detail: 'The customer cancellation workflow is restricted by booking status.',
      },
      {
        label: 'Cancellation processing',
        detail:
          'The booking service handles cancellation and releases active room assignments in its transaction.',
      },
      {
        label: 'Refund eligibility',
        detail: 'A cancellation does not by itself confirm that a payment has been refunded.',
      },
    ],
  },
  {
    title: 'Guest Policy',
    description: 'Guest information and occupancy validation.',
    icon: Users,
    items: [
      {
        label: 'Guest information',
        detail: 'Reservations are associated with the customer account that created them.',
      },
      {
        label: 'Adult and child capacity',
        detail:
          'The selected room type capacity is checked during availability and booking validation.',
      },
      {
        label: 'Special requests',
        detail: 'Customers can submit special requests with their reservation.',
      },
    ],
  },
  {
    title: 'Payment Policy',
    description: 'Payment handling and verification boundaries.',
    icon: CreditCard,
    items: [
      {
        label: 'Payment records',
        detail: 'Payment transactions are tracked separately from the booking record.',
      },
      {
        label: 'Bank transfer',
        detail: 'Bank transfer payments require the applicable verification workflow.',
      },
      {
        label: 'Pay at hotel',
        detail: 'The customer payment option is handled separately from online payment settlement.',
      },
      {
        label: 'Refunds',
        detail: 'Refund processing must be confirmed through the payment workflow.',
      },
    ],
  },
];

export default function HotelPoliciesPage() {
  const router = useRouter();

  const [hotel, setHotel] = useState<Hotel | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHotel = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/auth/me', {
        cache: 'no-store',
      });

      if (response.status === 401) {
        router.replace('/login');
        return;
      }

      if (!response.ok) {
        throw new Error('Unable to verify your hotel membership.');
      }

      const payload = await response.json();
      const profile = payload.user ?? payload;
      const memberships = Array.isArray(profile.hotels) ? profile.hotels : [];

      const membership = memberships.find(
        (item: { isActive?: boolean; hotel?: Hotel }) => item.isActive !== false && item.hotel?.id,
      );

      if (!membership?.hotel) {
        throw new Error('No active hotel membership was found.');
      }

      setHotel(membership.hotel as Hotel);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load hotel policy information.');
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    void loadHotel();
  }, [loadHotel]);

  return (
    <main
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '28px 30px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 16,
          flexWrap: 'wrap',
          marginBottom: 24,
        }}
      >
        <div>
          <div style={{ color: 'var(--muted)', fontSize: 13 }}>Hotel Operations / Policies</div>
          <h1 style={{ fontSize: 27, fontWeight: 750, margin: '7px 0' }}>Hotel Policies</h1>
          <p style={{ color: 'var(--muted)', fontSize: 13, margin: 0 }}>
            Review the booking, guest, cancellation, and payment rules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadHotel()}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '10px 14px',
            border: '1px solid var(--border)',
            borderRadius: 9,
            background: 'var(--background)',
            color: 'inherit',
            cursor: 'pointer',
            fontWeight: 650,
          }}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: 14,
            marginBottom: 18,
            border: '1px solid #fecaca',
            borderRadius: 10,
            background: '#fef2f2',
            color: '#991b1b',
            fontSize: 13,
          }}
        >
          {error}
        </div>
      )}

      <section
        style={{
          border: '1px solid var(--border)',
          borderRadius: 13,
          padding: 20,
          marginBottom: 20,
          background: 'var(--card, var(--background))',
        }}
      >
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <div
            style={{
              width: 43,
              height: 43,
              borderRadius: 11,
              background: 'var(--accent, rgba(20,184,166,.12))',
              display: 'grid',
              placeItems: 'center',
              color: 'var(--primary, #0d9488)',
            }}
          >
            <ShieldCheck size={22} />
          </div>

          <div style={{ flex: 1 }}>
            <h2 style={{ fontSize: 16, fontWeight: 750, margin: 0 }}>
              {hotel?.name || 'Hotel policy overview'}
            </h2>
            <p style={{ color: 'var(--muted)', fontSize: 12, margin: '4px 0 0' }}>
              Current platform-supported policy behavior
            </p>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 13,
            marginTop: 20,
          }}
        >
          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'var(--background)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>Check-in time</div>
            <div style={{ fontWeight: 750, fontSize: 18, marginTop: 7 }}>
              {loading ? '—' : hotel?.checkInTime || 'Not configured'}
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'var(--background)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>Check-out time</div>
            <div style={{ fontWeight: 750, fontSize: 18, marginTop: 7 }}>
              {loading ? '—' : hotel?.checkOutTime || 'Not configured'}
            </div>
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 10,
              background: 'var(--background)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ color: 'var(--muted)', fontSize: 12 }}>Hotel currency</div>
            <div style={{ fontWeight: 750, fontSize: 18, marginTop: 7 }}>
              {loading ? '—' : hotel?.currency || 'Not configured'}
            </div>
          </div>
        </div>
      </section>

      <div style={{ display: 'grid', gap: 15 }}>
        {sections.map((section) => {
          const Icon = section.icon;

          return (
            <section
              key={section.title}
              style={{
                border: '1px solid var(--border)',
                borderRadius: 13,
                padding: 20,
                background: 'var(--card, var(--background))',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  gap: 12,
                  alignItems: 'center',
                  marginBottom: 17,
                }}
              >
                <div
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'var(--accent, rgba(20,184,166,.12))',
                    color: 'var(--primary, #0d9488)',
                    display: 'grid',
                    placeItems: 'center',
                  }}
                >
                  <Icon size={19} />
                </div>
                <div>
                  <h2 style={{ fontSize: 16, fontWeight: 750, margin: 0 }}>{section.title}</h2>
                  <p style={{ color: 'var(--muted)', fontSize: 12, margin: '4px 0 0' }}>
                    {section.description}
                  </p>
                </div>
              </div>

              <div style={{ display: 'grid', gap: 0 }}>
                {section.items.map((item, index) => (
                  <div
                    key={item.label}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: '12px 0',
                      borderTop: '1px solid var(--border)',
                    }}
                  >
                    <CheckCircle2
                      size={16}
                      color="var(--primary, #0d9488)"
                      style={{ marginTop: 2, flexShrink: 0 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 13 }}>{item.label}</div>
                      <p
                        style={{
                          color: 'var(--muted)',
                          fontSize: 12,
                          lineHeight: 1.6,
                          margin: '4px 0 0',
                        }}
                      >
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section
        style={{
          marginTop: 18,
          border: '1px solid var(--border)',
          borderRadius: 12,
          padding: 17,
          display: 'flex',
          gap: 12,
          alignItems: 'flex-start',
        }}
      >
        <Info size={19} color="var(--primary, #0d9488)" />
        <div>
          <div style={{ fontWeight: 750, fontSize: 13 }}>
            Policy configuration is not connected yet
          </div>
          <p
            style={{
              color: 'var(--muted)',
              fontSize: 12,
              lineHeight: 1.7,
              margin: '5px 0 0',
            }}
          >
            This page documents current platform behavior. Custom hotel rules, such as cancellation
            deadlines, child-age limits, extra-person charges, check-in instructions, and house
            rules, need a persistent policy model and authenticated API before they can be edited
            and applied to customer bookings.
          </p>
        </div>
      </section>
    </main>
  );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  CalendarCheck,
  LayoutDashboard,
  LogOut,
  CreditCard,
  Users,
  BedDouble,
  DoorOpen,
  CalendarDays,
  Settings,
  ShieldCheck,
  ClipboardList,
  UserRound,
  ChartNoAxesCombined,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';

type HotelMembership = {
  role: string;
  hotel: {
    id: string;
    slug: string;
    name: string;
    nameAm: string | null;
  };
};

type Profile = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  roles: string[];
  hotels: HotelMembership[];
};

const navigation = [
  {
    label: 'OVERVIEW',
    items: [
      { label: 'Dashboard', href: '/hotel/overview', icon: LayoutDashboard },
      { label: 'Reservations', href: '/hotel/reservations', icon: CalendarCheck },
    ],
  },
  {
    label: 'HOTEL OPERATIONS',
    items: [
      { label: 'Rooms', href: '/hotel/rooms', icon: BedDouble },
      { label: 'Room Types', href: '/hotel/room-types', icon: DoorOpen },
      { label: 'Availability', href: '/hotel/availability', icon: CalendarDays },
      { label: 'Guests', href: '/hotel/guests', icon: UserRound },
      { label: 'Check-in / Check-out', href: '/hotel/check-in', icon: ClipboardList },
    ],
  },
  {
    label: 'MANAGEMENT',
    items: [
      { label: 'Payments', href: '/hotel/payments', icon: CreditCard },
      { label: 'Staff', href: '/hotel/staff', icon: Users },
      { label: 'Reports', href: '/hotel/reports', icon: ChartNoAxesCombined },
      { label: 'Settings', href: '/hotel/settings', icon: Settings },
    ],
  },
];

export default function HotelAdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedHotel, setSelectedHotel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            typeof data.message === 'string' ? data.message : 'Unable to load your staff account.',
          );
        }

        if (!active) return;

        const roles = Array.isArray(data.roles) ? data.roles : [];

        if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
          router.replace('/platform/overview');
          return;
        }

        setProfile(data);

        if (Array.isArray(data.hotels) && data.hotels.length > 0) {
          setSelectedHotel(data.hotels[0].hotel.id);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load the hotel workspace.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [router]);

  async function signOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  const membership = profile?.hotels.find((item) => item.hotel.id === selectedHotel);

  if (loading) {
    return <main className="loading-screen">Loading your hotel workspace...</main>;
  }

  if (error || !profile) {
    return (
      <main className="loading-screen">
        <p>{error || 'Your account could not be loaded.'}</p>
        <button className="secondary-button" onClick={() => router.replace('/login')}>
          Return to sign in
        </button>
      </main>
    );
  }

  if (profile.hotels.length === 0) {
    return (
      <main className="loading-screen">
        <p>Your account does not have an active hotel membership.</p>
        <button className="secondary-button" onClick={signOut}>
          Sign out
        </button>
      </main>
    );
  }

  return (
    <main className="dashboard-layout">
      <aside className={`sidebar ${mobileMenuOpen ? 'mobile-open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-mark small">
            <Building2 size={21} />
          </div>
          <div>
            <strong>HOTEL BOOKING PLATFORM</strong>
            <span>Hotel Management</span>
          </div>
          <button
            className="mobile-menu-close"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-hotel">
          <span className="sidebar-section-label">ACTIVE HOTEL</span>
          <div className="sidebar-hotel-select">
            <Building2 size={15} />
            <select
              aria-label="Select hotel"
              value={selectedHotel}
              onChange={(event) => setSelectedHotel(event.target.value)}
            >
              {profile.hotels.map((item) => (
                <option key={item.hotel.id} value={item.hotel.id}>
                  {item.hotel.name}
                </option>
              ))}
            </select>
            <ChevronDown size={14} />
          </div>
        </div>

        {navigation.map((section) => (
          <div key={section.label}>
            <div className="sidebar-section-label">{section.label}</div>
            <nav className="sidebar-nav">
              {section.items.map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  (item.href !== '/hotel/overview' && pathname.startsWith(`${item.href}/`));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        ))}

        <div className="sidebar-bottom">
          <div className="security-note">
            <ShieldCheck size={17} />
            <span>Protected hotel workspace</span>
          </div>

          <button className="signout-button" onClick={signOut} disabled={signingOut}>
            <LogOut size={17} />
            {signingOut ? 'Signing out...' : 'Sign out'}
          </button>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="topbar">
          <div className="topbar-heading">
            <button
              className="mobile-menu-button"
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <div>
              <span className="topbar-label">HOTEL OPERATIONS</span>
              <strong>{membership?.hotel.name || 'Management workspace'}</strong>
            </div>
          </div>

          <div className="topbar-user">
            <div className="avatar">{profile.fullName.trim().charAt(0).toUpperCase()}</div>
            <div className="user-details">
              <strong>{profile.fullName}</strong>
              <span>{membership?.role || 'Hotel Staff'}</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">{children}</div>
      </section>
    </main>
  );
}

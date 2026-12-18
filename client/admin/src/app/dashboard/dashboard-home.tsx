'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Building2,
  CalendarCheck,
  ChevronDown,
  CreditCard,
  LayoutDashboard,
  LogOut,
  ShieldCheck,
  Users,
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

export default function DashboardHome() {
  const router = useRouter();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [selectedHotel, setSelectedHotel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await fetch('/api/auth/me', { cache: 'no-store' });

        if (response.status === 401) {
          router.replace('/login');
          return;
        }

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || 'Unable to load your account.');
        }

        if (!active) return;

        const roles = Array.isArray(data.roles) ? data.roles : [];

        if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
          router.replace('/platform/overview');
          return;
        }

        setProfile(data);
        if (data.hotels?.length) {
          setSelectedHotel(data.hotels[0].hotel.id);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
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
    await fetch('/api/auth/logout', { method: 'POST' });
    router.replace('/login');
    router.refresh();
  }

  if (loading) {
    return <main className="loading-screen">Loading your workspace...</main>;
  }

  if (error || !profile) {
    return (
      <main className="loading-screen">
        <p>{error || 'Your session could not be loaded.'}</p>
        <button className="secondary-button" onClick={() => router.replace('/login')}>
          Return to sign in
        </button>
      </main>
    );
  }

  const activeMembership = profile.hotels.find(
    (membership) => membership.hotel.id === selectedHotel,
  );

  return (
    <main className="dashboard-layout">
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div className="brand-mark small"><Building2 size={21} /></div>
          <div>
            <strong>GRACE HOTEL</strong>
            <span>Management Portal</span>
          </div>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          <a className="nav-item active" href="/dashboard">
            <LayoutDashboard size={18} />
            <span>Overview</span>
          </a>
          <a className="nav-item" href="/dashboard/bookings">
            <CalendarCheck size={18} />
            <span>Bookings</span>
          </a>
          <a className="nav-item" href="/dashboard/payments">
            <CreditCard size={18} />
            <span>Payments</span>
          </a>
          <a className="nav-item" href="/dashboard/staff">
            <Users size={18} />
            <span>Staff</span>
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="security-note">
            <ShieldCheck size={17} />
            <span>Protected staff workspace</span>
          </div>
          <button className="signout-button" onClick={signOut}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <section className="dashboard-main">
        <header className="topbar">
          <div>
            <span className="topbar-label">HOTEL OPERATIONS</span>
            <strong>Management workspace</strong>
          </div>
          <div className="topbar-user">
            <div className="avatar">
              {profile.fullName.trim().charAt(0).toUpperCase()}
            </div>
            <div className="user-details">
              <strong>{profile.fullName}</strong>
              <span>{activeMembership?.role || profile.roles[0] || 'Administrator'}</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">
          <div className="page-heading">
            <div>
              <span className="form-kicker">OVERVIEW</span>
              <h1>Welcome, {profile.fullName.split(' ')[0]}</h1>
              <p>Manage your hotel operations from one place.</p>
            </div>
          </div>

          {profile.hotels.length > 0 && (
            <div className="hotel-selector-card">
              <div className="hotel-selector-icon"><Building2 size={21} /></div>
              <div className="hotel-selector-copy">
                <span>ACTIVE HOTEL</span>
                <strong>{activeMembership?.hotel.name || 'Select a hotel'}</strong>
              </div>
              <div className="hotel-select-wrap">
                <select
                  aria-label="Select hotel"
                  value={selectedHotel}
                  onChange={(event) => setSelectedHotel(event.target.value)}
                >
                  {profile.hotels.map((membership) => (
                    <option key={membership.hotel.id} value={membership.hotel.id}>
                      {membership.hotel.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} />
              </div>
            </div>
          )}

          <div className="section-heading">
            <div>
              <h2>Operations</h2>
              <p>Your hotel management tools</p>
            </div>
          </div>

          <div className="dashboard-grid">
            <a className="dashboard-card" href="/dashboard/bookings">
              <div className="card-icon blue"><CalendarCheck size={22} /></div>
              <h3>Bookings</h3>
              <p>View and manage guest reservations and booking status.</p>
              <span className="card-link">Open bookings →</span>
            </a>

            <a className="dashboard-card" href="/dashboard/payments">
              <div className="card-icon green"><CreditCard size={22} /></div>
              <h3>Payments</h3>
              <p>Review pending payments and verify bank transfers.</p>
              <span className="card-link">Manage payments →</span>
            </a>

            <a className="dashboard-card" href="/dashboard/staff">
              <div className="card-icon violet"><Users size={22} /></div>
              <h3>Staff</h3>
              <p>Access your hotel team workspace.</p>
              <span className="card-link">View staff →</span>
            </a>
          </div>

          <div className="workspace-note">
            <ShieldCheck size={20} />
            <div>
              <strong>Hotel-specific access</strong>
              <p>
                Your staff membership determines which hotel operations
                you can access. The backend checks permissions on every protected request.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

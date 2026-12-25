'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Building2,
  LayoutDashboard,
  LogOut,
  Users,
  CalendarCheck,
  CreditCard,
  ChartNoAxesCombined,
  Settings,
  ShieldCheck,
  FileText,
  UserCog,
  ClipboardList,
  Headset,
  RefreshCcw,
  Menu,
  X,
  Store,
  Star,
} from 'lucide-react';

type Profile = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  roles: string[];
};

const navigation = [
  {
    label: 'PLATFORM',
    items: [
      { label: 'Overview', href: '/platform/overview', icon: LayoutDashboard },
      { label: 'Analytics', href: '/platform/analytics', icon: ChartNoAxesCombined },
    ],
  },
  {
    label: 'BUSINESS MANAGEMENT',
    items: [
      { label: 'Hotels', href: '/platform/hotels', icon: Building2 },
      { label: 'Hotel Applications', href: '/platform/hotel-applications', icon: Store },
      { label: 'Customers', href: '/platform/customers', icon: Users },
      { label: 'Bookings', href: '/platform/bookings', icon: CalendarCheck },
      { label: 'Reviews', href: '/platform/reviews', icon: Star },
    ],
  },
  {
    label: 'FINANCE & OPERATIONS',
    items: [
      { label: 'Payments', href: '/platform/payments', icon: CreditCard },
      { label: 'Refunds', href: '/platform/refunds', icon: RefreshCcw },
      { label: 'Reports', href: '/platform/reports', icon: FileText },
    ],
  },
  {
    label: 'SYSTEM ADMINISTRATION',
    items: [
      { label: 'Platform Staff', href: '/platform/staff', icon: UserCog },
      { label: 'Roles & Permissions', href: '/platform/roles', icon: ShieldCheck },
      { label: 'Audit Logs', href: '/platform/audit-logs', icon: ClipboardList },
      { label: 'Support', href: '/platform/support', icon: Headset },
      { label: 'Settings', href: '/platform/settings', icon: Settings },
    ],
  },
];

export default function PlatformAdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  const [profile, setProfile] = useState<Profile | null>(null);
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
            typeof data.message === 'string'
              ? data.message
              : 'Unable to load your platform account.',
          );
        }

        if (!active) return;

        const account: Profile = data.user ?? data;

        if (!Array.isArray(account.roles)) {
          throw new Error('The account role information is unavailable.');
        }

        const hasPlatformRole = account.roles.some(
          (role) => role === 'PLATFORM_ADMIN' || role === 'SUPER_ADMIN',
        );

        if (!hasPlatformRole) {
          router.replace('/dashboard');
          return;
        }

        setProfile(account);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load the platform workspace.');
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
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
    } finally {
      router.replace('/login');
      router.refresh();
    }
  }

  if (loading) {
    return <main className="loading-screen">Loading platform administration...</main>;
  }

  if (error || !profile) {
    return (
      <main className="loading-screen">
        <p>{error || 'Your platform account could not be loaded.'}</p>
        <button className="secondary-button" onClick={() => router.replace('/login')}>
          Return to sign in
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
            <span>Platform Administration</span>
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

        {navigation.map((section) => (
          <div key={section.label}>
            <div className="sidebar-section-label">{section.label}</div>

            <nav className="sidebar-nav">
              {section.items.map((item) => {
                const Icon = item.icon;

                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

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
            <span>Platform administration workspace</span>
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
              <span className="topbar-label">PLATFORM CONTROL CENTER</span>
              <strong>Hotel Booking Platform</strong>
            </div>
          </div>

          <div className="topbar-user">
            <div className="avatar">{profile.fullName.trim().charAt(0).toUpperCase()}</div>

            <div className="user-details">
              <strong>{profile.fullName}</strong>
              <span>Platform Administrator</span>
            </div>
          </div>
        </header>

        <div className="dashboard-content">{children}</div>
      </section>
    </main>
  );
}

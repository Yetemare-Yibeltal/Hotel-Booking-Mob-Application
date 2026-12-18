'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';

type LoginResult = {
  success?: boolean;
  message?: string | string[];
  user?: {
    roles?: string[];
    hotels?: Array<{
      role: string;
      hotel: {
        id: string;
        slug: string;
        name: string;
        nameAm: string | null;
      };
    }>;
  };
};

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });

      const result = (await response.json()) as LoginResult;

      if (!response.ok) {
        const message = Array.isArray(result.message) ? result.message.join(', ') : result.message;

        setError(message || 'Unable to sign in. Please check your details.');
        return;
      }

      const roles = result.user?.roles ?? [];

      if (roles.includes('PLATFORM_ADMIN') || roles.includes('SUPER_ADMIN')) {
        router.replace('/platform/overview');
      } else if (result.user?.hotels && result.user.hotels.length > 0) {
        router.replace('/dashboard');
      } else {
        setError('Your account does not have an authorized dashboard.');
        return;
      }

      router.refresh();
    } catch {
      setError('Cannot reach the admin service. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-visual">
        <div className="visual-content">
          <div className="brand-mark">
            <Building2 size={25} strokeWidth={2.2} />
          </div>

          <p className="visual-eyebrow">GRACE HOTEL PLATFORM</p>
          <h1>Hospitality management, brought together.</h1>
          <p className="visual-description">
            One workspace to manage hotel operations, reservations, guest payments and your team.
          </p>

          <div className="visual-feature">
            <ShieldCheck size={19} />
            <span>Secure hotel operations workspace</span>
          </div>
        </div>

        <div className="visual-footer">
          <span>GRACE HOTEL</span>
          <span>Management Portal</span>
        </div>
      </section>

      <section className="login-panel">
        <div className="login-form-wrap">
          <div className="mobile-brand">
            <Building2 size={23} />
            <span>GRACE HOTEL</span>
          </div>

          <div className="form-heading">
            <span className="form-kicker">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your staff account details to continue.</p>
          </div>

          <form onSubmit={handleSubmit} className="login-form">
            <label htmlFor="identifier">Email address or phone number</label>
            <div className="input-wrap">
              <Mail size={18} />
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                placeholder="name@example.com or +251..."
                value={identifier}
                onChange={(event) => setIdentifier(event.target.value)}
                required
                minLength={3}
                maxLength={254}
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="input-wrap">
              <LockKeyhole size={18} />
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={1}
                maxLength={72}
              />
              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((current) => !current)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}

            <button className="login-submit" type="submit" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <p className="login-security">
            <LockKeyhole size={14} />
            Your session is protected with secure server-managed cookies.
          </p>

          <p className="login-copyright">© {new Date().getFullYear()} Grace Hotel Platform</p>
        </div>
      </section>
    </main>
  );
}

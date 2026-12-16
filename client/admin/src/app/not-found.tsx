import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 px-6">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-widest text-blue-600">
          Grace Hotel Platform
        </p>

        <h1 className="mt-5 text-7xl font-bold text-slate-900">404</h1>

        <h2 className="mt-4 text-xl font-semibold text-slate-800">Page not found</h2>

        <p className="mt-3 text-sm leading-6 text-slate-500">
          The page you are looking for does not exist or may have been moved.
        </p>

        <Link
          href="/login"
          className="mt-7 inline-flex items-center justify-center rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          Return to sign in
        </Link>
      </div>
    </main>
  );
}

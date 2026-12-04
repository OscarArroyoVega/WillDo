import { Link } from 'react-router-dom';

// Shared frame for the login and signup pages.
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-neutral-50 px-4 py-12">
      <Link to="/" className="mb-8 text-xl font-semibold tracking-tight text-[#0a0a0a]">
        Jobbook
      </Link>
      <div className="w-full max-w-sm rounded-xl border border-neutral-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-neutral-600">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export const authInputClass =
  'mt-1 w-full rounded-md border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

export const authButtonClass =
  'w-full rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60';

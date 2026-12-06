import { Link } from 'react-router-dom';

// Shared frame for the login and signup pages.
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <Link to="/" className="wordmark mb-8">
        WillDo
      </Link>
      <div className="card w-full max-w-sm p-8">
        <h1 className="text-[26px] leading-tight">{title}</h1>
        <p className="mt-1 text-sm">{subtitle}</p>
        {children}
      </div>
    </div>
  );
}

export const authInputClass = 'input mt-1';

export const authButtonClass = 'btn btn-primary w-full';

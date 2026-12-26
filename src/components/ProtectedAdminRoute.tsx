import { Link, Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';

export function ProtectedAdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading, isConfigured } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] text-sm text-[#75472E]">
        Verifying administrator session...
      </div>
    );
  }

  if (!isConfigured) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] px-4">
        <div className="max-w-lg w-full bg-white border border-[#2B1B14]/10 rounded-2xl p-8 space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#C99432]" />
          <h1 className="font-display text-2xl font-bold text-[#2B1B14]">
            Admin access requires Supabase
          </h1>
          <p className="text-sm text-[#2B1B14]/75 leading-relaxed">
            For security, the administration panel never unlocks using local browser
            storage or mock logins. Configure <span className="font-medium">VITE_SUPABASE_URL</span>,{' '}
            <span className="font-medium">VITE_SUPABASE_PUBLISHABLE_KEY</span>, and{' '}
            <span className="font-medium">SUPABASE_SERVICE_ROLE_KEY</span> in Netlify, run
            the SQL migrations, and assign your account <code className="text-xs bg-[#F7F2E9] px-1.5 py-0.5 rounded">role = 'admin'</code> in{' '}
            <code className="text-xs bg-[#F7F2E9] px-1.5 py-0.5 rounded">public.profiles</code>.
          </p>
          <div className="pt-2 flex gap-3">
            <Link
              to="/"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7]"
            >
              Return to Store
            </Link>
            <Link
              to="/login"
              className="px-4 py-2 text-sm font-medium rounded-lg border border-[#2B1B14]/20 text-[#2B1B14]"
            >
              Sign In Page
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FDFBF7] px-4">
        <div className="max-w-md w-full bg-white border border-[#2B1B14]/10 rounded-2xl p-8 text-center space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#991B1B] mx-auto" />
          <h1 className="font-display text-2xl font-bold text-[#2B1B14]">
            Access Denied
          </h1>
          <p className="text-sm text-[#2B1B14]/70">
            Your account does not have administrator privileges. Contact the Creamy Studio
            owner to request access.
          </p>
          <Link
            to="/account"
            className="inline-block px-5 py-2.5 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7]"
          >
            Back to Account
          </Link>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

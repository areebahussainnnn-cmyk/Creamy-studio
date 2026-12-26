import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';

export function LoginPage() {
  const { user, isAdmin, isConfigured, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/account';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  if (user) {
    return <Navigate to={from === '/admin' && !isAdmin ? '/account' : from} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const res = await signIn(email.trim(), password);
        if (res.error) {
          setError(res.error);
        } else {
          navigate(from, { replace: true });
        }
      } else {
        const res = await signUp({
          email: email.trim(),
          password,
          fullName: fullName.trim(),
          phone: phone.trim(),
        });
        if (res.error) {
          setError(res.error);
        } else if (res.needsConfirmation) {
          setMessage('Account created. Check your email inbox to confirm your address before signing in.');
          setMode('login');
        } else {
          navigate('/account', { replace: true });
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="bg-white border border-[#2B1B14]/10 rounded-2xl p-8 space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-[#75472E]">Creamy Studio Account</p>
          <h1 className="font-display text-3xl font-bold text-[#2B1B14]">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </h1>
          <p className="text-sm text-[#2B1B14]/65">
            {mode === 'login'
              ? 'Customers and administrators sign in with their Supabase account.'
              : 'Track your orders and save delivery details.'}
          </p>
        </div>

        {!isConfigured && (
          <div className="p-3.5 rounded-xl bg-[#F2D4A0]/35 border border-[#C99432]/40 text-xs text-[#2B1B14] leading-relaxed">
            Supabase environment variables are not configured yet. Connect{' '}
            <span className="font-medium">VITE_SUPABASE_URL</span> and{' '}
            <span className="font-medium">VITE_SUPABASE_PUBLISHABLE_KEY</span> in Netlify
            to enable authentication and protected admin access.
          </div>
        )}

        <div className="grid grid-cols-2 p-1 rounded-lg bg-[#F7F2E9] border border-[#2B1B14]/8">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#2B1B14] shadow-sm' : 'text-[#2B1B14]/65'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 text-xs font-medium rounded-md cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#2B1B14] shadow-sm' : 'text-[#2B1B14]/65'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
                  Phone number
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
              Email address
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2B1B14]/80 mb-1.5">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#2B1B14]/15 bg-white focus:border-[#75472E] focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs text-[#991B1B] bg-[#F3A4B9]/25 px-3.5 py-2.5 rounded-lg">
              {error}
            </p>
          )}
          {message && (
            <p className="text-xs text-[#166534] bg-[#D5D66B]/30 px-3.5 py-2.5 rounded-lg">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !isConfigured}
            className="w-full py-3 text-sm font-medium rounded-lg bg-[#75472E] text-[#FDFBF7] hover:bg-[#5E3824] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Customer Account'}
          </button>
        </form>

        <p className="text-[11px] text-[#2B1B14]/55 text-center leading-relaxed">
          Administrator privileges are assigned strictly in the Supabase database and
          verified server-side on every protected request.
        </p>
      </div>
    </div>
  );
}

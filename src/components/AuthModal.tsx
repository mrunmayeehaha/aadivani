import { useState, type FormEvent } from 'react';
import { Cloud, ShieldCheck, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string | null;
}

export function AuthModal({ isOpen, onClose, userEmail }: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setMessage(null);
    const { error } =
      mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
    setBusy(false);
    if (error) {
      setMessage(error.message);
      return;
    }
    setMessage(
      mode === 'signin'
        ? 'Signed in! Your progress will sync with Supabase.'
        : 'Account created. Check your inbox if email verification is enabled.'
    );
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setMessage('Signed out. Local offline progress remains saved.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-xs">
      <div className="paper-card relative w-full max-w-md rounded-2xl p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-[#52615C] hover:bg-[#EFECE4] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 text-[#0F4C4C]">
          <Cloud className="h-5 w-5" />
          <h2 className="text-xl font-semibold">Account &amp; Cloud Sync</h2>
        </div>

        {!isSupabaseConfigured ? (
          <div className="mt-4 space-y-3 text-sm text-[#52615C]">
            <p className="rounded-xl border border-[#DDD7CA] bg-[#F6F4EF] p-3.5 text-[#1A2421]">
              Running in <strong>Offline-First Local Guest Mode</strong>. All streaks, XP, learned words, and review queues are saved automatically in your browser.
            </p>
            <p>
              To enable Supabase authentication and cloud sync across devices, run{' '}
              <code className="font-mono text-xs bg-[#EFECE4] px-1.5 py-0.5 rounded">supabase/schema.sql</code>{' '}
              and set <code className="font-mono text-xs bg-[#EFECE4] px-1.5 py-0.5 rounded">VITE_SUPABASE_URL</code> and{' '}
              <code className="font-mono text-xs bg-[#EFECE4] px-1.5 py-0.5 rounded">VITE_SUPABASE_ANON_KEY</code> in{' '}
              <code className="font-mono text-xs bg-[#EFECE4] px-1.5 py-0.5 rounded">.env.local</code>.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#0F4C4C]">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Row-Level Security (RLS) policies are included in the schema.</span>
            </div>
          </div>
        ) : userEmail ? (
          <div className="mt-4 space-y-4 text-sm">
            <p className="rounded-xl bg-[#E8F1F1] p-3.5 text-[#0F4C4C]">
              Signed in as <strong>{userEmail}</strong>
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full rounded-xl border border-[#DDD7CA] px-4 py-2.5 font-medium hover:bg-[#EFECE4] cursor-pointer"
            >
              Sign out (keep local copy)
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            <div className="flex rounded-lg bg-[#EFECE4] p-1 text-xs font-medium">
              <button
                type="button"
                onClick={() => setMode('signin')}
                className={`flex-1 rounded-md py-1.5 cursor-pointer ${mode === 'signin' ? 'bg-white text-[#1A2421] shadow-xs' : 'text-[#52615C]'}`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => setMode('signup')}
                className={`flex-1 rounded-md py-1.5 cursor-pointer ${mode === 'signup' ? 'bg-white text-[#1A2421] shadow-xs' : 'text-[#52615C]'}`}
              >
                Create account
              </button>
            </div>
            <label className="block text-sm">
              <span className="text-[#52615C]">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD7CA] bg-white px-3.5 py-2 text-sm focus:border-[#0F4C4C] focus:outline-none"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[#52615C]">Password</span>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#DDD7CA] bg-white px-3.5 py-2 text-sm focus:border-[#0F4C4C] focus:outline-none"
              />
            </label>
            {message && (
              <p className="rounded-lg bg-[#F6F4EF] px-3 py-2 text-xs text-[#1A2421]">{message}</p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#0F4C4C] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#0B3A3A] disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

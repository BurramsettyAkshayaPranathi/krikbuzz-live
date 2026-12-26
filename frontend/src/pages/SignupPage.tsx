import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractErrorMessage } from '../services/api';

export const SignupPage: React.FC = () => {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    setLoading(true);
    try {
      await signup(email, password, name);
      navigate('/match/demo');
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create account'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col px-4 py-14">
      <div className="panel-surface p-7 sm:p-8">
        <h1 className="font-display text-3xl font-extrabold uppercase tracking-wide text-white">Join Krikbuzz Live</h1>
        <p className="mt-1 text-xs text-slate-400">Create your free fan account to predict overs and chat live.</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="signup-name" className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">Display Name</label>
            <input
              id="signup-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field"
              placeholder="Aarav Sharma"
            />
          </div>

          <div>
            <label htmlFor="signup-email" className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">Email</label>
            <input
              id="signup-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="fan@example.com"
            />
          </div>

          <div>
            <label htmlFor="signup-password" className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-slate-400">Password</label>
            <input
              id="signup-password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input-field"
              placeholder="Minimum 6 characters"
            />
          </div>

          {error && (
            <div role="alert" className="flex items-center gap-2 rounded-xl border border-signal-wicket/40 bg-signal-wicket/10 px-3 py-2.5 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            <UserPlus className="h-4 w-4" />
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-volt-400 hover:text-volt-300">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

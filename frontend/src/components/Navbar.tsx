import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Menu, X, Zap, Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
      isActive
        ? 'bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-200'
        : 'text-muted hover:bg-soft hover:text-ink'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3 focus-visible:rounded-xl">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-white shadow-brand">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
              <path d="M8.5 6.5c2 3.2 2 7.8 0 11M15.5 6.5c-2 3.2-2 7.8 0 11" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" fill="none" />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-display text-2xl font-extrabold uppercase tracking-tight text-ink">
              Krikbuzz <span className="text-brand-600">Live</span>
            </span>
            <span className="hidden font-mono text-[9px] font-semibold uppercase tracking-[0.22em] text-muted sm:block">
              Broadcast Match Centre
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navClass}>Matches</NavLink>
          <NavLink to="/match/demo" className={navClass}>
            <Zap className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
            Demo Arena
          </NavLink>
          <a
            href="/#competitions"
            className="inline-flex items-center rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-muted transition hover:bg-soft hover:text-ink"
          >
            Competitions
          </a>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink transition hover:border-brand-300 hover:bg-soft"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-brand-600" />}
          </button>
          {user ? (
            <>
              <div className="rounded-xl border border-line bg-soft px-3 py-1.5 text-right leading-tight">
                <div className="text-xs font-semibold text-ink">{user.name}</div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-brand-700">{user.role}</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="btn-secondary px-3 py-2 text-xs"
                aria-label="Log out"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary px-4 py-2 text-xs">Log in</Link>
              <Link to="/signup" className="btn-primary px-4 py-2 text-xs">Join Free</Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-brand-600" />}
          </button>
          <button
            type="button"
            className="inline-flex items-center justify-center rounded-xl border border-line bg-surface p-2 text-ink"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label="Toggle navigation menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-line bg-surface px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end className={navClass} onClick={() => setOpen(false)}>Matches</NavLink>
            <NavLink to="/match/demo" className={navClass} onClick={() => setOpen(false)}>
              <Zap className="h-3.5 w-3.5 text-brand-600" /> Demo Arena
            </NavLink>
            <a href="/#competitions" className="rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-muted hover:bg-soft hover:text-ink" onClick={() => setOpen(false)}>
              Competitions
            </a>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass} onClick={() => setOpen(false)}>Admin Console</NavLink>
            )}
            <div className="mt-2 flex gap-2 border-t border-line pt-3">
              {user ? (
                <button
                  type="button"
                  className="btn-secondary w-full text-xs"
                  onClick={() => {
                    logout();
                    setOpen(false);
                    navigate('/');
                  }}
                >
                  Log out ({user.name})
                </button>
              ) : (
                <>
                  <Link to="/login" className="btn-secondary flex-1 text-xs" onClick={() => setOpen(false)}>Log in</Link>
                  <Link to="/signup" className="btn-primary flex-1 text-xs" onClick={() => setOpen(false)}>Join Free</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

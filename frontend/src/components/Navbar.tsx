import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Menu, X, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider transition ${
      isActive
        ? 'bg-volt-400/15 text-volt-300 ring-1 ring-inset ring-volt-400/35'
        : 'text-slate-300 hover:bg-stadium-850 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-stadium-800/90 bg-stadium-950/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3 focus-visible:rounded-xl">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-volt-400 text-stadium-950 shadow-volt">
            <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
              <circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2.3" />
              <path d="M8.5 6.5c2 3.2 2 7.8 0 11M15.5 6.5c-2 3.2-2 7.8 0 11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" fill="none" />
            </svg>
          </div>
          <div className="leading-none">
            <span className="font-display text-2xl font-extrabold uppercase tracking-tight text-white">
              Krikbuzz <span className="text-volt-400">Live</span>
            </span>
            <span className="hidden font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-teal-300 sm:block">
              Broadcast Match Centre
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1.5 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navClass}>Matches</NavLink>
          <NavLink to="/match/demo" className={navClass}>
            <Zap className="h-3.5 w-3.5 text-volt-400" aria-hidden="true" />
            Demo Arena
          </NavLink>
          <a
            href="/#competitions"
            className="inline-flex items-center rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300 transition hover:bg-stadium-850 hover:text-white"
          >
            Competitions
          </a>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" aria-hidden="true" />
              Admin
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="rounded-xl border border-stadium-700 bg-stadium-900 px-3 py-1.5 text-right leading-tight">
                <div className="text-xs font-semibold text-white">{user.name}</div>
                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-teal-300">{user.role}</div>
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

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-xl border border-stadium-700 bg-stadium-900 p-2 text-slate-200 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle navigation menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-stadium-800 bg-stadium-900 px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1.5">
            <NavLink to="/" end className={navClass} onClick={() => setOpen(false)}>Matches</NavLink>
            <NavLink to="/match/demo" className={navClass} onClick={() => setOpen(false)}>
              <Zap className="h-3.5 w-3.5 text-volt-400" /> Demo Arena
            </NavLink>
            <a href="/#competitions" className="rounded-xl px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-slate-300" onClick={() => setOpen(false)}>
              Competitions
            </a>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass} onClick={() => setOpen(false)}>Admin Console</NavLink>
            )}
            <div className="mt-2 flex gap-2 border-t border-stadium-800 pt-3">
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

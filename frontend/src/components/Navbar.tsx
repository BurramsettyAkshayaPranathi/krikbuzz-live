import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, ShieldCheck, Menu, X, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-pitch-800 text-emerald-400' : 'text-slate-300 hover:bg-pitch-850 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-pitch-800 bg-pitch-950/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 focus-visible:rounded-lg">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-500/40 bg-emerald-500/15">
            <Radio className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-white">
              Krikbuzz <span className="text-emerald-400">Live</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
              Match Centre
            </span>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          <NavLink to="/" end className={navClass}>Home</NavLink>
          <NavLink to="/match/demo" className={navClass}>Live Match</NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                Admin
              </span>
            </NavLink>
          )}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <div className="text-right leading-tight">
                <div className="text-sm font-medium text-white">{user.name}</div>
                <div className="text-[11px] font-mono uppercase text-emerald-400">{user.role}</div>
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
              <Link to="/login" className="btn-secondary px-3.5 py-2 text-xs">Log in</Link>
              <Link to="/signup" className="btn-primary px-3.5 py-2 text-xs">Sign up</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-pitch-700 p-2 text-slate-300 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-pitch-800 bg-pitch-900 px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navClass} onClick={() => setOpen(false)}>Home</NavLink>
            <NavLink to="/match/demo" className={navClass} onClick={() => setOpen(false)}>Live Match</NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navClass} onClick={() => setOpen(false)}>Admin Console</NavLink>
            )}
            <div className="mt-2 flex gap-2 border-t border-pitch-800 pt-3">
              {user ? (
                <button
                  type="button"
                  className="btn-secondary w-full"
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
                  <Link to="/login" className="btn-secondary flex-1" onClick={() => setOpen(false)}>Log in</Link>
                  <Link to="/signup" className="btn-primary flex-1" onClick={() => setOpen(false)}>Sign up</Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
};

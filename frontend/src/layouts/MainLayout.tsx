import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export const MainLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col text-ice">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-volt-400 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-stadium-950"
    >
      Skip to main content
    </a>
    <Navbar />
    <main id="main-content" className="flex-1">
      <Outlet />
    </main>
    <footer className="mt-10 border-t border-stadium-800 bg-stadium-950/90 py-7 text-xs text-slate-400">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
          <span className="font-display text-base font-extrabold uppercase tracking-wider text-white">
            Krikbuzz <span className="text-volt-400">Live</span>
          </span>
          <span className="text-stadium-600">·</span>
          <span>Every Ball. Every Moment. Every Fan.</span>
        </div>
      </div>
    </footer>
  </div>
);

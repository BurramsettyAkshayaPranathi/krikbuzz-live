import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export const MainLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-canvas text-ink">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
    >
      Skip to main content
    </a>
    <Navbar />
    <main id="main-content" className="flex-1">
      <Outlet />
    </main>
    <footer className="mt-10 border-t border-line bg-surface py-7 text-xs text-muted">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
          <span className="font-display text-base font-extrabold uppercase tracking-wider text-ink">
            Krikbuzz <span className="text-brand-600">Live</span>
          </span>
          <span className="text-line">·</span>
          <span>Every Ball. Every Moment. Every Fan.</span>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
          <span className="text-muted">Real match data</span>
          <a
            href="https://sportscore.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-1 font-semibold text-brand-700 transition hover:bg-brand-100"
          >
            Powered by SportScore
          </a>
        </div>
      </div>
    </footer>
  </div>
);

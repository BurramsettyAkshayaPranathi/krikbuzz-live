import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from '../components/Navbar';

export const MainLayout: React.FC = () => (
  <div className="flex min-h-screen flex-col bg-pitch-950 text-slate-100">
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-emerald-500 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-pitch-950"
    >
      Skip to main content
    </a>
    <Navbar />
    <main id="main-content" className="flex-1">
      <Outlet />
    </main>
    <footer className="border-t border-pitch-800/80 bg-pitch-950 py-6 text-center text-xs text-slate-500">
      <div className="mx-auto max-w-7xl px-4">
        Krikbuzz Live · Every Ball. Every Moment. Every Fan. · Built with Java 17, Spring Boot 3, WebSocket, Supabase PostgreSQL &amp; Gemini AI
      </div>
    </footer>
  </div>
);

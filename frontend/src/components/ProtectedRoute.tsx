import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

export const ProtectedRoute: React.FC<{ children: React.ReactNode; requireRole?: Role }> = ({
  children,
  requireRole,
}) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-600 border-t-transparent" />
      </div>
    );
  }
  if (!user) return <Navigate to="/login" replace />;
  if (requireRole && user.role !== requireRole) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="panel-surface p-8">
          <h1 className="font-display text-2xl font-extrabold uppercase text-ink">Access Restricted</h1>
          <p className="mt-2 text-sm text-muted">
            This page requires <span className="font-mono font-semibold text-brand-700">{requireRole}</span> privileges enforced on the server.
          </p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
};

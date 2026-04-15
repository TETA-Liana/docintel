'use client';
import React from 'react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import LoadingState from './LoadingState.jsx';

// Wraps protected route groups: redirects to /login if not authenticated.
// Optionally restricts to platform admins via `platformAdminOnly`.
export default function AuthGate({ children, platformAdminOnly = false }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
    if (!loading && user && platformAdminOnly && user.platformRole !== 'PLATFORM_ADMIN') {
      router.replace('/');
    }
  }, [loading, user, platformAdminOnly, router]);

  if (loading || !user) return <LoadingState />;
  if (platformAdminOnly && user.platformRole !== 'PLATFORM_ADMIN') return <LoadingState />;

  return children;
}

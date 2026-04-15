'use client';
import React from 'react';
import AuthGate from '../../src/components/AuthGate.jsx';
import AppShell from '../../src/components/AppShell.jsx';

export default function AppGroupLayout({ children }) {
  return (
    <AuthGate>
      <AppShell>{children}</AppShell>
    </AuthGate>
  );
}

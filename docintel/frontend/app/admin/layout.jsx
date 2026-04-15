'use client';
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import AuthGate from '../../src/components/AuthGate.jsx';
import { ADMIN_NAV_ITEMS } from '../../src/utils/navConfig.js';

export default function AdminLayout({ children }) {
  const pathname = usePathname();
  return (
    <AuthGate platformAdminOnly>
      <div className="min-h-screen bg-paper-50">
        <header className="border-b border-ink-100 bg-ink-950 text-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 lg:px-8">
            <span className="font-display text-lg">DocIntel · Platform Admin</span>
            <Link href="/dashboard" className="text-sm text-ink-300 hover:text-white">Back to app</Link>
          </div>
          <nav className="mx-auto flex max-w-6xl gap-1 px-4 pb-2 lg:px-8">
            {ADMIN_NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm ${pathname === item.href ? 'bg-highlight-300 text-ink-900' : 'text-ink-300 hover:bg-ink-900'}`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 lg:px-8">{children}</main>
      </div>
    </AuthGate>
  );
}

'use client';
import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { MdMenu, MdClose, MdLogout, MdExpandMore, MdAdd, MdArticle, MdAdminPanelSettings } from 'react-icons/md';
import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { NAV_ITEMS } from '../utils/navConfig.js';
import toast from 'react-hot-toast';

export default function AppShell({ children }) {
  const { user, logout } = useAuth();
  const { workspaces, currentWorkspace, switchWorkspace } = useWorkspace();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);

  async function handleLogout() {
    await logout();
    toast.success('Logged out');
    router.push('/login');
  }

  const myRole = currentWorkspace?.myRole;

  return (
    <div className="min-h-screen bg-paper-50">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-ink-950 text-ink-100 transition-transform lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-2 px-6 py-5">
          <MdArticle className="h-6 w-6 text-highlight-300" />
          <span className="font-display text-lg text-white">DocIntel</span>
        </div>

        {/* Workspace switcher */}
        <div className="relative mx-3 mb-4">
          <button
            onClick={() => setSwitcherOpen((v) => !v)}
            className="flex w-full items-center justify-between rounded-lg bg-ink-900 px-3 py-2.5 text-left text-sm hover:bg-ink-800"
          >
            <span className="truncate text-ink-100">{currentWorkspace?.name || 'Select workspace'}</span>
            <MdExpandMore className="text-ink-400" />
          </button>
          {switcherOpen && (
            <div className="absolute left-0 right-0 z-10 mt-1 rounded-lg border border-ink-800 bg-ink-900 py-1 shadow-xl">
              {workspaces.map((w) => (
                <button
                  key={w.id}
                  onClick={() => { switchWorkspace(w.id); setSwitcherOpen(false); }}
                  className={`block w-full px-3 py-2 text-left text-sm hover:bg-ink-800 ${w.id === currentWorkspace?.id ? 'text-highlight-300' : 'text-ink-200'}`}
                >
                  {w.name}
                </button>
              ))}
              <Link
                href="/workspaces/new"
                onClick={() => setSwitcherOpen(false)}
                className="flex items-center gap-1.5 border-t border-ink-800 px-3 py-2 text-sm text-ink-300 hover:bg-ink-800"
              >
                <MdAdd size={16} /> New workspace
              </Link>
            </div>
          )}
        </div>

        <nav className="flex flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? 'bg-brand-500 text-white' : 'text-ink-300 hover:bg-ink-900 hover:text-white'
                }`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
          {user?.platformRole === 'PLATFORM_ADMIN' && (
            <Link
              href="/admin/workspaces"
              onClick={() => setSidebarOpen(false)}
              className={`mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                pathname.startsWith('/admin') ? 'bg-highlight-300 text-ink-900' : 'text-ink-300 hover:bg-ink-900 hover:text-white'
              }`}
            >
              <MdAdminPanelSettings size={18} /> Platform admin
            </Link>
          )}
        </nav>

        <div className="absolute bottom-0 w-full border-t border-ink-800 p-3">
          <div className="mb-2 px-3 text-xs text-ink-500">
            {myRole && <span className="badge bg-ink-900 text-ink-300">{myRole}</span>}
          </div>
          <button onClick={handleLogout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-ink-300 hover:bg-ink-900 hover:text-white">
            <MdLogout size={18} /> Log out
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-ink-100 bg-white/80 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setSidebarOpen(true)}><MdMenu size={24} className="text-ink-600" /></button>
          <span className="font-display text-ink-800">DocIntel</span>
          <div className="w-6" />
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

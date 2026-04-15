'use client';
import React, { useEffect, useState } from 'react';
import api from '../../../src/lib/api';
import LoadingState from '../../../src/components/LoadingState.jsx';

export default function AdminWorkspacesPage() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => {
      api.get('/admin/workspaces', { search, pageSize: 100 }).then(({ data }) => setWorkspaces(data)).finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  return (
    <div>
      <h1 className="font-display text-3xl text-ink-800">All workspaces</h1>
      <input className="input mt-4 max-w-md" placeholder="Search workspaces..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="card mt-6 overflow-x-auto">
        {loading ? <LoadingState /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-ink-100 text-left text-ink-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Members</th><th className="px-4 py-3">Documents</th><th className="px-4 py-3">Conversations</th><th className="px-4 py-3">Created</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {workspaces.map((w) => (
                <tr key={w.id}>
                  <td className="px-4 py-3 font-medium text-ink-800">{w.name}</td>
                  <td className="px-4 py-3"><span className="badge bg-brand-50 text-brand-700 ring-1 ring-brand-200">{w.plan}</span></td>
                  <td className="px-4 py-3 text-ink-500">{w._count.members}</td>
                  <td className="px-4 py-3 text-ink-500">{w._count.documents}</td>
                  <td className="px-4 py-3 text-ink-500">{w._count.conversations}</td>
                  <td className="px-4 py-3 text-ink-500">{new Date(w.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

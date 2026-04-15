'use client';
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { MdBlock, MdCheckCircle } from 'react-icons/md';
import api from '../../../src/lib/api';
import LoadingState from '../../../src/components/LoadingState.jsx';

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  function load() {
    setLoading(true);
    api.get('/admin/users', { search, pageSize: 100 }).then(({ data }) => setUsers(data)).finally(() => setLoading(false));
  }
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [search]);

  async function toggleStatus(user) {
    await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
    toast.success(user.isActive ? 'User deactivated' : 'User activated');
    load();
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-ink-800">All users</h1>
      <input className="input mt-4 max-w-md" placeholder="Search users..." value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="card mt-6 overflow-x-auto">
        {loading ? <LoadingState /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-ink-100 text-left text-ink-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Workspaces</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium text-ink-800">{u.name}</td>
                  <td className="px-4 py-3 text-ink-500">{u.email}</td>
                  <td className="px-4 py-3 text-ink-500">{u.memberships.map((m) => m.workspace.name).join(', ')}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${u.isActive ? 'bg-brand-50 text-brand-700 ring-1 ring-brand-200' : 'bg-red-50 text-red-700 ring-1 ring-red-200'}`}>
                      {u.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button onClick={() => toggleStatus(u)} className="text-ink-400 hover:text-brand-600">
                      {u.isActive ? <MdBlock size={18} /> : <MdCheckCircle size={18} />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

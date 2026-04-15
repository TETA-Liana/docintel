'use client';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { MdAdd, MdDelete } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';
import Modal from '../../../src/components/Modal.jsx';

const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'];

export default function TeamPage() {
  const { currentWorkspace } = useWorkspace();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const canManage = ['OWNER', 'ADMIN'].includes(currentWorkspace?.myRole);

  function load() {
    if (!currentWorkspace) return;
    setLoading(true);
    api.get(`/workspaces/${currentWorkspace.id}/members`).then(({ data }) => setMembers(data)).finally(() => setLoading(false));
  }
  useEffect(load, [currentWorkspace]);

  async function invite(values) {
    try {
      await api.post(`/workspaces/${currentWorkspace.id}/invitations`, values);
      toast.success('Invitation sent');
      reset();
      setModalOpen(false);
    } catch (err) {
      toast.error(err.message || 'Could not send invitation');
    }
  }

  async function changeRole(member, role) {
    try {
      await api.put(`/workspaces/${currentWorkspace.id}/members/${member.id}`, { role });
      toast.success('Role updated');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not update role');
    }
  }

  async function remove(member) {
    if (!confirm(`Remove ${member.user.name} from this workspace?`)) return;
    try {
      await api.delete(`/workspaces/${currentWorkspace.id}/members/${member.id}`);
      toast.success('Member removed');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not remove member');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-ink-800">Team</h1>
        {canManage && <button onClick={() => setModalOpen(true)} className="btn-primary"><MdAdd /> Invite member</button>}
      </div>

      <div className="card mt-6 overflow-x-auto">
        {loading ? <LoadingState /> : (
          <table className="w-full text-sm">
            <thead className="border-b border-ink-100 text-left text-ink-500">
              <tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Last login</th>{canManage && <th className="px-4 py-3 text-right">Actions</th>}</tr>
            </thead>
            <tbody className="divide-y divide-ink-50">
              {members.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-medium text-ink-800">{m.user.name}</td>
                  <td className="px-4 py-3 text-ink-500">{m.user.email}</td>
                  <td className="px-4 py-3">
                    {canManage ? (
                      <select className="input !w-auto !py-1 text-xs" value={m.role} onChange={(e) => changeRole(m, e.target.value)}>
                        {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                      </select>
                    ) : (
                      <span className="badge bg-ink-100 text-ink-600">{m.role}</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-ink-500">{m.user.lastLoginAt ? new Date(m.user.lastLoginAt).toLocaleDateString() : 'Never'}</td>
                  {canManage && (
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => remove(m)} className="text-ink-400 hover:text-red-600"><MdDelete size={18} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Invite a team member">
        <form onSubmit={handleSubmit(invite)} className="space-y-4">
          <div>
            <label className="label">Email</label>
            <input className="input" type="email" {...register('email', { required: true })} />
          </div>
          <div>
            <label className="label">Role</label>
            <select className="input" {...register('role')} defaultValue="MEMBER">
              <option value="ADMIN">Admin</option>
              <option value="MEMBER">Member</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Sending...' : 'Send invitation'}
          </button>
        </form>
      </Modal>
    </div>
  );
}

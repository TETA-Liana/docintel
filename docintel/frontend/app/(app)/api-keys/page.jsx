'use client';
import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { MdAdd, MdDelete, MdContentCopy } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';
import EmptyState from '../../../src/components/EmptyState.jsx';
import Modal from '../../../src/components/Modal.jsx';

export default function ApiKeysPage() {
  const { currentWorkspace } = useWorkspace();
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [newKey, setNewKey] = useState(null);
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const canManage = ['OWNER', 'ADMIN'].includes(currentWorkspace?.myRole);

  function load() {
    if (!currentWorkspace) return;
    setLoading(true);
    api.get(`/workspaces/${currentWorkspace.id}/api-keys`).then(({ data }) => setKeys(data)).finally(() => setLoading(false));
  }
  useEffect(load, [currentWorkspace]);

  async function createKey(values) {
    try {
      const { data } = await api.post(`/workspaces/${currentWorkspace.id}/api-keys`, values);
      setNewKey(data.rawKey);
      reset();
      load();
    } catch (err) {
      toast.error(err.message || 'Could not create API key');
    }
  }

  async function revoke(key) {
    if (!confirm(`Revoke "${key.name}"? Any integration using it will stop working immediately.`)) return;
    await api.delete(`/workspaces/${currentWorkspace.id}/api-keys/${key.id}`);
    toast.success('Key revoked');
    load();
  }

  function copyKey() {
    navigator.clipboard.writeText(newKey);
    toast.success('Copied to clipboard');
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl text-ink-800">API keys</h1>
          <p className="mt-1 text-ink-500">Use these to access documents and search programmatically via <code className="font-mono-data text-xs">/api/v1</code>, rate-limited per key.</p>
        </div>
        {canManage && <button onClick={() => { setNewKey(null); setModalOpen(true); }} className="btn-primary"><MdAdd /> New key</button>}
      </div>

      <div className="mt-6">
        {loading ? <LoadingState /> : keys.length === 0 ? <EmptyState title="No API keys yet" /> : (
          <div className="space-y-3">
            {keys.map((k) => (
              <div key={k.id} className="card flex items-center justify-between p-5">
                <div>
                  <p className="font-medium text-ink-800">{k.name}</p>
                  <p className="font-mono-data text-xs text-ink-400">{k.keyPrefix}••••••••••••••••</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {k.revokedAt ? 'Revoked' : k.lastUsedAt ? `Last used ${new Date(k.lastUsedAt).toLocaleDateString()}` : 'Never used'}
                  </p>
                </div>
                {!k.revokedAt && canManage && (
                  <button onClick={() => revoke(k)} className="text-ink-400 hover:text-red-600"><MdDelete size={18} /></button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={newKey ? 'API key created' : 'New API key'}>
        {newKey ? (
          <div>
            <p className="text-sm text-ink-600">Copy this key now — it won&rsquo;t be shown again.</p>
            <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink-900 p-3">
              <code className="flex-1 truncate font-mono-data text-sm text-highlight-300">{newKey}</code>
              <button onClick={copyKey} className="text-ink-300 hover:text-white"><MdContentCopy /></button>
            </div>
            <button onClick={() => setModalOpen(false)} className="btn-primary mt-4 w-full">Done</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit(createKey)} className="space-y-4">
            <div>
              <label className="label">Key name</label>
              <input className="input" placeholder="e.g. Zapier integration" {...register('name', { required: true })} />
            </div>
            <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
              {isSubmitting ? 'Creating...' : 'Create key'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}

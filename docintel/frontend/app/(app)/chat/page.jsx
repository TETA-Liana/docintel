'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { MdAdd, MdChat, MdDelete } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';
import EmptyState from '../../../src/components/EmptyState.jsx';
import Modal from '../../../src/components/Modal.jsx';

export default function ChatListPage() {
  const { currentWorkspace } = useWorkspace();
  const router = useRouter();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]);
  const [creating, setCreating] = useState(false);

  function load() {
    if (!currentWorkspace) return;
    setLoading(true);
    api.get(`/workspaces/${currentWorkspace.id}/conversations`).then(({ data }) => setConversations(data)).finally(() => setLoading(false));
  }
  useEffect(load, [currentWorkspace]);

  function openModal() {
    api.get(`/workspaces/${currentWorkspace.id}/documents`, { status: 'READY', pageSize: 100 }).then(({ data }) => setDocuments(data));
    setSelectedDocIds([]);
    setModalOpen(true);
  }

  function toggleDoc(id) {
    setSelectedDocIds((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));
  }

  async function createConversation() {
    setCreating(true);
    try {
      const { data } = await api.post(`/workspaces/${currentWorkspace.id}/conversations`, { documentIds: selectedDocIds });
      router.push(`/chat/${data.id}`);
    } catch (err) {
      toast.error(err.message || 'Could not start conversation');
    } finally {
      setCreating(false);
    }
  }

  async function remove(id) {
    if (!confirm('Delete this conversation?')) return;
    await api.delete(`/workspaces/${currentWorkspace.id}/conversations/${id}`);
    load();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-ink-800">Chat</h1>
        <button onClick={openModal} className="btn-primary"><MdAdd /> New conversation</button>
      </div>

      <div className="mt-6">
        {loading ? <LoadingState /> : conversations.length === 0 ? (
          <EmptyState icon={MdChat} title="No conversations yet" description="Start a conversation to ask questions about your documents." action={<button onClick={openModal} className="btn-primary"><MdAdd /> New conversation</button>} />
        ) : (
          <div className="space-y-3">
            {conversations.map((c) => (
              <div key={c.id} className="card flex items-center justify-between p-5">
                <Link href={`/chat/${c.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink-800">{c.title}</p>
                  <p className="mt-1 text-xs text-ink-400">
                    {c.documents.length > 0 ? c.documents.map((d) => d.document.originalName).join(', ') : 'Workspace-wide'} &middot; {c._count.messages} messages
                  </p>
                </Link>
                <button onClick={() => remove(c.id)} className="text-ink-400 hover:text-red-600"><MdDelete size={18} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New conversation">
        <p className="text-sm text-ink-500">
          Optionally scope this conversation to specific documents, or leave everything unchecked to search across the whole workspace.
        </p>
        <div className="mt-4 max-h-64 space-y-1 overflow-y-auto">
          {documents.length === 0 && <p className="text-sm text-ink-400">No processed documents yet.</p>}
          {documents.map((d) => (
            <label key={d.id} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-ink-50">
              <input type="checkbox" checked={selectedDocIds.includes(d.id)} onChange={() => toggleDoc(d.id)} />
              {d.originalName}
            </label>
          ))}
        </div>
        <button onClick={createConversation} disabled={creating} className="btn-primary mt-4 w-full">
          {creating ? 'Starting...' : 'Start conversation'}
        </button>
      </Modal>
    </div>
  );
}

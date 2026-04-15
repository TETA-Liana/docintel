'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { MdCloudUpload, MdDescription, MdDelete, MdRefresh, MdSearch } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';
import EmptyState from '../../../src/components/EmptyState.jsx';
import StatusBadge from '../../../src/components/StatusBadge.jsx';

export default function DocumentsPage() {
  const { currentWorkspace } = useWorkspace();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const pollRef = useRef(null);

  const load = useCallback(() => {
    if (!currentWorkspace) return;
    setLoading(true);
    api.get(`/workspaces/${currentWorkspace.id}/documents`, { search, pageSize: 100 })
      .then(({ data }) => setDocuments(data))
      .finally(() => setLoading(false));
  }, [currentWorkspace, search]);

  useEffect(load, [load]);

  // Poll while any document is still PENDING/PROCESSING so status badges
  // update live without a manual refresh.
  useEffect(() => {
    const hasActive = documents.some((d) => ['PENDING', 'PROCESSING'].includes(d.status));
    if (hasActive && !pollRef.current) {
      pollRef.current = setInterval(load, 4000);
    } else if (!hasActive && pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      pollRef.current = null;
    };
  }, [documents, load]);

  async function uploadFile(file) {
    if (!currentWorkspace) return;
    setUploading(true);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.upload(`/workspaces/${currentWorkspace.id}/documents`, formData);
      toast.success('Document uploaded — processing now');
      load();
    } catch (err) {
      toast.error(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  async function remove(doc) {
    if (!confirm(`Delete "${doc.originalName}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/workspaces/${currentWorkspace.id}/documents/${doc.id}`);
      toast.success('Document deleted');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not delete document');
    }
  }

  async function reprocess(doc) {
    try {
      await api.post(`/workspaces/${currentWorkspace.id}/documents/${doc.id}/reprocess`);
      toast.success('Reprocessing started');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not reprocess document');
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl text-ink-800">Documents</h1>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`mt-6 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
          dragOver ? 'border-brand-400 bg-brand-50' : 'border-ink-200 bg-white hover:border-ink-300'
        }`}
      >
        <MdCloudUpload className="h-10 w-10 text-ink-300" />
        <p className="mt-2 font-medium text-ink-700">{uploading ? 'Uploading...' : 'Drop a PDF or DOCX here, or click to browse'}</p>
        <p className="mt-1 text-xs text-ink-400">We&rsquo;ll extract the text, generate a summary, and make it searchable automatically.</p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && uploadFile(e.target.files[0])}
        />
      </div>

      <div className="relative mt-6 max-w-md">
        <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <input className="input pl-9" placeholder="Search documents..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="mt-6">
        {loading ? <LoadingState /> : documents.length === 0 ? (
          <EmptyState icon={MdDescription} title="No documents yet" description="Upload your first PDF or DOCX above to get started." />
        ) : (
          <div className="space-y-3">
            {documents.map((doc) => (
              <div key={doc.id} className="card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
                <Link href={`/documents/${doc.id}`} className="flex flex-1 items-center gap-3 min-w-0">
                  <MdDescription className="h-8 w-8 flex-shrink-0 text-ink-300" />
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink-800">{doc.originalName}</p>
                    <p className="text-xs text-ink-400">
                      {(doc.sizeBytes / 1024).toFixed(0)} KB &middot; {doc._count?.chunks || 0} chunks &middot; uploaded by {doc.uploadedBy?.name}
                    </p>
                  </div>
                </Link>
                <div className="flex items-center gap-2">
                  <StatusBadge status={doc.status} />
                  {doc.status === 'FAILED' && (
                    <button onClick={() => reprocess(doc)} className="btn-secondary !px-3 !py-1.5 text-xs"><MdRefresh /> Retry</button>
                  )}
                  <button onClick={() => remove(doc)} className="text-ink-400 hover:text-red-600"><MdDelete size={18} /></button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

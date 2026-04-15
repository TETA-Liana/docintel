'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { MdChat, MdRefresh, MdArrowBack } from 'react-icons/md';
import api from '../../../../src/lib/api';
import { useWorkspace } from '../../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../../src/components/LoadingState.jsx';
import StatusBadge from '../../../../src/components/StatusBadge.jsx';

export default function DocumentDetailPage() {
  const { documentId } = useParams();
  const { currentWorkspace } = useWorkspace();
  const router = useRouter();
  const [document, setDocument] = useState(null);
  const [chunks, setChunks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showChunks, setShowChunks] = useState(false);

  function load() {
    if (!currentWorkspace) return;
    setLoading(true);
    api.get(`/workspaces/${currentWorkspace.id}/documents/${documentId}`)
      .then(({ data }) => setDocument(data))
      .finally(() => setLoading(false));
  }

  useEffect(load, [currentWorkspace, documentId]);

  useEffect(() => {
    if (document?.status === 'PENDING' || document?.status === 'PROCESSING') {
      const t = setTimeout(load, 4000);
      return () => clearTimeout(t);
    }
  }, [document]);

  function loadChunks() {
    api.get(`/workspaces/${currentWorkspace.id}/documents/${documentId}/chunks`).then(({ data }) => setChunks(data));
    setShowChunks(true);
  }

  async function startChat() {
    try {
      const { data } = await api.post(`/workspaces/${currentWorkspace.id}/conversations`, {
        title: `About: ${document.originalName}`,
        documentIds: [documentId],
      });
      router.push(`/chat/${data.id}`);
    } catch (err) {
      toast.error(err.message || 'Could not start conversation');
    }
  }

  async function reprocess() {
    try {
      await api.post(`/workspaces/${currentWorkspace.id}/documents/${documentId}/reprocess`);
      toast.success('Reprocessing started');
      load();
    } catch (err) {
      toast.error(err.message || 'Could not reprocess');
    }
  }

  if (loading || !document) return <LoadingState />;

  return (
    <div className="mx-auto max-w-3xl">
      <button onClick={() => router.push('/documents')} className="btn-ghost mb-4 !px-2"><MdArrowBack /> Back to documents</button>

      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl text-ink-800">{document.originalName}</h1>
            <p className="mt-1 text-sm text-ink-400">
              {(document.sizeBytes / 1024).toFixed(0)} KB {document.pageCount && `· ${document.pageCount} pages`} &middot; uploaded by {document.uploadedBy?.name}
            </p>
          </div>
          <StatusBadge status={document.status} />
        </div>

        {document.status === 'FAILED' && (
          <div className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-700">
            <p className="font-medium">Processing failed</p>
            <p className="mt-1">{document.processingError}</p>
            <button onClick={reprocess} className="btn-secondary mt-3 !px-3 !py-1.5 text-xs"><MdRefresh /> Retry processing</button>
          </div>
        )}

        {(document.status === 'PENDING' || document.status === 'PROCESSING') && (
          <div className="mt-4 rounded-lg bg-highlight-200/40 p-4 text-sm text-ink-700">
            This document is still being processed — extracting text, generating embeddings, and writing a summary. This page refreshes automatically.
          </div>
        )}

        {document.status === 'READY' && (
          <>
            <div className="mt-6 border-t border-ink-100 pt-6">
              <h2 className="font-display text-lg text-ink-800">Summary</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-600">{document.summary}</p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3 border-t border-ink-100 pt-6">
              <button onClick={startChat} className="btn-primary"><MdChat /> Ask questions about this document</button>
              <button onClick={loadChunks} className="btn-secondary">View extracted chunks</button>
            </div>
          </>
        )}
      </div>

      {showChunks && (
        <div className="card mt-6 p-6">
          <h2 className="font-display text-lg text-ink-800">Extracted chunks ({chunks.length})</h2>
          <p className="mt-1 text-xs text-ink-400">This is the raw text your questions get matched against, for transparency.</p>
          <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
            {chunks.map((c) => (
              <div key={c.id} className="rounded-lg border border-ink-100 p-3">
                <p className="mb-1 font-mono-data text-xs text-ink-400">Chunk {c.chunkIndex} &middot; {c.tokenCount} tokens</p>
                <p className="text-sm text-ink-600">{c.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

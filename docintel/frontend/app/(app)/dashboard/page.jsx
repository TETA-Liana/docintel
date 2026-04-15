'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { MdDescription, MdChat, MdArrowForward, MdCloudUpload } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';
import StatusBadge from '../../../src/components/StatusBadge.jsx';

export default function DashboardPage() {
  const { currentWorkspace, loading: wsLoading } = useWorkspace();
  const [documents, setDocuments] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentWorkspace) return;
    setLoading(true);
    Promise.all([
      api.get(`/workspaces/${currentWorkspace.id}/documents`, { pageSize: 5 }),
      api.get(`/workspaces/${currentWorkspace.id}/conversations`),
    ])
      .then(([docsRes, convRes]) => {
        setDocuments(docsRes.data);
        setConversations(convRes.data.slice(0, 5));
      })
      .finally(() => setLoading(false));

    if (['OWNER', 'ADMIN'].includes(currentWorkspace.myRole)) {
      api.get(`/workspaces/${currentWorkspace.id}/analytics`).then(({ data }) => setAnalytics(data)).catch(() => {});
    }
  }, [currentWorkspace]);

  if (wsLoading || loading) return <LoadingState />;
  if (!currentWorkspace) {
    return (
      <div className="text-center text-ink-500">
        <p>You don&rsquo;t belong to any workspace yet.</p>
        <Link href="/workspaces/new" className="btn-primary mt-4 inline-flex">Create a workspace</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-800">{currentWorkspace.name}</h1>
        <p className="text-ink-500">Here&rsquo;s what&rsquo;s happening in this workspace.</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/documents" className="btn-primary"><MdCloudUpload /> Upload a document</Link>
        <Link href="/chat" className="btn-secondary"><MdChat /> Start a conversation</Link>
      </div>

      {analytics && (
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {[
            ['Documents', analytics.documentCount],
            ['Team members', analytics.memberCount],
            ['Conversations', analytics.conversationCount],
            ['Tokens used', analytics.totalTokens.toLocaleString()],
            ['Est. cost', `$${analytics.totalCostUsd.toFixed(2)}`],
          ].map(([label, value]) => (
            <div key={label} className="card p-5">
              <p className="text-sm text-ink-500">{label}</p>
              <p className="mt-1 font-display text-3xl text-ink-800">{value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg text-ink-800">Recent documents</h2>
            <Link href="/documents" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
          </div>
          {documents.length === 0 ? (
            <p className="text-sm text-ink-400">No documents uploaded yet.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {documents.map((d) => (
                <div key={d.id} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2">
                    <MdDescription className="text-ink-400" />
                    <span className="text-sm font-medium text-ink-700">{d.originalName}</span>
                  </div>
                  <StatusBadge status={d.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg text-ink-800">Recent conversations</h2>
            <Link href="/chat" className="text-sm font-medium text-brand-600 hover:underline">View all</Link>
          </div>
          {conversations.length === 0 ? (
            <p className="text-sm text-ink-400">No conversations yet.</p>
          ) : (
            <div className="divide-y divide-ink-100">
              {conversations.map((c) => (
                <Link key={c.id} href={`/chat/${c.id}`} className="flex items-center justify-between py-3 hover:text-brand-600">
                  <span className="truncate text-sm font-medium">{c.title}</span>
                  <MdArrowForward className="text-ink-300" />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

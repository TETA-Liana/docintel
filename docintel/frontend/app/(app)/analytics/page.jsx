'use client';
import React, { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';

export default function AnalyticsPage() {
  const { currentWorkspace } = useWorkspace();
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentWorkspace) return;
    api.get(`/workspaces/${currentWorkspace.id}/analytics`).then(({ data }) => setAnalytics(data)).finally(() => setLoading(false));
  }, [currentWorkspace]);

  if (loading) return <LoadingState />;
  if (!analytics) return <p className="text-ink-500">You don&rsquo;t have permission to view analytics for this workspace.</p>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-ink-800">Usage analytics</h1>
        <p className="text-ink-500">Track document processing and chat activity for this workspace.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['Documents', analytics.documentCount],
          ['Team members', analytics.memberCount],
          ['Conversations', analytics.conversationCount],
          ['Total tokens', analytics.totalTokens.toLocaleString()],
          ['Est. cost', `$${analytics.totalCostUsd.toFixed(2)}`],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm text-ink-500">{label}</p>
            <p className="mt-1 font-display text-3xl text-ink-800">{value}</p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="font-display text-lg text-ink-800">Daily activity</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={analytics.dailyTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e9ec" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="DOCUMENT_UPLOAD" name="Uploads" stroke="#635bef" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="CHAT_MESSAGE" name="Chat messages" stroke="#f6cf3e" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-display text-lg text-ink-800">Usage by type</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.byType}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e9ec" />
              <XAxis dataKey="type" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#635bef" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}

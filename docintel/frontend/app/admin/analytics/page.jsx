'use client';
import React, { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import api from '../../../src/lib/api';
import LoadingState from '../../../src/components/LoadingState.jsx';

export default function AdminAnalyticsPage() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/admin/analytics').then(({ data }) => setAnalytics(data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingState />;
  if (!analytics) return null;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-3xl text-ink-800">Platform analytics</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Workspaces', analytics.totalWorkspaces],
          ['Users', analytics.totalUsers],
          ['Documents', analytics.totalDocuments],
          ['Chat messages', analytics.totalMessages],
        ].map(([label, value]) => (
          <div key={label} className="card p-5">
            <p className="text-sm text-ink-500">{label}</p>
            <p className="mt-1 font-display text-3xl text-ink-800">{value}</p>
          </div>
        ))}
      </div>

      <div className="card p-6">
        <h2 className="font-display text-lg text-ink-800">Top workspaces by token usage</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={analytics.topWorkspaces} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e8e9ec" />
              <XAxis type="number" tick={{ fontSize: 11 }} />
              <YAxis type="category" dataKey="workspace" width={140} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="tokensUsed" fill="#635bef" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="font-display text-lg text-ink-800">Usage by event type</h2>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {analytics.byType.map((t) => (
            <div key={t.type} className="rounded-lg border border-ink-100 p-4 text-center">
              <p className="font-display text-2xl text-ink-800">{t.count}</p>
              <p className="text-xs text-ink-500">{t.type.replace(/_/g, ' ')}</p>
              <p className="mt-1 text-xs text-ink-400">{t.tokensUsed.toLocaleString()} tokens · ${t.costEstimateUsd.toFixed(2)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

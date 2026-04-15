'use client';
import React from 'react';

const STYLES = {
  PENDING: 'bg-ink-100 text-ink-600 ring-1 ring-ink-200',
  PROCESSING: 'bg-highlight-200 text-ink-800 ring-1 ring-highlight-400',
  READY: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
  FAILED: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  ACTIVE: 'bg-brand-50 text-brand-700 ring-1 ring-brand-200',
  INACTIVE: 'bg-ink-100 text-ink-500 ring-1 ring-ink-200',
};

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || 'bg-ink-100 text-ink-600 ring-1 ring-ink-200';
  return <span className={`badge ${cls}`}>{status?.replace(/_/g, ' ')}</span>;
}

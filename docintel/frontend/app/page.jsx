'use client';
import React from 'react';
import Link from 'next/link';
import { MdArticle, MdArrowForward, MdBolt, MdShield, MdGroups } from 'react-icons/md';
import { useAuth } from '../src/context/AuthContext.jsx';

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <div className="min-h-screen bg-paper-50">
      <header className="border-b border-ink-100">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 lg:px-8">
          <div className="flex items-center gap-2">
            <MdArticle className="h-6 w-6 text-brand-500" />
            <span className="font-display text-xl text-ink-800">DocIntel</span>
          </div>
          <div className="flex items-center gap-3">
            {!loading && user ? (
              <Link href="/dashboard" className="btn-primary">Go to dashboard</Link>
            ) : (
              <>
                <Link href="/login" className="btn-secondary">Log in</Link>
                <Link href="/register" className="btn-primary">Start free</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <p className="mb-3 text-sm font-medium uppercase tracking-widest text-brand-600">Ask your documents anything</p>
            <h1 className="font-display text-4xl leading-tight text-ink-900 sm:text-5xl">
              Every answer, traced back to the exact page it came from.
            </h1>
            <p className="mt-5 max-w-md text-ink-500">
              Upload PDFs and Word docs, get an instant summary, then ask questions in plain language.
              Every claim in the answer links back to a highlighted passage — no more hunting through
              a 40-page contract to check if the AI made it up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className="btn-primary">Start free <MdArrowForward /></Link>
              <Link href="/login" className="btn-secondary">I already have an account</Link>
            </div>
          </div>

          {/* Signature element: an answer with highlighted citation chips linking to source passages */}
          <div className="card p-6">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-400">Q&amp;A on: Q3-vendor-agreement.pdf</p>
            <p className="mt-3 text-sm text-ink-500">What's the notice period for termination?</p>
            <div className="mt-3 rounded-lg bg-paper-100 p-4 text-sm leading-relaxed text-ink-700">
              Either party may terminate this agreement with{' '}
              <span className="font-medium text-ink-900">90 days written notice</span>
              <span className="citation-chip ml-1">1</span>, except in cases of material breach, which allow{' '}
              <span className="font-medium text-ink-900">immediate termination</span>
              <span className="citation-chip ml-1">2</span> after a 15-day cure period.
            </div>
            <div className="mt-4 space-y-2 border-t border-ink-100 pt-4">
              <div className="flex items-start gap-2 text-xs text-ink-400">
                <span className="citation-chip mt-0.5">1</span>
                <span>"...this Agreement may be terminated by either party upon ninety (90) days' prior written notice..." — page 4</span>
              </div>
              <div className="flex items-start gap-2 text-xs text-ink-400">
                <span className="citation-chip mt-0.5">2</span>
                <span>"...in the event of material breach not cured within fifteen (15) days..." — page 5</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-ink-100 bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-3 lg:px-8">
          <div className="flex items-start gap-3">
            <MdBolt className="mt-1 h-6 w-6 text-brand-500" />
            <div>
              <p className="font-medium text-ink-800">Instant summaries</p>
              <p className="text-sm text-ink-500">Every upload gets a clear overview and key-points summary the moment it finishes processing.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MdShield className="mt-1 h-6 w-6 text-brand-500" />
            <div>
              <p className="font-medium text-ink-800">Grounded answers only</p>
              <p className="text-sm text-ink-500">Retrieval-augmented answers cite the exact passages they're based on — nothing invented.</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MdGroups className="mt-1 h-6 w-6 text-brand-500" />
            <div>
              <p className="font-medium text-ink-800">Built for teams</p>
              <p className="text-sm text-ink-500">Workspaces, roles, and shared document libraries so your whole team works from the same source of truth.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-100 py-8 text-center text-sm text-ink-400">
        &copy; {new Date().getFullYear()} DocIntel. All rights reserved.
      </footer>
    </div>
  );
}

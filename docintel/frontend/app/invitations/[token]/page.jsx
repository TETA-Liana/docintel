'use client';
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { MdArticle } from 'react-icons/md';
import api from '../../../src/lib/api';
import { useAuth } from '../../../src/context/AuthContext.jsx';
import LoadingState from '../../../src/components/LoadingState.jsx';

export default function InvitationPage() {
  const { token } = useParams();
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [invitation, setInvitation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [accepting, setAccepting] = useState(false);

  useEffect(() => {
    api.get(`/invitations/${token}`)
      .then(({ data }) => setInvitation(data))
      .catch((err) => setError(err.message || 'This invitation is invalid or has expired'))
      .finally(() => setLoading(false));
  }, [token]);

  async function accept() {
    setAccepting(true);
    try {
      await api.post(`/invitations/${token}/accept`);
      toast.success('Invitation accepted');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Could not accept invitation');
    } finally {
      setAccepting(false);
    }
  }

  if (loading || authLoading) return <LoadingState />;

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-50 px-4">
      <div className="card w-full max-w-md p-8 text-center">
        <MdArticle className="mx-auto h-8 w-8 text-brand-500" />
        {error ? (
          <>
            <h1 className="mt-2 font-display text-2xl text-ink-800">Invitation not found</h1>
            <p className="mt-2 text-sm text-ink-500">{error}</p>
          </>
        ) : (
          <>
            <h1 className="mt-2 font-display text-2xl text-ink-800">You&rsquo;re invited</h1>
            <p className="mt-2 text-sm text-ink-500">
              Join <strong>{invitation.workspace.name}</strong> as {invitation.role.toLowerCase()}.
            </p>
            {user ? (
              user.email.toLowerCase() === invitation.email.toLowerCase() ? (
                <button onClick={accept} disabled={accepting} className="btn-primary mt-6 w-full">
                  {accepting ? 'Joining...' : 'Accept invitation'}
                </button>
              ) : (
                <p className="mt-6 text-sm text-red-600">
                  This invitation was sent to {invitation.email}, but you&rsquo;re logged in as {user.email}.
                </p>
              )
            ) : (
              <div className="mt-6 space-y-2">
                <p className="text-sm text-ink-500">Log in or create an account with {invitation.email} to accept.</p>
                <Link href={`/login?redirect=/invitations/${token}`} className="btn-primary w-full">Log in</Link>
                <Link href={`/register?email=${invitation.email}`} className="btn-secondary w-full">Create account</Link>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

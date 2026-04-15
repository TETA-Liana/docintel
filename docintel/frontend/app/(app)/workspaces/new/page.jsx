'use client';
import React from 'react';
import { useForm } from 'react-hook-form';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import api from '../../../../src/lib/api';
import { useWorkspace } from '../../../../src/context/WorkspaceContext.jsx';

export default function NewWorkspacePage() {
  const { register, handleSubmit, formState: { isSubmitting } } = useForm();
  const { refetch, switchWorkspace } = useWorkspace();
  const router = useRouter();

  async function onSubmit(values) {
    try {
      const { data } = await api.post('/workspaces', values);
      await refetch();
      switchWorkspace(data.id);
      toast.success('Workspace created');
      router.push('/dashboard');
    } catch (err) {
      toast.error(err.message || 'Could not create workspace');
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="font-display text-3xl text-ink-800">New workspace</h1>
      <p className="mt-1 text-ink-500">Separate workspaces keep documents and teams isolated from each other.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label">Workspace name</label>
          <input className="input" {...register('name', { required: true })} />
        </div>
        <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
          {isSubmitting ? 'Creating...' : 'Create workspace'}
        </button>
      </form>
    </div>
  );
}

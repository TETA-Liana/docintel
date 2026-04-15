'use client';
import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../../../src/lib/api';
import { useWorkspace } from '../../../src/context/WorkspaceContext.jsx';

export default function SettingsPage() {
  const { currentWorkspace, refetch } = useWorkspace();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();
  const canManage = ['OWNER', 'ADMIN'].includes(currentWorkspace?.myRole);

  useEffect(() => {
    if (currentWorkspace) {
      reset({
        name: currentWorkspace.name,
        monthlyDocumentQuota: currentWorkspace.monthlyDocumentQuota,
        monthlyChatMessageQuota: currentWorkspace.monthlyChatMessageQuota,
      });
    }
  }, [currentWorkspace, reset]);

  async function onSubmit(values) {
    try {
      await api.put(`/workspaces/${currentWorkspace.id}`, {
        ...values,
        monthlyDocumentQuota: Number(values.monthlyDocumentQuota),
        monthlyChatMessageQuota: Number(values.monthlyChatMessageQuota),
      });
      await refetch();
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.message || 'Could not save settings');
    }
  }

  if (!currentWorkspace) return null;

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="font-display text-3xl text-ink-800">Workspace settings</h1>

      <form onSubmit={handleSubmit(onSubmit)} className="card mt-6 space-y-4 p-6">
        <div>
          <label className="label">Workspace name</label>
          <input className="input" disabled={!canManage} {...register('name')} />
        </div>
        <div>
          <label className="label">Plan</label>
          <input className="input bg-paper-100" value={currentWorkspace.plan} disabled />
          <p className="mt-1 text-xs text-ink-400">Contact your platform administrator to change plans.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Monthly document quota</label>
            <input type="number" className="input" disabled={!canManage} {...register('monthlyDocumentQuota')} />
          </div>
          <div>
            <label className="label">Monthly chat message quota</label>
            <input type="number" className="input" disabled={!canManage} {...register('monthlyChatMessageQuota')} />
          </div>
        </div>
        {canManage && (
          <button type="submit" disabled={isSubmitting} className="btn-primary">
            {isSubmitting ? 'Saving...' : 'Save settings'}
          </button>
        )}
      </form>
    </div>
  );
}

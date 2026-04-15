'use client';
import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { MdArticle } from 'react-icons/md';
import { useAuth } from '../../src/context/AuthContext.jsx';

export default function RegisterPage() {
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm();
  const { register: registerUser } = useAuth();
  const router = useRouter();
  const [serverError, setServerError] = useState('');
  const password = watch('password');

  async function onSubmit(values) {
    setServerError('');
    try {
      await registerUser({
        email: values.email,
        password: values.password,
        name: values.name,
        workspaceName: values.workspaceName,
      });
      toast.success('Account created');
      router.push('/dashboard');
    } catch (err) {
      setServerError(err.message || 'Registration failed');
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-paper-50 px-4 py-12">
      <div className="card w-full max-w-lg p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <MdArticle className="h-8 w-8 text-brand-500" />
          <h1 className="mt-2 font-display text-2xl text-ink-800">Create your workspace</h1>
          <p className="mt-1 text-sm text-ink-500">Start uploading and querying documents in minutes.</p>
        </div>

        {serverError && <div className="mb-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{serverError}</div>}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="label">Your name</label>
            <input className="input" {...register('name', { required: 'Required' })} />
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name.message}</p>}
          </div>
          <div>
            <label className="label">Work email</label>
            <input className="input" type="email" {...register('email', { required: 'Required' })} />
            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
          </div>
          <div>
            <label className="label">Workspace name</label>
            <input className="input" placeholder="e.g. Acme Corp" {...register('workspaceName', { required: 'Required' })} />
            {errors.workspaceName && <p className="mt-1 text-xs text-red-600">{errors.workspaceName.message}</p>}
          </div>
          <div>
            <label className="label">Password</label>
            <input
              className="input"
              type="password"
              {...register('password', { required: 'Required', minLength: { value: 8, message: 'At least 8 characters' } })}
            />
            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
          </div>
          <div>
            <label className="label">Confirm password</label>
            <input
              className="input"
              type="password"
              {...register('confirmPassword', { validate: (v) => v === password || 'Passwords do not match' })}
            />
            {errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>}
          </div>
          <button type="submit" disabled={isSubmitting} className="btn-primary w-full">
            {isSubmitting ? 'Creating workspace...' : 'Create workspace'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-ink-500">
          Already have an account? <Link href="/login" className="font-medium text-brand-600 hover:underline">Log in</Link>
        </p>
      </div>
    </div>
  );
}

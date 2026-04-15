'use client';
import React, { Suspense } from 'react';
import ResetPasswordForm from './ResetPasswordForm.jsx';
import LoadingState from '../../src/components/LoadingState.jsx';

// useSearchParams() requires a Suspense boundary in the App Router since the
// page would otherwise opt the whole route out of static rendering.
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<LoadingState />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

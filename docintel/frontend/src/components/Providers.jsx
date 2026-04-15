'use client';
import React from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '../context/AuthContext.jsx';
import { WorkspaceProvider } from '../context/WorkspaceContext.jsx';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      <WorkspaceProvider>
        {children}
        <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      </WorkspaceProvider>
    </AuthProvider>
  );
}

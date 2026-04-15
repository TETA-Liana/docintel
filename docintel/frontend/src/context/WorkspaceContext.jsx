'use client';
import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../lib/api';
import { useAuth } from './AuthContext.jsx';

const WorkspaceContext = createContext(null);

const LAST_WORKSPACE_KEY = 'lastWorkspaceId';

export function WorkspaceProvider({ children }) {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [currentWorkspace, setCurrentWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data);
      const lastId = typeof window !== 'undefined' ? localStorage.getItem(LAST_WORKSPACE_KEY) : null;
      const match = data.find((w) => w.id === lastId) || data[0];
      setCurrentWorkspace(match || null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  function switchWorkspace(workspaceId) {
    const ws = workspaces.find((w) => w.id === workspaceId);
    if (ws) {
      setCurrentWorkspace(ws);
      localStorage.setItem(LAST_WORKSPACE_KEY, workspaceId);
    }
  }

  return (
    <WorkspaceContext.Provider value={{ workspaces, currentWorkspace, switchWorkspace, loading, refetch: load }}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
}

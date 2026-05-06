// ============================================================
// Auth Context – Provides auth state to entire app
// ============================================================

import React, { createContext, useContext, useEffect, useState } from 'react';
import { getToken } from '../services/api';
import { getCurrentUser } from '../services/auth';

export interface AppUser {
  id: string;
  email: string;
  created_at: string;
}

interface AuthContextType {
  user: AppUser | null;
  loading: boolean;
  initialized: boolean;
  /** Call after signup/signin to refresh user state */
  refreshUser: () => Promise<void>;
  /** Call after signOut to clear user state */
  clearUser: () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  initialized: false,
  refreshUser: async () => {},
  clearUser: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  // Check for existing session on mount
  useEffect(() => {
    checkSession();
  }, []);

  async function checkSession() {
    try {
      const token = await getToken();
      if (token) {
        const userData = await getCurrentUser();
        setUser(userData);
      }
    } catch (err) {
      // Token expired or invalid — clear it silently
      console.warn('Session check failed:', err);
      setUser(null);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  }

  async function refreshUser() {
    try {
      const userData = await getCurrentUser();
      setUser(userData);
    } catch (err) {
      console.error('Failed to refresh user:', err);
      setUser(null);
    }
  }

  function clearUser() {
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, initialized, refreshUser, clearUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

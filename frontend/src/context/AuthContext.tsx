import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/endpoints';
import type { AuthResponse, UserSummary } from '../types';

interface AuthContextValue {
  user: UserSummary | null;
  token: string | null;
  isLoading: boolean;
  isOrgAdmin: boolean;
  isPlatformAdmin: boolean;
  setSession: (auth: AuthResponse) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('ef_token'));
  const [user, setUser] = useState<UserSummary | null>(() => {
    const raw = localStorage.getItem('ef_user');
    if (!raw) return null;
    try {
      return JSON.parse(raw) as UserSummary;
    } catch {
      return null;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(!!localStorage.getItem('ef_token'));

  const setSession = (auth: AuthResponse) => {
    localStorage.setItem('ef_token', auth.token);
    localStorage.setItem('ef_user', JSON.stringify(auth.user));
    setToken(auth.token);
    setUser(auth.user);
  };

  const logout = () => {
    localStorage.removeItem('ef_token');
    localStorage.removeItem('ef_user');
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    if (!localStorage.getItem('ef_token')) {
      setIsLoading(false);
      return;
    }
    try {
      const { data } = await authApi.me();
      setUser(data);
      localStorage.setItem('ef_user', JSON.stringify(data));
    } catch {
      logout();
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const roles = user?.roles ?? [];

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        isOrgAdmin: roles.includes('OrgAdmin'),
        isPlatformAdmin: roles.includes('PlatformAdmin'),
        setSession,
        refreshUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../api/auth';
import { BASE_URL } from '../api/client';
import { useToast } from '../components/Toast';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const toast = useToast();

  const checkSession = useCallback(async (signal) => {
    setLoading(true);
    try {
      const current = await authApi.me(signal);
      if (signal?.aborted) return;
      if (!current?.id) throw new Error('Unexpected session response');
      setOffline(false);
      setUser(current);
    } catch (error) {
      if (signal?.aborted) return;
      setOffline(error.status !== 401);
      setUser(null);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    checkSession(controller.signal);
    const reset = () => setUser(null);
    window.addEventListener('auth:unauthorized', reset);
    return () => {
      controller.abort();
      window.removeEventListener('auth:unauthorized', reset);
    };
  }, [checkSession]);

  const login = () => window.location.assign(BASE_URL + '/oauth2/authorization/github');
  const logout = async () => {
    try {
      await authApi.logout();
      setUser(null);
    } catch {
      toast.error('Could not sign out. Check your connection and try again.');
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, offline, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

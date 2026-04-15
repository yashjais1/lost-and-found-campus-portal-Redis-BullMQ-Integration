import { createContext, useContext, useEffect, useState } from 'react';
import { authApi, getErrorMessage } from '../lib/api';
import { clearStoredSession, getStoredSession, setStoredSession } from '../lib/storage';
import type { AuthSession, User } from '../types';

type AuthContextValue = {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string;
  loginWithMagicLink: (email: string) => Promise<AuthSession>;
  logout: () => void;
  refreshCurrentUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const session = getStoredSession();

    if (!session) {
      setLoading(false);
      return;
    }

    setToken(session.token);
    setUser(session.user);

    authApi.me()
      .then((currentUser) => {
        setUser(currentUser);
        setStoredSession({ token: session.token, user: currentUser });
      })
      .catch(() => {
        clearStoredSession();
        setUser(null);
        setToken(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  async function loginWithMagicLink(email: string) {
    setError('');
    const session = await authApi.sendMagicLink(email);
    setUser(session.user);
    setToken(session.token);
    setStoredSession(session);
    return session;
  }

  function logout() {
    clearStoredSession();
    setUser(null);
    setToken(null);
    setError('');
  }

  async function refreshCurrentUser() {
    try {
      const currentUser = await authApi.me();
      const session = getStoredSession();
      if (session) {
        setStoredSession({ token: session.token, user: currentUser });
        setUser(currentUser);
      }
    } catch (requestError) {
      const message = getErrorMessage(requestError);
      setError(message);
      logout();
    }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        loginWithMagicLink,
        logout,
        refreshCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }

  return context;
}

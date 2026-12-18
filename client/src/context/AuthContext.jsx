import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, loginUser, logoutUser, registerUser } from '../lib/api.js';

const AuthContext = createContext(null);
const TOKEN_KEY = 'aegis_token';
const USER_KEY = 'aegis_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persist = useCallback((nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    if (nextToken) {
      localStorage.setItem(TOKEN_KEY, nextToken);
      localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    } else {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    }
  }, []);

  // Validate a stored token on cold load; clear it if the server rejects it.
  useEffect(() => {
    if (!token) { setLoading(false); return undefined; }
    let alive = true;
    fetchMe(token)
      .then(({ user: me }) => { if (alive) { setUser(me); persist(token, me); } })
      .catch(() => { if (alive) persist(null, null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (email, password) => {
    const { token: t, user: u } = await loginUser({ email, password });
    persist(t, u);
    return u;
  }, [persist]);

  const register = useCallback(async (name, email, password) => {
    const { token: t, user: u } = await registerUser({ name, email, password });
    persist(t, u);
    return u;
  }, [persist]);

  const logout = useCallback(async () => {
    try { if (token) await logoutUser(token); } catch { /* token may already be expired */ }
    persist(null, null);
  }, [persist, token]);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

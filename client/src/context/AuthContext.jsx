import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { fetchMe, loginUser, logoutUser, registerUser, setCsrfToken } from '../lib/api.js';

const AuthContext = createContext(null);
const USER_KEY = 'aegis_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);

  const persist = useCallback((nextUser, csrfToken) => {
    setUser(nextUser);
    setCsrfToken(csrfToken);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
  }, []);

  // Validate the cookie session on cold load; clear it if the server rejects it.
  useEffect(() => {
    let alive = true;
    fetchMe()
      .then((body) => {
        if (!alive) return;
        setCsrfToken(body.csrfToken);
        setUser(body.user);
        localStorage.setItem(USER_KEY, JSON.stringify(body.user));
      })
      .catch(() => { if (alive) persist(null, null); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [persist]);

  const login = useCallback(async (email, password) => {
    const body = await loginUser({ email, password });
    persist(body.user, body.csrfToken);
    return body.user;
  }, [persist]);

  const register = useCallback(async (name, email, password) => {
    const body = await registerUser({ name, email, password });
    persist(body.user, body.csrfToken);
    return body.user;
  }, [persist]);

  const logout = useCallback(async () => {
    try { await logoutUser(); } catch { /* session may already be expired */ }
    persist(null, null);
  }, [persist]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

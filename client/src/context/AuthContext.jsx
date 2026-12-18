import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  fetchMe, loginUser, logoutUser, registerUser, setCsrfToken, setSessionExpiredHandler,
} from '../lib/api.js';

const AuthContext = createContext(null);
const USER_KEY = 'aegis_user';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || 'null'); } catch { return null; }
  });
  const [loading, setLoading] = useState(true);
  const authVersion = useRef(0);

  const persist = useCallback((nextUser, csrfToken) => {
    authVersion.current += 1;
    setUser(nextUser);
    setCsrfToken(csrfToken);
    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);
  }, []);

  // Validate the cookie session on cold load; clear it if the server rejects it.
  useEffect(() => {
    let alive = true;
    const versionAtStart = authVersion.current;
    fetchMe()
      .then((body) => {
        if (!alive || authVersion.current !== versionAtStart) return;
        setCsrfToken(body.csrfToken);
        setUser(body.user);
        localStorage.setItem(USER_KEY, JSON.stringify(body.user));
      })
      .catch(() => {
        if (alive && authVersion.current === versionAtStart) persist(null, null);
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [persist]);

  useEffect(() => setSessionExpiredHandler(() => persist(null, null)), [persist]);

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
    await logoutUser();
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

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, setUnauthorizedHandler, tokenStore } from './api.js';
import { isShowcaseMode, SHOWCASE_READ_ONLY_MESSAGE } from './showcase.js';

const AuthContext = createContext(null);
const USER_KEY = 'bookeasy.user';

function readUser() {
  try {
    return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => (isShowcaseMode() ? null : readUser()));

  const logout = useCallback(() => {
    tokenStore.clear();
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  useEffect(() => setUnauthorizedHandler(logout), [logout]);

  const accept = ({ user: u, token }) => {
    if (isShowcaseMode()) throw new Error(SHOWCASE_READ_ONLY_MESSAGE);
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
    return u;
  };

  const value = useMemo(
    () => ({
      user,
      logout,
      login: async (email, password) => accept(await api.login({ email, password })),
      register: async (form) => accept(await api.register(form)),
    }),
    [user, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

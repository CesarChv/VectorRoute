import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { getToken, setToken } from "../api/client.js";
import * as endpoints from "../api/endpoints.js";

const AuthContext = createContext(null);

const USER_KEY = "vectorroute.user";

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return getToken() && raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadStoredUser);

  const applyAuth = useCallback((auth) => {
    setToken(auth.token);
    const u = { email: auth.email, userName: auth.userName };
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  }, []);

  const login = useCallback(
    async (email, password) => applyAuth(await endpoints.login(email, password)),
    [applyAuth]
  );

  const register = useCallback(
    async (email, userName, password) =>
      applyAuth(await endpoints.register(email, userName, password)),
    [applyAuth]
  );

  const logout = useCallback(() => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, login, register, logout }),
    [user, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  return ctx;
}

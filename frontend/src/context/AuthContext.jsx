import React, { createContext, useContext, useState, useCallback } from "react";
import { loginUser, registerUser } from "../api/api";

const AuthContext = createContext(null);

/* *
 * Proveedor de autenticación. Guarda el usuario y el token en estado
 * de React y también en localStorage, para que la sesión sobreviva
 * a un refresh de la página (F5).
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });

  /* * Guarda sesión tanto en estado como en localStorage. */
  const persistSession = (data) => {
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
  };

  const login = useCallback(async (email, password) => {
    const data = await loginUser(email, password);
    persistSession(data);
    return data.user;
  }, []);

  const register = useCallback(async (username, email, password) => {
    const data = await registerUser(username, email, password);
    persistSession(data);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }, []);

  const value = { token, user, isAuthenticated: Boolean(token), login, register, logout };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/* *
 * Hook para consumir el contexto de autenticación desde cualquier
 * componente: const { user, login, logout } = useAuth();
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de un <AuthProvider>");
  }
  return context;
}

import { createContext, useContext, useEffect, useState } from "react";
import api from "../api";

const AuthContext = createContext(null);
const readToken = () => localStorage.getItem("vivaquo_token") || localStorage.getItem("token");
const readUser = () => {
  try {
    return readToken() ? JSON.parse(localStorage.getItem("vivaquo_user") || "null") : null;
  } catch {
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readUser);
  const [authReady, setAuthReady] = useState(false);

  const login = (token, userData) => {
    localStorage.setItem("vivaquo_token", token);
    localStorage.setItem("vivaquo_user", JSON.stringify(userData));
    localStorage.removeItem("token");
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("vivaquo_token");
    localStorage.removeItem("token");
    localStorage.removeItem("vivaquo_user");
    setUser(null);
  };

  useEffect(() => {
    if (!readToken()) {
      setAuthReady(true);
      return;
    }
    api.get("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setAuthReady(true));
  }, []);

  return <AuthContext.Provider value={{ user, login, logout, authReady }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
};

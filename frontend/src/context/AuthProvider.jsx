import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../lib/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("pw_user")); } catch { return null; }
  });

  useEffect(() => {
    localStorage.removeItem("pw_token");
  }, []);

  const save = (u) => {
    setUser(u);
    if (u) localStorage.setItem("pw_user", JSON.stringify(u));
    else localStorage.removeItem("pw_user");
    localStorage.removeItem("pw_token");
  };

  const login = async (email, password) => {
    try {
      const { user: authenticatedUser } = await api.login(email, password);
      if (!authenticatedUser) {
        throw new Error("The server did not return an authenticated user.");
      }
      save(authenticatedUser);
      return authenticatedUser;
    } catch (error) {
      save(null);
      throw error;
    }
  };
  const register = async (name, email, password) => {
    try {
      const { user: registeredUser } = await api.register(name, email, password);
      if (!registeredUser) {
        throw new Error("The server did not return a registered user.");
      }
      save(registeredUser);
      return registeredUser;
    } catch (error) {
      save(null);
      throw error;
    }
  };
  const logout = async () => {
    await api.logout();
    save(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}
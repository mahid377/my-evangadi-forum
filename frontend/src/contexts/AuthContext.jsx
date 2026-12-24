import { createContext, useContext, useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { authService } from "../services/auth/auth.service.js";

const AuthContext = createContext(undefined);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  //  from  localStorage remembered
  useEffect(() => {
    const token = authService.getStoredToken();
    const storedUser = authService.getStoredUser();
    if (token && storedUser) {
      setUser(storedUser);
    }
    setLoading(false);
  }, []);

  const register = async (userData) => {
    const { user } = await authService.register(userData);
    return { success: true, user };
  };

  const login = async (credentials) => {
    const { user } = await authService.login(credentials);
    setUser(user);
    return { success: true };
  };

  const logout = () => {
    authService.logout();
    setUser(null);
    navigate("/auth");
  };

  const value = {
    user,
    loading,
    register,
    login,
    logout,
    isAuthenticated: !!user,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

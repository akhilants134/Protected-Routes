import { createContext, useState, useEffect, useContext } from "react";

export const AuthContext = createContext(null);

/**
 * AuthProvider provides the authentication state to the application.
 * Fixed: Now includes localStorage sync, login/logout with persistence, and useEffect to restore session.
 */
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  // Layer 2 — Read token from localStorage on app start
  // This runs once when the app mounts and restores the user's session
  useEffect(() => {
    const storedToken = localStorage.getItem("authToken");
    const storedUser = localStorage.getItem("authUser");
    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
      console.log("✅ Session restored from localStorage");
    }
  }, []); // Empty dependency array means this runs once on mount

  // Login now persists both state and localStorage
  const login = (userData, fakeToken) => {
    setUser(userData);
    setToken(fakeToken);
    // Now saves to localStorage so token persists across page refreshes
    localStorage.setItem("authToken", fakeToken);
    localStorage.setItem("authUser", JSON.stringify(userData));
    console.log("✅ User logged in:", userData.email);
  };

  // Logout now clears both state and localStorage
  const logout = () => {
    setUser(null);
    setToken(null);
    // Removes from localStorage so old token doesn't persist
    localStorage.removeItem("authToken");
    localStorage.removeItem("authUser");
    console.log("🚪 User logged out");
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token, // Derived state: true if token exists, false otherwise
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook for cleaner usage: useAuth() instead of useContext(AuthContext)
export const useAuth = () => {
  return useContext(AuthContext);
};

import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * ProtectedRoute - Wraps routes that require authentication.
 *
 * How it works:
 * 1. Reads isAuthenticated from AuthContext using useAuth()
 * 2. If NOT authenticated → redirect to /login (with replace to prevent back button exploit)
 * 3. If authenticated → render the protected component
 *
 * Usage:
 * <Route path="/dashboard" element={
 *   <ProtectedRoute>
 *     <Dashboard />
 *   </ProtectedRoute>
 * } />
 */
function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();

  // Not logged in → redirect to login page
  // replace: true prevents the back button from returning to the protected page
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Logged in → render the protected content
  return children;
}

export default ProtectedRoute;

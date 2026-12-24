import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p style={{ padding: 24 }}>Checking your session…</p>;
  }

  if (!isAuthenticated) {
    // ወደ /auth ላክ፣ 
    return <Navigate to="/auth" state={{ from: location }} replace />;
  }

  return children;
}

import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore.js';
import { isSuperAdmin } from '../utils/permissions.js';

// Sirf Super Admin ke liye — aur sirf jab impersonation mode mein NA ho
// (impersonation ke doraan normal Dashboard/Products waghera access hote hain)
function SuperAdminRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const isImpersonating = useAuthStore((state) => state.isImpersonating);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!isSuperAdmin(user) || isImpersonating) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default SuperAdminRoute;
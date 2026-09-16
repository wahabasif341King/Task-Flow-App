import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore.js';
import { isManagement, getDefaultRoute, isSuperAdmin } from '../utils/permissions.js';

// ProtectedRoute jaisa hi, lekin login ke sath-sath Management role bhi chahiye
// (Company Admin / Manager). Agar login hai lekin role match nahi karta,
// Dashboard/URL wapis nahi bhej sakte (khud Dashboard hi protected hai),
// is liye Products pe redirect kar dete hain jo sab ke liye khula hai.
function ManagementRoute({ children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const isImpersonating = useAuthStore((state) => state.isImpersonating);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Super Admin apna login (non-impersonated) session mein Dashboard/Team
  // nahi dekhega — seedha Organizations panel pe bhej do
  if (isSuperAdmin(user) && !isImpersonating) {
    return <Navigate to="/admin/organizations" replace />;
  }

  const hasManagementAccess = isManagement(user) || (isSuperAdmin(user) && isImpersonating);
  if (!hasManagementAccess) {
    return <Navigate to={getDefaultRoute(user, isImpersonating)} replace />;
  }

  // if (!isManagement(user)) {
  //   return <Navigate to={getDefaultRoute(user)} replace />;
  // }

  return children;
}

export default ManagementRoute;
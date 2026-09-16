import { Navigate } from 'react-router-dom';
import useAuthStore from '../store/authStore.js';
import { canView, getDefaultRoute } from '../utils/permissions.js';

function ModuleRoute({ module, children }) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const isImpersonating = useAuthStore((state) => state.isImpersonating);


  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (!canView(user, module, isImpersonating)) {
    return <Navigate to={getDefaultRoute(user, isImpersonating)} replace />;
  }

  return children;
}

export default ModuleRoute;
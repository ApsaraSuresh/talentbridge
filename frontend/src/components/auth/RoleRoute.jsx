// frontend/src/components/auth/RoleRoute.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function RoleRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user || !roles.includes(user.role)) {
    // Redirect to role-appropriate home
    if (user?.role === 'recruiter') return <Navigate to="/recruiter/dashboard" replace />;
    if (user?.role === 'admin')     return <Navigate to="/admin" replace />;
    return <Navigate to="/dashboard" replace />;
  }
  return children;
}

// ─────────────────────────────────────────────────
// frontend/src/components/auth/OnboardingGuard.jsx
// ─────────────────────────────────────────────────
// Put this in its own file: src/components/auth/OnboardingGuard.jsx
/*
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function OnboardingGuard({ children }) {
  const { user } = useAuth();
  // If seeker hasn't completed onboarding, force redirect
  if (user?.role === 'seeker' && !user?.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}
*/
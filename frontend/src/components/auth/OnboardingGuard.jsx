// frontend/src/components/auth/OnboardingGuard.jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function OnboardingGuard({ children }) {
  const { user } = useAuth();
  // If seeker hasn't completed onboarding, redirect to wizard
  if (user?.role === 'seeker' && !user?.onboardingComplete) {
    return <Navigate to="/onboarding" replace />;
  }
  return children;
}
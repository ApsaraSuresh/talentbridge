// frontend/src/App.jsx
// All routes connected — design preserved from original HTML
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import OnboardingPage from './pages/OnboardingPage';
import SeekerDashboard from './pages/seeker/SeekerDashboard';
import SeekerJobs from './pages/seeker/SeekerJobs';
import SeekerProfile from './pages/seeker/SeekerProfile';
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';
import RecruiterJobs from './pages/recruiter/RecruiterJobs';
import RecruiterPosts from './pages/recruiter/RecruiterPosts';
import RecruiterCandidates from './pages/recruiter/RecruiterCandidates';
import RecruiterProfile from './pages/recruiter/RecruiterProfile';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminRecruiters from './pages/admin/AdminRecruiters';
import AdminSeekers from './pages/admin/AdminSeekers';
import AdminRevenue from './pages/admin/AdminRevenue';
import RecruiterRegistration from './pages/RecruiterRegistration';
import SubscriptionPage from './pages/recruiter/SubscriptionPage';
import NotFoundPage from './pages/NotFoundPage';

// Route guards
import ProtectedRoute from './components/auth/ProtectedRoute';
import RoleRoute from './components/auth/RoleRoute';
import OnboardingGuard from './components/auth/OnboardingGuard';

export default function App() {
  const { user, loading } = useAuth();

  if (loading) return (
    <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh' }}>
      <div className="ai-spinner" />
    </div>
  );

  return (
    <Routes>
      {/* ─── Public ─────────────────────────── */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login"                 element={user ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/signup"                element={user ? <Navigate to="/dashboard" /> : <SignupPage />} />
      <Route path="/forgot-password"       element={user ? <Navigate to="/dashboard" /> : <ForgotPasswordPage />} />
      <Route path="/reset-password"        element={<ResetPasswordPage />} />
      <Route path="/recruiter-registration" element={<RecruiterRegistration />} />

      {/* ─── Onboarding (seeker only, first login) ── */}
      <Route path="/onboarding" element={
        <ProtectedRoute>
          <RoleRoute roles={['seeker']}>
            <OnboardingPage />
          </RoleRoute>
        </ProtectedRoute>
      } />

      {/* ─── Seeker routes ──────────────────── */}
      <Route path="/dashboard" element={
        <ProtectedRoute>
          <OnboardingGuard>
            <RoleRoute roles={['seeker']}>
              <SeekerDashboard />
            </RoleRoute>
          </OnboardingGuard>
        </ProtectedRoute>
      } />
      <Route path="/jobs" element={
        <ProtectedRoute>
          <OnboardingGuard>
            <RoleRoute roles={['seeker']}>
              <SeekerJobs />
            </RoleRoute>
          </OnboardingGuard>
        </ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute>
          <OnboardingGuard>
            <RoleRoute roles={['seeker']}>
              <SeekerProfile />
            </RoleRoute>
          </OnboardingGuard>
        </ProtectedRoute>
      } />

      {/* ─── Recruiter routes ───────────────── */}
      <Route path="/recruiter/dashboard" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <RecruiterDashboard />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/recruiter/jobs" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <RecruiterJobs />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/recruiter/posts" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <RecruiterPosts />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/recruiter/candidates/:jobId?" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <RecruiterCandidates />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/recruiter/profile" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <RecruiterProfile />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/recruiter/subscription" element={
        <ProtectedRoute>
          <RoleRoute roles={['recruiter']}>
            <SubscriptionPage />
          </RoleRoute>
        </ProtectedRoute>
      } />

      {/* ─── Admin routes ───────────────────── */}
      <Route path="/admin" element={
        <ProtectedRoute>
          <RoleRoute roles={['admin']}>
            <AdminDashboard />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/admin/recruiters" element={
        <ProtectedRoute>
          <RoleRoute roles={['admin']}>
            <AdminRecruiters />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/admin/seekers" element={
        <ProtectedRoute>
          <RoleRoute roles={['admin']}>
            <AdminSeekers />
          </RoleRoute>
        </ProtectedRoute>
      } />
      <Route path="/admin/revenue" element={
        <ProtectedRoute>
          <RoleRoute roles={['admin']}>
            <AdminRevenue />
          </RoleRoute>
        </ProtectedRoute>
      } />

      {/* ─── Catch-all ──────────────────────── */}
      <Route path="/dashboard" element={
        <Navigate to={
          user?.role === 'recruiter' ? '/recruiter/dashboard' :
          user?.role === 'admin'     ? '/admin' : '/dashboard'
        } />
      } />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
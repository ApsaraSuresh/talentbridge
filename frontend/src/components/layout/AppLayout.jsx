// frontend/src/components/layout/AppLayout.jsx
// Shared layout for Seeker + Recruiter dashboards
// Includes Logout button (missing from original design — added as required)
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotif } from '../../context/NotifContext';
import { useState } from 'react';

export function SeekerLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { unreadCount } = useNotif();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const initials = user
    ? `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || user.email[0].toUpperCase()
    : '?';

  const navItems = [
    { path: '/dashboard', icon: '🏠', label: 'Home' },
    { path: '/jobs',      icon: '💼', label: 'Jobs' },
    { path: '/profile',   icon: '👤', label: 'Profile' },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      {/* ─── Top Nav ─────────────────────── */}
      <nav className="top-nav">
        <Link to="/dashboard" className="nav-logo">
          TalentBridge<span className="logo-dot">.</span>
        </Link>

        <div className="nav-links">
          {navItems.map(item => (
            <Link
              key={item.path}
              to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="nav-actions">
          {/* Notifications */}
          <button
            className="btn btn-icon btn-ghost"
            title="Notifications"
            onClick={() => navigate('/notifications')}
            style={{ position: 'relative' }}
          >
            🔔
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: 4, right: 4, width: 8, height: 8,
                background: 'var(--danger)', borderRadius: '50%'
              }} />
            )}
          </button>

          {/* Avatar + dropdown */}
          <div style={{ position: 'relative' }}>
            <div
              className="avatar"
              onClick={() => setShowUserMenu(m => !m)}
              title={`${user?.firstName} ${user?.lastName}`}
            >
              {user?.profilePhoto
                ? <img src={user.profilePhoto} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} />
                : initials}
            </div>
            {showUserMenu && (
              <div className="card" style={{
                position: 'absolute', top: '44px', right: 0, minWidth: 180,
                zIndex: 200, padding: '8px 0', borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ padding: '8px 16px 8px', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                  <div style={{ fontWeight: 600 }}>{user?.firstName} {user?.lastName}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{user?.email}</div>
                </div>
                <Link to="/profile" className="sidebar-item" style={{ padding: '10px 16px', borderRadius: 0 }} onClick={() => setShowUserMenu(false)}>
                  👤 My Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="sidebar-item"
                  style={{ width: '100%', padding: '10px 16px', borderRadius: 0, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                >
                  🚪 Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* ─── App Layout ──────────────────── */}
      <div className="app-layout">
        {/* Sidebar */}
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-label">Main</div>
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`sidebar-item ${location.pathname === item.path ? 'active' : ''}`}
              >
                <span className="sidebar-icon">{item.icon}</span>
                {item.label}
                {item.path === '/dashboard' && unreadCount > 0 && (
                  <span className="sidebar-badge">{unreadCount}</span>
                )}
              </Link>
            ))}
          </div>

          <div className="sidebar-section">
            <div className="sidebar-label">Account</div>
            <Link to="/profile" className="sidebar-item">
              <span className="sidebar-icon">⚙️</span> Settings
            </Link>
            <button
              onClick={handleLogout}
              className="sidebar-item"
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}
            >
              <span className="sidebar-icon">🚪</span> Log out
            </button>
          </div>
        </aside>

        {/* Main */}
        <main style={{ flex: 1, minWidth: 0, width: '100%', overflowX: 'hidden' }}>
          {children}
        </main>
      </div>
    </>
  );
}

export function RecruiterLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showUserMenu, setShowUserMenu] = useState(false);

  const initials = user?.email?.[0]?.toUpperCase() || 'R';

  const navItems = [
    { path: '/recruiter/dashboard',  icon: '📊', label: 'Dashboard' },
    { path: '/recruiter/jobs',       icon: '💼', label: 'Jobs' },
    { path: '/recruiter/posts',      icon: '📢', label: 'Posts' },
    { path: '/recruiter/candidates', icon: '👥', label: 'Candidates' },
    { path: '/recruiter/profile',    icon: '🏢', label: 'Company' },
  ];

  const handleLogout = () => { logout(); navigate('/'); };

  return (
    <>
      <nav className="top-nav">
        <Link to="/recruiter/dashboard" className="nav-logo">
          TalentBridge<span className="logo-dot">.</span>
        </Link>
        <div className="nav-links">
          {navItems.map(item => (
            <Link key={item.path} to={item.path}
              className={`nav-link ${location.pathname === item.path ? 'active' : ''}`}>
              {item.label}
            </Link>
          ))}
        </div>
        <div className="nav-actions">
          <button className="btn btn-accent btn-sm" onClick={() => navigate('/recruiter/jobs?new=1')}>
            + Post job
          </button>
          <div style={{ position: 'relative' }}>
            <div className="avatar" onClick={() => setShowUserMenu(m => !m)}>{initials}</div>
            {showUserMenu && (
              <div className="card" style={{ position: 'absolute', top: 44, right: 0, minWidth: 180, zIndex: 200, padding: '8px 0', borderRadius: 'var(--radius-md)' }}>
                <div style={{ padding: '8px 16px 8px', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                  <div style={{ fontWeight: 600 }}>{user?.email}</div>
                  <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Recruiter</div>
                </div>
                <Link to="/recruiter/subscription" className="sidebar-item" style={{ padding: '10px 16px', borderRadius: 0 }} onClick={() => setShowUserMenu(false)}>
                  💎 Subscription
                </Link>
                <button onClick={handleLogout} className="sidebar-item"
                  style={{ width: '100%', padding: '10px 16px', borderRadius: 0, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}>
                  🚪 Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="app-layout">
        <aside className="sidebar">
          <div className="sidebar-section">
            <div className="sidebar-label">Recruitment</div>
            {navItems.map(item => (
              <Link key={item.path} to={item.path}
                className={`sidebar-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}>
                <span className="sidebar-icon">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
          <div className="sidebar-section">
            <div className="sidebar-label">Account</div>
            <Link to="/recruiter/subscription" className="sidebar-item">
              <span className="sidebar-icon">💎</span> Subscription
            </Link>
            <button onClick={handleLogout} className="sidebar-item"
              style={{ width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--danger)' }}>
              <span className="sidebar-icon">🚪</span> Log out
            </button>
          </div>
        </aside>
        <main style={{ flex: 1, minWidth: 0, overflowX: 'hidden', width: '100%' }}>{children}</main>
      </div>
    </>
  );
}

export function AdminLayout({ children }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const navItems = [
    { path: '/admin',             icon: '📊', label: 'Dashboard' },
    { path: '/admin/recruiters',  icon: '🏢', label: 'Recruiters' },
    { path: '/admin/seekers',     icon: '👥', label: 'Job Seekers' },
    { path: '/admin/revenue',     icon: '💰', label: 'Revenue' },
  ];

  return (
    <>
      <nav className="top-nav">
        <span className="nav-logo">TalentBridge<span className="logo-dot">.</span> Admin</span>
        <div style={{ flex: 1 }} />
        <div className="nav-actions">
          <span className="badge badge-brand">Admin Panel</span>
          <button onClick={() => { logout(); navigate('/'); }} className="btn btn-outline btn-sm">
            🚪 Log out
          </button>
        </div>
      </nav>
      <div className="app-layout">
        <aside className="sidebar">
          {navItems.map(item => (
            <Link key={item.path} to={item.path}
              className={`sidebar-item ${location.pathname === item.path ? 'active' : ''}`}>
              <span className="sidebar-icon">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </aside>
        <main>{children}</main>
      </div>
    </>
  );
}
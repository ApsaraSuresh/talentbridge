// frontend/src/pages/ResetPasswordPage.jsx
// Reads ?token=<plainToken> from the URL, lets user set a new password,
// then logs them in automatically on success.
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';

export default function ResetPasswordPage() {
  const navigate        = useNavigate();
  const [searchParams]  = useSearchParams();
  const { setUser }     = useAuth();

  const token = searchParams.get('token') || '';

  const [form, setForm]       = useState({ password: '', confirm: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone]       = useState(false);
  const [error, setError]     = useState('');

  // Password strength
  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8)           s++;
    if (/[A-Z]/.test(p))         s++;
    if (/[0-9]/.test(p))         s++;
    if (/[^A-Za-z0-9]/.test(p)) s++;
    return s;
  })();
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColor = ['', 'var(--danger)', 'var(--gold)', 'var(--accent)', 'var(--accent-dark)'];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!token)     { setError('Invalid or missing reset token. Please request a new link.'); return; }
    if (form.password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return; }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/reset-password', {
        token,
        newPassword: form.password,
      });

      // Auto-login: store token and update auth context
      if (data.token) {
        localStorage.setItem('tb_token', data.token);
        localStorage.setItem('tb_refresh', data.refreshToken);
        api.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
        setUser(data.user);
      }

      setDone(true);

      // Redirect after 2.5 s
      setTimeout(() => {
        const dest = data.user?.role === 'recruiter' ? '/recruiter/dashboard'
                   : data.user?.role === 'admin'     ? '/admin'
                   : data.user?.onboardingComplete   ? '/dashboard'
                   : '/onboarding';
        navigate(dest, { replace: true });
      }, 2500);

    } catch (err) {
      setError(err.response?.data?.message || 'Reset failed. The link may have expired — please request a new one.');
    } finally {
      setLoading(false);
    }
  };

  // Guard — no token in URL
  if (!token) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ maxWidth: 440, width: '100%' }}>
          <div className="card" style={{ padding: 32, textAlign: 'center' }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>⚠️</div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, marginBottom: 12 }}>Invalid reset link</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>
              This link is missing a reset token. Please go back and request a new password reset link.
            </p>
            <Link to="/forgot-password" className="btn btn-primary w-full" style={{ justifyContent: 'center' }}>
              Request new link
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" className="nav-logo" style={{ justifyContent: 'center', display: 'flex', marginBottom: 8 }}>
            TalentBridge<span className="logo-dot">.</span>
          </Link>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Choose a new password</div>
        </div>

        <div className="card" style={{ padding: 32 }}>

          {done ? (
            /* ─── Success state ─── */
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🎉</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, marginBottom: 12 }}>
                Password changed!
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7, marginBottom: 16 }}>
                Your password has been updated. You're now logged in — redirecting you to your dashboard.
              </p>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div className="ai-spinner" />
              </div>
            </div>
          ) : (
            /* ─── Form state ─── */
            <>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22, marginBottom: 8 }}>
                Set new password
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, marginBottom: 24 }}>
                Choose a strong password you haven't used before.
              </p>

              {error && (
                <div style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 20 }}>
                  {error}{' '}
                  {error.includes('expired') && (
                    <Link to="/forgot-password" style={{ color: 'var(--danger)', fontWeight: 600 }}>Request a new link →</Link>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* New password */}
                <div className="form-group">
                  <label className="form-label">New password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      className="form-input"
                      type={showPass ? 'text' : 'password'}
                      placeholder="Min. 8 characters"
                      value={form.password}
                      onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                      required
                      autoFocus
                      style={{ paddingRight: 44 }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(s => !s)}
                      style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: 'var(--text-muted)' }}
                    >
                      {showPass ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {/* Strength meter */}
                  {form.password && (
                    <div style={{ marginTop: 6 }}>
                      <div style={{ height: 4, background: 'var(--border)', borderRadius: 99, overflow: 'hidden' }}>
                        <div style={{ width: `${strength * 25}%`, height: '100%', background: strengthColor[strength], borderRadius: 99, transition: 'width 0.3s' }} />
                      </div>
                      <div style={{ fontSize: 12, color: strengthColor[strength], marginTop: 4 }}>
                        {strengthLabel[strength]}
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm password */}
                <div className="form-group">
                  <label className="form-label">Confirm new password</label>
                  <input
                    className="form-input"
                    type={showPass ? 'text' : 'password'}
                    placeholder="Repeat password"
                    value={form.confirm}
                    onChange={e => setForm(f => ({ ...f, confirm: e.target.value }))}
                    required
                    style={{
                      borderColor: form.confirm && form.password !== form.confirm
                        ? 'var(--danger)'
                        : undefined,
                    }}
                  />
                  {form.confirm && form.password !== form.confirm && (
                    <div style={{ fontSize: 12, color: 'var(--danger)', marginTop: 4 }}>Passwords don't match</div>
                  )}
                  {form.confirm && form.password === form.confirm && form.password.length >= 8 && (
                    <div style={{ fontSize: 12, color: 'var(--accent-dark)', marginTop: 4 }}>✓ Passwords match</div>
                  )}
                </div>

                <button
                  className="btn btn-accent w-full btn-lg"
                  type="submit"
                  disabled={loading || form.password !== form.confirm || form.password.length < 8}
                >
                  {loading
                    ? <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Resetting...</>
                    : '🔑 Reset password'}
                </button>
              </form>

              <hr className="section-divider" />
              <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                <Link to="/login" style={{ color: 'var(--accent-dark)', textDecoration: 'none' }}>← Back to login</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

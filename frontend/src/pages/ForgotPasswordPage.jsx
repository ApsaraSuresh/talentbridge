// frontend/src/pages/ForgotPasswordPage.jsx
import { useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';

export default function ForgotPasswordPage() {
  const [email, setEmail]       = useState('');
  const [loading, setLoading]   = useState(false);
  const [sent, setSent]         = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) { setError('Please enter your email address.'); return; }
    setLoading(true);
    setError('');
    try {
      await api.post('/auth/forgot-password', { email });
      setSent(true);  // always show success — server never reveals if email exists
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--surface)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 440 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Link to="/" className="nav-logo" style={{ justifyContent: 'center', display: 'flex', marginBottom: 8 }}>
            TalentBridge<span className="logo-dot">.</span>
          </Link>
          <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>Password reset</div>
        </div>

        <div className="card" style={{ padding: 32 }}>

          {sent ? (
            /* ─── Success state ─── */
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>📧</div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 20, marginBottom: 12 }}>
                Check your inbox
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7, marginBottom: 24 }}>
                If <strong>{email}</strong> is registered, we've sent a password reset link.
                The link expires in <strong>10 minutes</strong>.
              </p>
              <div style={{ background: 'var(--surface)', borderRadius: 'var(--radius-md)', padding: '12px 16px', fontSize: 13, color: 'var(--text-muted)', marginBottom: 24 }}>
                Didn't receive it? Check your spam folder, or{' '}
                <button
                  onClick={() => setSent(false)}
                  style={{ background: 'none', border: 'none', color: 'var(--accent-dark)', cursor: 'pointer', fontWeight: 600, padding: 0, fontSize: 13 }}
                >
                  try again
                </button>.
              </div>
              <Link to="/login" className="btn btn-primary w-full" style={{ justifyContent: 'center' }}>
                Back to login
              </Link>
            </div>
          ) : (
            /* ─── Form state ─── */
            <>
              <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 22, marginBottom: 8 }}>
                Forgot your password?
              </h2>
              <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, marginBottom: 24 }}>
                Enter your registered email and we'll send you a secure reset link.
              </p>

              {error && (
                <div style={{ background: 'var(--danger-light)', border: '1px solid var(--danger)', borderRadius: 'var(--radius-md)', padding: '10px 14px', color: 'var(--danger)', fontSize: 13, marginBottom: 20 }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="form-group">
                  <label className="form-label">Email address</label>
                  <input
                    className="form-input"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <button className="btn btn-primary w-full btn-lg" type="submit" disabled={loading}>
                  {loading
                    ? <><div className="ai-spinner" style={{ width: 16, height: 16, borderWidth: 2 }} /> Sending link...</>
                    : '📧 Send reset link'}
                </button>
              </form>

              <hr className="section-divider" />
              <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--text-muted)' }}>
                Remembered it?{' '}
                <Link to="/login" style={{ color: 'var(--accent-dark)', fontWeight: 600, textDecoration: 'none' }}>Sign in</Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// frontend/src/pages/NotFoundPage.jsx
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div style={{
      minHeight: '100vh', background: 'var(--brand)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexDirection: 'column', textAlign: 'center', padding: 24,
    }}>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(80px, 20vw, 160px)', fontWeight: 800, color: 'var(--accent)', lineHeight: 1, marginBottom: 16 }}>
        404
      </div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: 28, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
        Page not found
      </div>
      <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: 16, marginBottom: 40, maxWidth: 400 }}>
        The page you're looking for doesn't exist or has been moved.
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <Link to="/" style={{ background: 'var(--accent)', color: '#fff', padding: '12px 28px', borderRadius: 10, textDecoration: 'none', fontWeight: 600, fontFamily: 'var(--font-body)' }}>
          Go home
        </Link>
        <button onClick={() => window.history.back()} style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', padding: '12px 28px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.2)', cursor: 'pointer', fontWeight: 600, fontFamily: 'var(--font-body)' }}>
          Go back
        </button>
      </div>
    </div>
  );
}
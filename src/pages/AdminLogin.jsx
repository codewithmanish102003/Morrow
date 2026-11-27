import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ShieldCheck, ArrowRight, ArrowLeft } from 'lucide-react';

export default function AdminLogin() {
  const { adminUser, adminSignIn } = useStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (adminUser) {
      navigate('/admin', { replace: true });
    }
  }, [adminUser, navigate]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const res = adminSignIn(email, password);
      setLoading(false);
      if (res.success) {
        navigate('/admin');
      }
    }, 350);
  };

  const handleQuickDemo = () => {
    setEmail('admin@morrow.com');
    setPassword('admin123');
  };

  return (
    <div className="admin-login-wrapper">
      {/* Top minimal bar */}
      <header className="admin-login-header">
        <Link to="/" className="wordmark">
          MORROW <span>✳</span>
        </Link>
        <Link
          to="/"
          className="text-xs uppercase tracking-widest text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 transition-colors"
        >
          <ArrowLeft size={13} /> Back to Storefront
        </Link>
      </header>

      {/* Main Login Card */}
      <main style={{ padding: '60px 20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="admin-login-card">
          <div style={{ textAlign: 'center', marginBottom: '28px' }}>
            <div className="admin-login-icon">
              <ShieldCheck size={22} />
            </div>
            <span className="eyebrow" style={{ display: 'block' }}>
              MANAGEMENT CONSOLE
            </span>
            <h1 className="admin-login-title">
              Studio Sign In<span className="period">.</span>
            </h1>
            <p style={{ color: 'var(--muted-foreground)', fontSize: '13px', lineHeight: '1.6', marginTop: '6px' }}>
              Restricted portal for Morrow studio directors, dispatches, and inventory control.
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="admin-field">
              <label>DIRECTOR EMAIL</label>
              <input
                type="email"
                required
                placeholder="admin@morrow.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="admin-field">
              <label>PASSWORD</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="admin-login-btn"
            >
              {loading ? 'Authenticating...' : 'Enter Studio Console'} <ArrowRight size={14} />
            </button>
          </form>

          {/* Quick Demo Fill Button */}
          <div className="admin-demo-box">
            <span style={{ fontSize: '10px', fontWeight: '700', letterSpacing: '1.5px', textTransform: 'uppercase', color: 'var(--muted-foreground)', display: 'block', marginBottom: '8px' }}>
              DEMO CREDENTIALS
            </span>
            <button
              type="button"
              onClick={handleQuickDemo}
              className="admin-demo-btn"
            >
              Autofill: admin@morrow.com / admin123
            </button>
          </div>
        </div>
      </main>

      {/* Footer minimal tag */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '18px 20px', textAlign: 'center', fontSize: '11px', letterSpacing: '1px', textTransform: 'uppercase', color: 'var(--muted-foreground)' }}>
        © 2026 MORROW STUDIO MANAGEMENT · RESTRICTED ACCESS
      </footer>
    </div>
  );
}

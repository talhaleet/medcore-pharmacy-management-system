import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';
import SiteFooter from '../components/SiteFooter';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const fillDemo = (eVal, pVal) => {
    setEmail(eVal);
    setPassword(pVal);
  };

  return (
    <div className="min-vh-100 d-flex flex-column auth-page">
      <PublicNavbar />
      <main className="container flex-grow-1 d-flex align-items-center justify-content-center py-5 auth-content">
        <div className="clean-card auth-card p-4 p-md-5 w-100" style={{ maxWidth: 430 }}>
          <div className="text-center mb-4">
            <h3 className="fw-bold mb-1">Sign In</h3>
            <p className="text-secondary small mb-0">Access your MedCore Pharmacy workspace</p>
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-medium">Email Address</label>
              <input
                type="email"
                className="form-control"
                placeholder="name@pharmacy.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="mb-2">
              <label className="form-label small fw-medium">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <div className="text-end mb-3">
              <Link to="/forgot-password" className="small text-brand text-decoration-none">
                Forgot password?
              </Link>
            </div>
            <button type="submit" className="btn btn-brand w-100 py-2 rounded-3" disabled={busy}>
              {busy ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-4 pt-3 border-top">
            <div className="text-muted small text-center mb-2">Quick Demo Fill</div>
            <div className="d-flex gap-2 justify-content-center">
              <button type="button" className="btn btn-light btn-sm border" onClick={() => fillDemo('admin@pharmacy.com', 'admin123')}>
                Admin
              </button>
              <button type="button" className="btn btn-light btn-sm border" onClick={() => fillDemo('pharmacist@pharmacy.com', 'pharma123')}>
                Pharmacist
              </button>
              <button type="button" className="btn btn-light btn-sm border" onClick={() => fillDemo('cashier@pharmacy.com', 'cashier123')}>
                Cashier
              </button>
            </div>
          </div>

          <p className="text-center small text-secondary mt-4 mb-0">
            New here? <Link to="/signup" className="text-brand fw-medium text-decoration-none">Create an account</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';
import SiteFooter from '../components/SiteFooter';
import { useAuth } from '../context/AuthContext';

export default function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'Pharmacist',
    password: '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup(form);
      navigate('/app/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column auth-page">
      <PublicNavbar />
      <main className="container flex-grow-1 d-flex align-items-center justify-content-center py-5 auth-content">
        <div className="clean-card auth-card p-4 p-md-5 w-100" style={{ maxWidth: 460 }}>
          <div className="text-center mb-4">
            <h3 className="fw-bold mb-1">Create Account</h3>
            <p className="text-secondary small mb-0">Join your pharmacy team on MedCore</p>
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label small fw-medium">Full Name</label>
              <input
                type="text"
                className="form-control"
                placeholder="e.g. Muhammad Talha"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                required
              />
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Email Address</label>
              <input
                type="email"
                className="form-control"
                placeholder="name@pharmacy.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="row g-2 mb-3">
              <div className="col-6">
                <label className="form-label small fw-medium">Role</label>
                <select
                  className="form-select"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="Pharmacist">Pharmacist</option>
                  <option value="Cashier">Cashier</option>
                  <option value="Administrator">Administrator</option>
                </select>
              </div>
              <div className="col-6">
                <label className="form-label small fw-medium">Phone</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="0300-0000000"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="form-label small fw-medium">Password</label>
              <input
                type="password"
                className="form-control"
                placeholder="At least 6 characters"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                minLength={6}
                required
              />
            </div>
            <button type="submit" className="btn btn-brand w-100 py-2 rounded-3" disabled={busy}>
              {busy ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center small text-secondary mt-4 mb-0">
            Already have an account? <Link to="/login" className="text-brand fw-medium text-decoration-none">Sign In</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

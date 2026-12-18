import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';
import SiteFooter from '../components/SiteFooter';
import { apiRequest } from '../api';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const sendOtp = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setMsg(res.message);
      setStep(2);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const resetPwd = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, otp_code: otp, new_password: newPassword }),
      });
      setMsg(res.message);
      setStep(3);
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
        <div className="clean-card auth-card p-4 p-md-5 w-100" style={{ maxWidth: 430 }}>
          <div className="text-center mb-4">
            <h3 className="fw-bold mb-1">Reset Password</h3>
            <p className="text-secondary small mb-0">
              {step === 1 && 'Enter your email to receive a 6-digit verification code.'}
              {step === 2 && 'Enter the 6-digit code sent to your email.'}
              {step === 3 && 'Your password has been updated.'}
            </p>
          </div>

          {error && <div className="alert alert-danger py-2 small">{error}</div>}
          {msg && <div className="alert alert-success py-2 small">{msg}</div>}

          {step === 1 && (
            <form onSubmit={sendOtp}>
              <div className="mb-3">
                <label className="form-label small fw-medium">Account Email</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="name@pharmacy.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-brand w-100 py-2 rounded-3" disabled={busy}>
                {busy ? 'Sending code...' : 'Send Verification Code'}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={resetPwd}>
              <div className="mb-3">
                <label className="form-label small fw-medium">6-Digit Code</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="123456"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>
              <div className="mb-3">
                <label className="form-label small fw-medium">New Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
              <button type="submit" className="btn btn-brand w-100 py-2 rounded-3" disabled={busy}>
                {busy ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}

          {step === 3 && (
            <Link to="/login" className="btn btn-brand w-100 py-2 rounded-3">
              Go to Sign In
            </Link>
          )}

          <p className="text-center small text-secondary mt-4 mb-0">
            <Link to="/login" className="text-brand text-decoration-none">Back to Sign In</Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

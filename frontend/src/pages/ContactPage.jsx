import React, { useState } from 'react';
import PublicNavbar from '../components/PublicNavbar';
import SiteFooter from '../components/SiteFooter';
import { apiRequest } from '../api';

export default function ContactPage() {
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMsg('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setMsg(res.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      <PublicNavbar />
      <main className="container py-5 flex-grow-1">
        <div className="row g-4 justify-content-center">
          <div className="col-lg-4">
            <div className="clean-card p-4 h-100">
              <h4 className="fw-bold mb-2">Contact Us</h4>
              <p className="text-secondary small mb-4">
                Have a question about inventory setup, supplier orders, or support? Send us a message.
              </p>
              <div className="d-flex align-items-center gap-3 mb-3 small">
                <i className="bi bi-envelope text-brand fs-5"></i>
                <span>talhaleet@gmail.com</span>
              </div>
              <div className="d-flex align-items-center gap-3 mb-3 small">
                <i className="bi bi-clock text-brand fs-5"></i>
                <span>Mon – Sun: 9:00 AM – 9:00 PM</span>
              </div>
              <div className="d-flex align-items-center gap-3 small">
                <i className="bi bi-geo-alt text-brand fs-5"></i>
                <span>Department of Software Engineering, PUCIT, Lahore</span>
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="clean-card p-4 p-md-5">
              <h5 className="fw-bold mb-3">Send a Message</h5>
              {error && <div className="alert alert-danger py-2 small">{error}</div>}
              {msg && <div className="alert alert-success py-2 small">{msg}</div>}

              <form onSubmit={handleSubmit}>
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label small fw-medium">Your Name</label>
                    <input
                      type="text"
                      className="form-control"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label small fw-medium">Email</label>
                    <input
                      type="email"
                      className="form-control"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-medium">Subject</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="form-label small fw-medium">Message</label>
                  <textarea
                    rows="4"
                    className="form-control"
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    required
                  ></textarea>
                </div>
                <button type="submit" className="btn btn-brand px-4 py-2 rounded-3" disabled={busy}>
                  {busy ? 'Sending...' : 'Send Message'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

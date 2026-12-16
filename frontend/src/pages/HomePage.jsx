import React from 'react';
import { Link } from 'react-router-dom';
import PublicNavbar from '../components/PublicNavbar';

const modules = [
  { icon: 'bi-search', title: 'Stock & Expiry (FEFO)', desc: 'Verify batch stock, check earliest valid expiry, and offer generic alternatives.' },
  { icon: 'bi-receipt-cutoff', title: 'Fast POS Billing', desc: 'Calculate totals, discounts, and taxes with Cash, Card, or QR checkout.' },
  { icon: 'bi-bell', title: 'Smart Alerts', desc: 'Auto-flag low-stock items and near-expiry batches before losses occur.' },
  { icon: 'bi-truck', title: 'Supplier Orders', desc: 'Create purchase orders, track deliveries, inspect batches, and log claims.' },
  { icon: 'bi-file-earmark-bar-graph', title: 'Business Reports', desc: 'Generate sales, purchase, inventory, and expiry reports with 1-click CSV export.' },
];

export default function HomePage() {
  return (
    <div className="min-vh-100 d-flex flex-column bg-white">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="py-5" style={{ background: 'linear-gradient(180deg, #f0fdfa 0%, #ffffff 100%)' }}>
        <div className="container py-lg-4">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <span className="badge bg-white text-brand border px-3 py-2 rounded-pill mb-3">
                Retail Pharmacy Operations Platform
              </span>
              <h1 className="display-5 fw-bold text-dark mb-3">
                Safe Dispensing. Fast Billing. Smart Inventory.
              </h1>
              <p className="lead text-secondary mb-4" style={{ fontSize: '1.08rem' }}>
                One clean workspace for pharmacists, cashiers, and pharmacy owners to manage
                FEFO batch expiry, POS checkout, low-stock alerts, supplier orders, and daily reports.
              </p>
              <div className="d-flex flex-wrap gap-3">
                <Link to="/signup" className="btn btn-brand btn-lg px-4 rounded-3">
                  Get Started Free
                </Link>
                <Link to="/login" className="btn btn-outline-brand btn-lg px-4 rounded-3">
                  Sign In
                </Link>
              </div>
            </div>
            <div className="col-lg-6">
              <img
                src="/images/hero-pharmacy.jpg"
                alt="Modern retail pharmacy counter"
                className="hero-img"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section className="py-5 bg-white">
        <div className="container">
          <div className="text-center mb-5">
            <h2 className="fw-bold">Everything Your Pharmacy Needs</h2>
            <p className="text-secondary mb-0">Five connected workflows designed for speed and clinical accuracy.</p>
          </div>
          <div className="row g-4 justify-content-center">
            {modules.map((m, idx) => (
              <div key={idx} className="col-md-6 col-lg-4">
                <div className="clean-card p-4 h-100">
                  <div
                    className="d-inline-flex align-items-center justify-content-center rounded-3 bg-brand-soft text-brand mb-3"
                    style={{ width: 44, height: 44, fontSize: '1.25rem' }}
                  >
                    <i className={`bi ${m.icon}`}></i>
                  </div>
                  <h5 className="fw-semibold mb-2">{m.title}</h5>
                  <p className="text-secondary small mb-0">{m.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Inventory Showcase */}
      <section className="py-5 border-top" style={{ backgroundColor: '#f8fafc' }}>
        <div className="container">
          <div className="row align-items-center g-5">
            <div className="col-lg-6">
              <img
                src="/images/pharmacy-inventory.jpg"
                alt="Organized pharmacy medicine inventory"
                className="hero-img"
                style={{ height: 340 }}
              />
            </div>
            <div className="col-lg-6">
              <h2 className="fw-bold mb-3">Zero Expired Dispensing. Zero Stock-Out Surprises.</h2>
              <p className="text-secondary mb-4">
                Every medicine batch is automatically sorted by earliest valid expiry date (FEFO).
                Expired packs are quarantined in one click, and low-stock medicines trigger instant
                supplier purchase orders.
              </p>
              <Link to="/contact" className="btn btn-outline-brand px-4 rounded-3">
                Contact Support
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-4 bg-white border-top mt-auto">
        <div className="container d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 small text-secondary">
          <div>© {new Date().getFullYear()} MedCore Pharmacy Management System.</div>
          <div className="d-flex gap-3">
            <Link to="/login" className="text-decoration-none text-secondary">Sign In</Link>
            <Link to="/signup" className="text-decoration-none text-secondary">Sign Up</Link>
            <Link to="/contact" className="text-decoration-none text-secondary">Contact Us</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

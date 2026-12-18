import React from 'react';
import { Link } from 'react-router-dom';

const productLinks = [
  ['Dashboard', '/login'],
  ['Stock & expiry', '/login'],
  ['Sales & billing', '/login'],
  ['Reports', '/login'],
];

export default function SiteFooter() {
  return (
    <footer className="site-footer mt-auto">
      <div className="container py-5">
        <div className="row g-4 g-lg-5">
          <div className="col-lg-5">
            <Link className="footer-brand" to="/">
              <span className="footer-mark"><i className="bi bi-capsule-pill" aria-hidden="true" /></span>
              <span>MedCore <small>PHARMACY OPERATIONS</small></span>
            </Link>
            <p className="footer-copy mt-3 mb-0">A clearer, more dependable way to manage everyday pharmacy operations—from stock and expiry to checkout and reporting.</p>
          </div>
          <div className="col-6 col-lg-2">
            <h2 className="footer-heading">Platform</h2>
            <ul className="footer-links">
              {productLinks.map(([label, to]) => <li key={label}><Link to={to}>{label}</Link></li>)}
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h2 className="footer-heading">Explore</h2>
            <ul className="footer-links">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/signup">Create account</Link></li>
              <li><Link to="/login">Sign in</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>
          <div className="col-lg-3">
            <h2 className="footer-heading">Need a hand?</h2>
            <p className="footer-copy mb-2">Our team can help with setup and day-to-day questions.</p>
            <a className="footer-contact" href="mailto:talhaleet@gmail.com"><i className="bi bi-envelope me-2" aria-hidden="true" />talhaleet@gmail.com</a>
            <div className="footer-copy mt-2"><i className="bi bi-clock me-2" aria-hidden="true" />Daily, 9:00 AM – 9:00 PM</div>
          </div>
        </div>
        <div className="footer-bottom mt-5 pt-4 d-flex flex-column flex-md-row justify-content-between gap-2">
          <span>© {new Date().getFullYear()} MedCore Pharmacy Management System</span>
          <span>Designed for simpler, safer pharmacy workflows.</span>
        </div>
      </div>
    </footer>
  );
}

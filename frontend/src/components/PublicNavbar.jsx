import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function PublicNavbar() {
  const { user } = useAuth();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  return (
    <nav className="navbar navbar-expand-lg bg-white border-bottom sticky-top py-3">
      <div className="container">
        <Link className="navbar-brand fw-bold d-flex align-items-center gap-2 text-dark" to="/">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style={{ width: 34, height: 34, backgroundColor: '#087f73' }}
          >
            <i className="bi bi-capsule-pill"></i>
          </span>
          <span>MedCore Pharmacy</span>
        </Link>

        <button
          className="navbar-toggler border-0"
          type="button"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="public-navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div id="public-navigation" className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-3 mt-3 mt-lg-0">
            <li className="nav-item">
              <Link
                className={`nav-link fw-medium ${location.pathname === '/' ? 'text-brand' : 'text-secondary'}`}
                to="/"
                onClick={() => setOpen(false)}
              >
                Home
              </Link>
            </li>
            <li className="nav-item">
              <Link
                className={`nav-link fw-medium ${location.pathname === '/contact' ? 'text-brand' : 'text-secondary'}`}
                to="/contact"
                onClick={() => setOpen(false)}
              >
                Contact Us
              </Link>
            </li>
            {user ? (
              <li className="nav-item ms-lg-2">
                <Link className="btn btn-brand px-4 rounded-3" to="/app/dashboard" onClick={() => setOpen(false)}>
                  Open Dashboard
                </Link>
              </li>
            ) : (
              <>
                <li className="nav-item ms-lg-2">
                  <Link className="btn btn-outline-brand px-3 rounded-3" to="/login" onClick={() => setOpen(false)}>
                    Sign In
                  </Link>
                </li>
                <li className="nav-item">
                  <Link className="btn btn-brand px-4 rounded-3" to="/signup" onClick={() => setOpen(false)}>
                    Get Started
                  </Link>
                </li>
              </>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}

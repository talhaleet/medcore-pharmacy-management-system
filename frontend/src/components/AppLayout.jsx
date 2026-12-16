import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = [
  { to: '/app/dashboard', icon: 'bi-grid-1x2', label: 'Dashboard' },
  { to: '/app/stock', icon: 'bi-box-seam', label: 'Stock & Expiry (SP1)' },
  { to: '/app/billing', icon: 'bi-receipt', label: 'Sales & Billing (SP2)' },
  { to: '/app/monitoring', icon: 'bi-bell', label: 'Alerts & Monitor (SP3)' },
  { to: '/app/purchases', icon: 'bi-truck', label: 'Purchases & PO (SP4)' },
  { to: '/app/reports', icon: 'bi-bar-chart-line', label: 'Reports (SP5)' },
];

export default function AppLayout() {
  const { user, logout, posCart } = useAuth();
  const navigate = useNavigate();
  const [mobileMenu, setMobileMenu] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="app-sidebar p-3 no-print">
        <div className="d-flex align-items-center gap-2 px-2 pb-3 mb-3 border-bottom">
          <span
            className="d-inline-flex align-items-center justify-content-center rounded-3 text-white"
            style={{ width: 32, height: 32, backgroundColor: '#0f766e' }}
          >
            <i className="bi bi-capsule-pill"></i>
          </span>
          <div>
            <div className="fw-bold lh-1">MedCore</div>
            <small className="text-muted" style={{ fontSize: '0.75rem' }}>Pharmacy System</small>
          </div>
        </div>

        <nav className="d-flex flex-column gap-1 flex-grow-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <i className={`bi ${item.icon}`}></i>
              <span className="flex-grow-1">{item.label}</span>
              {item.to === '/app/billing' && posCart.length > 0 && (
                <span className="badge rounded-pill text-bg-success">{posCart.length}</span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="pt-3 mt-3 border-top">
          <div className="px-2 mb-2">
            <div className="fw-semibold small text-truncate">{user?.full_name}</div>
            <div className="text-muted" style={{ fontSize: '0.76rem' }}>{user?.role}</div>
          </div>
          <button onClick={handleLogout} className="btn btn-outline-secondary btn-sm w-100 rounded-3">
            <i className="bi bi-box-arrow-right me-1"></i> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="app-main">
        {/* Topbar (mobile menu toggle + quick user badge) */}
        <header className="bg-white border-bottom px-3 px-lg-4 py-2 d-flex align-items-center justify-content-between no-print">
          <div className="d-flex align-items-center gap-2">
            <button
              className="btn btn-light border d-lg-none"
              onClick={() => setMobileMenu(!mobileMenu)}
              aria-label="Menu"
            >
              <i className="bi bi-list fs-5"></i>
            </button>
            <span className="fw-semibold d-lg-none">MedCore Pharmacy</span>
          </div>
          <div className="d-flex align-items-center gap-3">
            <span className="badge bg-brand-soft text-brand border px-3 py-2 rounded-pill">
              {user?.role}
            </span>
            <button onClick={handleLogout} className="btn btn-sm btn-outline-secondary d-lg-none">
              Sign Out
            </button>
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileMenu && (
          <div className="bg-white border-bottom p-3 d-lg-none no-print">
            <div className="d-flex flex-column gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenu(false)}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                >
                  <i className={`bi ${item.icon}`}></i>
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        )}

        <main className="p-3 p-lg-4 flex-grow-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

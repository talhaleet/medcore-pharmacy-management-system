import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/dashboard')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) {
    return (
      <div className="dashboard-loading" role="status" aria-live="polite" aria-label="Loading dashboard data">
        <span className="text-secondary small">Loading your pharmacy overview…</span>
        <div className="row g-3" aria-hidden="true">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="col-6 col-md-4 col-xl-2"><div className="loading-skeleton" /></div>
          ))}
        </div>
        <div className="loading-skeleton" style={{ minHeight: 240 }} aria-hidden="true" />
      </div>
    );
  }

  const { kpis, recent_sales } = data;
  const cards = [
    { label: 'Total Medicines', val: kpis.total_medicines, icon: 'bi-capsule', link: '/app/stock', color: 'text-brand' },
    { label: 'Total Sales (PKR)', val: `PKR ${kpis.total_revenue_pkr.toLocaleString()}`, icon: 'bi-cash-coin', link: '/app/billing', color: 'text-success' },
    { label: 'Low Stock Alerts', val: kpis.low_stock_alerts, icon: 'bi-exclamation-triangle', link: '/app/monitoring', color: 'text-warning' },
    { label: 'Expired on Shelf', val: kpis.expired_on_shelf, icon: 'bi-shield-x', link: '/app/monitoring', color: 'text-danger' },
    { label: 'Near Expiry (60d)', val: kpis.near_expiry_60d, icon: 'bi-clock-history', link: '/app/monitoring', color: 'text-warning' },
    { label: 'Active Supplier POs', val: kpis.active_purchase_orders, icon: 'bi-truck', link: '/app/purchases', color: 'text-primary' },
  ];

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div>
          <h4 className="fw-bold mb-0">Dashboard</h4>
          <small className="text-secondary">Live pharmacy overview across all workflows</small>
        </div>
        <div className="d-flex gap-2">
          <Link to="/app/stock" className="btn btn-outline-brand btn-sm px-3 rounded-3">
            <i className="bi bi-search me-1"></i> Check Stock
          </Link>
          <Link to="/app/billing" className="btn btn-brand btn-sm px-3 rounded-3">
            <i className="bi bi-plus-lg me-1"></i> New Sale
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="row g-3 mb-4">
        {cards.map((c, i) => (
          <div key={i} className="col-6 col-md-4 col-xl-2">
            <Link to={c.link} className="text-decoration-none text-dark">
              <div className="clean-card p-3 h-100">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <small className="text-secondary fw-medium">{c.label}</small>
                  <i className={`bi ${c.icon} ${c.color}`}></i>
                </div>
                <div className="fs-5 fw-bold">{c.val}</div>
              </div>
            </Link>
          </div>
        ))}
      </div>

      {/* Recent Sales */}
      <div className="clean-card p-3 p-md-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h6 className="fw-bold mb-0">Recent Sales</h6>
          <Link to="/app/reports" className="small text-brand text-decoration-none">View Reports →</Link>
        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>Invoice</th>
                <th>Customer</th>
                <th>Payment</th>
                <th>Total (PKR)</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recent_sales.length === 0 ? (
                <tr><td colSpan="5" className="text-center text-secondary py-3">No sales recorded yet.</td></tr>
              ) : (
                recent_sales.map((s) => (
                  <tr key={s.id}>
                    <td className="fw-semibold">{s.invoice_number}</td>
                    <td>{s.customer_name}</td>
                    <td><span className="badge text-bg-light border">{s.payment_method}</span></td>
                    <td className="fw-semibold">PKR {s.total_amount.toLocaleString()}</td>
                    <td className="text-secondary">{new Date(s.created_at).toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

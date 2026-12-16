import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';

export default function MonitoringPage() {
  const navigate = useNavigate();
  const [data, setData] = useState({ low_stock: [], expiry_alerts: [] });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const res = await apiRequest('/api/monitoring');
      setData(res);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { load(); }, []);

  const quarantine = async (batchId) => {
    setMsg(''); setError('');
    try {
      const res = await apiRequest(`/api/batches/${batchId}/quarantine`, { method: 'PATCH' });
      setMsg(res.message);
      load();
    } catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="mb-3">
        <h4 className="fw-bold mb-0">Low Stock & Near-Expiry Monitor (SP3)</h4>
        <small className="text-secondary">Automated dual-lane alerts for expired batches and reorder thresholds</small>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      <div className="row g-3">
        {/* Expiry Alerts */}
        <div className="col-lg-6">
          <div className="clean-card p-3 h-100">
            <h6 className="fw-bold mb-3">
              <i className="bi bi-calendar-x text-danger me-2"></i>
              Expiry Watchlist ({data.expiry_alerts.length})
            </h6>
            <div className="table-responsive">
              <table className="table table-sm align-middle small mb-0">
                <thead className="table-light">
                  <tr><th>Medicine / Batch</th><th>Qty</th><th>Expiry</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {data.expiry_alerts.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary py-3">No expired or near-expiry batches.</td></tr>
                  ) : (
                    data.expiry_alerts.map((a) => (
                      <tr key={a.batch_id}>
                        <td>
                          <div className="fw-semibold">{a.medicine_name}</div>
                          <small className="text-secondary">{a.batch_number}</small>
                        </td>
                        <td>{a.quantity}</td>
                        <td>{a.expiry_date}</td>
                        <td>
                          <span className={`badge ${a.days_left < 0 ? 'text-bg-danger' : 'text-bg-warning'}`}>
                            {a.severity}
                          </span>
                        </td>
                        <td className="text-end">
                          <button className="btn btn-outline-danger btn-sm py-0" onClick={() => quarantine(a.batch_id)}>
                            Quarantine
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Low-Stock Alerts */}
        <div className="col-lg-6">
          <div className="clean-card p-3 h-100">
            <h6 className="fw-bold mb-3">
              <i className="bi bi-exclamation-triangle text-warning me-2"></i>
              Low Stock Alerts ({data.low_stock.length})
            </h6>
            <div className="table-responsive">
              <table className="table table-sm align-middle small mb-0">
                <thead className="table-light">
                  <tr><th>Medicine</th><th>Current</th><th>Threshold</th><th>Suggested PO</th><th></th></tr>
                </thead>
                <tbody>
                  {data.low_stock.length === 0 ? (
                    <tr><td colSpan="5" className="text-center text-secondary py-3">All medicines are above reorder limits.</td></tr>
                  ) : (
                    data.low_stock.map((ls) => (
                      <tr key={ls.medicine_id}>
                        <td>
                          <div className="fw-semibold">{ls.name}</div>
                          <small className="text-secondary">{ls.sku}</small>
                        </td>
                        <td><span className="badge text-bg-danger">{ls.current_qty}</span></td>
                        <td>{ls.reorder_threshold}</td>
                        <td>{ls.suggested_order_qty} pcs</td>
                        <td className="text-end">
                          <button className="btn btn-brand btn-sm py-0" onClick={() => navigate('/app/purchases')}>
                            Restock →
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

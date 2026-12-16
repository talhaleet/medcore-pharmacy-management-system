import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function PurchasesPage() {
  const [pos, setPos] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [meds, setMeds] = useState([]);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [showPOForm, setShowPOForm] = useState(false);
  const [poForm, setPoForm] = useState({
    supplier_id: '', medicine_id: '', quantity: 50, unit_cost: '', expected_date: '', notes: '',
  });

  const loadAll = async () => {
    try {
      const [pRes, sRes, mRes] = await Promise.all([
        apiRequest('/api/purchase-orders'),
        apiRequest('/api/suppliers'),
        apiRequest('/api/medicines'),
      ]);
      setPos(pRes);
      setSuppliers(sRes);
      setMeds(mRes);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { loadAll(); }, []);

  const createPO = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      const res = await apiRequest('/api/purchase-orders', {
        method: 'POST',
        body: JSON.stringify({
          supplier_id: parseInt(poForm.supplier_id, 10),
          medicine_id: parseInt(poForm.medicine_id, 10),
          quantity: parseInt(poForm.quantity, 10),
          unit_cost: parseFloat(poForm.unit_cost),
          expected_date: poForm.expected_date,
          notes: poForm.notes,
        }),
      });
      setMsg(res.message);
      setShowPOForm(false);
      loadAll();
    } catch (e) { setError(e.message); }
  };

  const receivePO = async (poId, valid) => {
    setError(''); setMsg('');
    try {
      const res = await apiRequest(`/api/purchase-orders/${poId}/receive`, {
        method: 'PATCH',
        body: JSON.stringify({ valid }),
      });
      setMsg(res.message);
      loadAll();
    } catch (e) { setError(e.message); }
  };

  const followUp = async (poId) => {
    setError(''); setMsg('');
    try {
      const res = await apiRequest(`/api/purchase-orders/${poId}/followup`, { method: 'PATCH' });
      setMsg(res.message);
      loadAll();
    } catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="fw-bold mb-0">Purchase & Supplier Orders (SP4)</h4>
          <small className="text-secondary">Issue POs, track overdue deliveries, inspect batches, and log defective claims</small>
        </div>
        <button className="btn btn-brand btn-sm rounded-3" onClick={() => setShowPOForm(!showPOForm)}>
          <i className="bi bi-plus-lg me-1"></i> Create Purchase Order
        </button>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      {showPOForm && (
        <form onSubmit={createPO} className="clean-card p-3 p-md-4 mb-3">
          <h6 className="fw-bold mb-3">New Supplier Purchase Order</h6>
          <div className="row g-2">
            <div className="col-md-3">
              <select className="form-select form-select-sm" value={poForm.supplier_id} onChange={(e) => setPoForm({ ...poForm, supplier_id: e.target.value })} required>
                <option value="">Select Supplier</option>
                {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="col-md-3">
              <select
                className="form-select form-select-sm"
                value={poForm.medicine_id}
                onChange={(e) => {
                  const m = meds.find((x) => x.id === parseInt(e.target.value, 10));
                  setPoForm({ ...poForm, medicine_id: e.target.value, unit_cost: m ? m.purchase_price : '' });
                }}
                required
              >
                <option value="">Select Medicine</option>
                {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div className="col-md-2">
              <input type="number" className="form-control form-control-sm" placeholder="Qty" value={poForm.quantity} onChange={(e) => setPoForm({ ...poForm, quantity: e.target.value })} required />
            </div>
            <div className="col-md-2">
              <input type="number" step="0.01" className="form-control form-control-sm" placeholder="Unit Cost" value={poForm.unit_cost} onChange={(e) => setPoForm({ ...poForm, unit_cost: e.target.value })} required />
            </div>
            <div className="col-md-2">
              <input type="date" className="form-control form-control-sm" value={poForm.expected_date} onChange={(e) => setPoForm({ ...poForm, expected_date: e.target.value })} required />
            </div>
            <div className="col-md-8">
              <input className="form-control form-control-sm" placeholder="Notes (optional)" value={poForm.notes} onChange={(e) => setPoForm({ ...poForm, notes: e.target.value })} />
            </div>
            <div className="col-md-4 d-flex gap-2">
              <button type="submit" className="btn btn-brand btn-sm flex-grow-1">Send PO</button>
              <button type="button" className="btn btn-light btn-sm border" onClick={() => setShowPOForm(false)}>Cancel</button>
            </div>
          </div>
        </form>
      )}

      {/* Purchase Orders Table */}
      <div className="clean-card p-3 mb-4">
        <h6 className="fw-bold mb-3">Purchase Orders</h6>
        <div className="table-responsive">
          <table className="table table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr>
                <th>PO #</th>
                <th>Supplier</th>
                <th>Medicine</th>
                <th>Qty / Total</th>
                <th>Expected</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {pos.map((p) => (
                <tr key={p.id}>
                  <td className="fw-semibold">{p.po_number}</td>
                  <td>{p.supplier_name}</td>
                  <td>{p.medicine_name}</td>
                  <td>{p.quantity} pcs · <strong>PKR {p.total_cost.toLocaleString()}</strong></td>
                  <td>{p.expected_date}</td>
                  <td>
                    <span className={`badge ${
                      p.status === 'Replenished' ? 'text-bg-success' :
                      p.status === 'Overdue' || p.status === 'Defective Claim' ? 'text-bg-danger' : 'text-bg-warning'
                    }`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="text-end">
                    {p.status !== 'Replenished' && (
                      <div className="d-flex justify-content-end gap-1 flex-wrap">
                        <button className="btn btn-brand btn-sm py-0" onClick={() => receivePO(p.id, true)}>Accept Stock</button>
                        <button className="btn btn-outline-danger btn-sm py-0" onClick={() => receivePO(p.id, false)}>Defective</button>
                        <button className="btn btn-light btn-sm border py-0" onClick={() => followUp(p.id)}>Follow Up</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Approved Suppliers */}
      <div className="clean-card p-3">
        <h6 className="fw-bold mb-3">Approved Suppliers</h6>
        <div className="table-responsive">
          <table className="table table-sm align-middle small mb-0">
            <thead className="table-light">
              <tr><th>Supplier</th><th>Contact</th><th>Phone / Email</th><th>SLA Lead Time</th><th>Rating</th></tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id}>
                  <td className="fw-semibold">{s.name}</td>
                  <td>{s.contact_person}</td>
                  <td>{s.phone} · {s.email}</td>
                  <td>{s.lead_time_hours} hrs</td>
                  <td><span className="badge text-bg-light border">★ {s.rating}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function StockPage() {
  const { addToPosCart } = useAuth();
  const navigate = useNavigate();
  const [meds, setMeds] = useState([]);
  const [q, setQ] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [selectedMed, setSelectedMed] = useState(null);
  const [alts, setAlts] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [showUnavail, setShowUnavail] = useState(false);
  const [unavailName, setUnavailName] = useState('');
  const [newMed, setNewMed] = useState({
    sku: '', name: '', generic_name: '', category: 'General',
    purchase_price: '', selling_price: '', reorder_threshold: 20,
    initial_batch_number: '', initial_quantity: 50, initial_expiry_date: '',
  });

  const loadMeds = async (query = q) => {
    try {
      const res = await apiRequest(`/api/medicines?q=${encodeURIComponent(query)}`);
      setMeds(res);
    } catch (e) {
      setError(e.message);
    }
  };

  useEffect(() => { loadMeds(''); }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadMeds(q);
  };

  const handleQuarantine = async (batchId) => {
    setError(''); setMsg('');
    try {
      const res = await apiRequest(`/api/batches/${batchId}/quarantine`, { method: 'PATCH' });
      setMsg(res.message);
      loadMeds();
    } catch (e) { setError(e.message); }
  };

  const openAlternatives = async (med) => {
    setSelectedMed(med);
    try {
      const res = await apiRequest(`/api/medicines/${med.id}/alternatives`);
      setAlts(res);
    } catch (e) { setError(e.message); }
  };

  const handleAddMed = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      await apiRequest('/api/medicines', {
        method: 'POST',
        body: JSON.stringify({
          ...newMed,
          purchase_price: parseFloat(newMed.purchase_price),
          selling_price: parseFloat(newMed.selling_price),
          reorder_threshold: parseInt(newMed.reorder_threshold, 10),
          initial_quantity: parseInt(newMed.initial_quantity || 0, 10),
          initial_expiry_date: newMed.initial_expiry_date || null,
        }),
      });
      setShowAdd(false);
      setMsg('Medicine added to catalog.');
      loadMeds();
    } catch (e) { setError(e.message); }
  };

  const handleLogUnavailable = async (e) => {
    e.preventDefault();
    setError(''); setMsg('');
    try {
      await apiRequest('/api/unavailable-requests', {
        method: 'POST',
        body: JSON.stringify({ medicine_name: unavailName, notes: 'Requested at counter' }),
      });
      setUnavailName('');
      setShowUnavail(false);
      setMsg('Unavailable medicine logged for purchasing.');
    } catch (e) { setError(e.message); }
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h4 className="fw-bold mb-0">Stock & Expiry Verification (SP1)</h4>
          <small className="text-secondary">FEFO batch check, generic alternatives, and instant POS handoff</small>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary btn-sm rounded-3" onClick={() => setShowUnavail(!showUnavail)}>
            Log Unavailable
          </button>
          <button className="btn btn-brand btn-sm rounded-3" onClick={() => setShowAdd(!showAdd)}>
            <i className="bi bi-plus-lg me-1"></i> Add Medicine
          </button>
        </div>
      </div>

      {msg && <div className="alert alert-success py-2 small">{msg}</div>}
      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="clean-card p-3 mb-3">
        <div className="input-group">
          <span className="input-group-text bg-white"><i className="bi bi-search text-secondary"></i></span>
          <input
            type="text"
            className="form-control border-start-0"
            placeholder="Search by medicine name, generic name, or SKU (e.g. Panadol, Paracetamol, MED-1001)..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button className="btn btn-brand px-4" type="submit">Search</button>
        </div>
      </form>

      {/* Log Unavailable Inline Form */}
      {showUnavail && (
        <form onSubmit={handleLogUnavailable} className="clean-card p-3 mb-3">
          <div className="row g-2 align-items-center">
            <div className="col-md-8">
              <input
                type="text"
                className="form-control form-control-sm"
                placeholder="Enter unlisted / out-of-stock medicine name"
                value={unavailName}
                onChange={(e) => setUnavailName(e.target.value)}
                required
              />
            </div>
            <div className="col-md-4 d-flex gap-2">
              <button type="submit" className="btn btn-brand btn-sm flex-grow-1">Save Log</button>
              <button type="button" className="btn btn-light btn-sm border" onClick={() => setShowUnavail(false)}>Cancel</button>
            </div>
          </div>
        </form>
      )}

      {/* Add Medicine Form */}
      {showAdd && (
        <form onSubmit={handleAddMed} className="clean-card p-3 p-md-4 mb-3">
          <h6 className="fw-bold mb-3">Add New Medicine & Initial Batch</h6>
          <div className="row g-2">
            <div className="col-md-2"><input className="form-control form-control-sm" placeholder="SKU (MED-1011)" value={newMed.sku} onChange={(e) => setNewMed({ ...newMed, sku: e.target.value })} required /></div>
            <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Medicine Name" value={newMed.name} onChange={(e) => setNewMed({ ...newMed, name: e.target.value })} required /></div>
            <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Generic Name" value={newMed.generic_name} onChange={(e) => setNewMed({ ...newMed, generic_name: e.target.value })} required /></div>
            <div className="col-md-2"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Buy Price" value={newMed.purchase_price} onChange={(e) => setNewMed({ ...newMed, purchase_price: e.target.value })} required /></div>
            <div className="col-md-2"><input type="number" step="0.01" className="form-control form-control-sm" placeholder="Sell Price" value={newMed.selling_price} onChange={(e) => setNewMed({ ...newMed, selling_price: e.target.value })} required /></div>
            <div className="col-md-3"><input className="form-control form-control-sm" placeholder="Batch No (e.g. B-26A)" value={newMed.initial_batch_number} onChange={(e) => setNewMed({ ...newMed, initial_batch_number: e.target.value })} /></div>
            <div className="col-md-2"><input type="number" className="form-control form-control-sm" placeholder="Qty" value={newMed.initial_quantity} onChange={(e) => setNewMed({ ...newMed, initial_quantity: e.target.value })} /></div>
            <div className="col-md-3"><input type="date" className="form-control form-control-sm" value={newMed.initial_expiry_date} onChange={(e) => setNewMed({ ...newMed, initial_expiry_date: e.target.value })} /></div>
            <div className="col-md-4 d-flex gap-2">
              <button type="submit" className="btn btn-brand btn-sm flex-grow-1">Save Medicine</button>
              <button type="button" className="btn btn-light btn-sm border" onClick={() => setShowAdd(false)}>Cancel</button>
            </div>
          </div>
        </form>
      )}

      {/* Generic Alternatives Panel */}
      {selectedMed && (
        <div className="clean-card p-3 mb-3 border-info">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <h6 className="fw-bold mb-0">Generic Alternatives for {selectedMed.name} ({selectedMed.generic_name})</h6>
            <button className="btn-close btn-sm" onClick={() => setSelectedMed(null)}></button>
          </div>
          {alts.length === 0 ? (
            <div className="small text-secondary">No other brands found with the same generic salt.</div>
          ) : (
            <div className="d-flex flex-wrap gap-2">
              {alts.map((a) => (
                <div key={a.id} className="border rounded-3 p-2 bg-light small d-flex align-items-center gap-3">
                  <div>
                    <strong>{a.name}</strong> — PKR {a.selling_price} (Valid Stock: {a.total_valid_qty})
                  </div>
                  {a.total_valid_qty > 0 && (
                    <button
                      className="btn btn-brand btn-sm"
                      onClick={() => { addToPosCart(a); navigate('/app/billing'); }}
                    >
                      Send to POS
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Medicines Table */}
      <div className="clean-card p-3">
        <div className="table-responsive">
          <table className="table table-hover align-middle mb-0 small">
            <thead className="table-light">
              <tr>
                <th>SKU / Medicine</th>
                <th>Generic</th>
                <th>Price (PKR)</th>
                <th>Valid Stock</th>
                <th>FEFO Batches & Expiry</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {meds.map((m) => (
                <tr key={m.id}>
                  <td>
                    <div className="fw-semibold">{m.name}</div>
                    <small className="text-secondary">{m.sku} · {m.category}</small>
                  </td>
                  <td>{m.generic_name}</td>
                  <td className="fw-semibold">{m.selling_price}</td>
                  <td>
                    <span className={`badge ${m.total_valid_qty === 0 ? 'text-bg-danger' : m.is_low_stock ? 'text-bg-warning' : 'text-bg-success'}`}>
                      {m.total_valid_qty} pcs
                    </span>
                  </td>
                  <td>
                    <div className="d-flex flex-column gap-1">
                      {m.batches.filter((b) => b.status === 'Active' && b.quantity > 0).map((b) => (
                        <div key={b.id} className="d-flex align-items-center gap-2 flex-wrap">
                          <span className={`badge ${b.is_expired ? 'text-bg-danger' : b.days_to_expiry <= 60 ? 'text-bg-warning' : 'text-bg-light border text-dark'}`}>
                            {b.batch_number}: {b.quantity} pcs · Exp {b.expiry_date}
                          </span>
                          {b.is_expired && (
                            <button
                              className="btn btn-outline-danger btn-sm py-0 px-2"
                              style={{ fontSize: '0.72rem' }}
                              onClick={() => handleQuarantine(b.id)}
                            >
                              Quarantine
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="text-end">
                    <div className="d-flex justify-content-end gap-1">
                      <button className="btn btn-light btn-sm border" onClick={() => openAlternatives(m)}>
                        Generics
                      </button>
                      <button
                        className="btn btn-brand btn-sm"
                        disabled={m.total_valid_qty === 0}
                        onClick={() => { addToPosCart(m); setMsg(`${m.name} added to POS cart.`); }}
                      >
                        + POS
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

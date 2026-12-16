import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';

export default function BillingPage() {
  const { posCart, setPosCart, addToPosCart } = useAuth();
  const [meds, setMeds] = useState([]);
  const [sales, setSales] = useState([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [discountPct, setDiscountPct] = useState(0);
  const [taxPct, setTaxPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadData = async () => {
    const [mRes, sRes] = await Promise.all([apiRequest('/api/medicines'), apiRequest('/api/sales')]);
    setMeds(mRes.filter((m) => m.total_valid_qty > 0));
    setSales(sRes);
  };

  useEffect(() => { loadData().catch((e) => setError(e.message)); }, []);

  const updateQty = (medId, qty) => {
    if (qty <= 0) {
      setPosCart((prev) => prev.filter((i) => i.medicine_id !== medId));
    } else {
      setPosCart((prev) => prev.map((i) => (i.medicine_id === medId ? { ...i, quantity: Math.min(qty, i.max_qty) } : i)));
    }
  };

  const subtotal = posCart.reduce((acc, i) => acc + i.unit_price * i.quantity, 0);
  const discountAmt = subtotal * (Number(discountPct) / 100);
  const taxable = subtotal - discountAmt;
  const taxAmt = taxable * (Number(taxPct) / 100);
  const grandTotal = taxable + taxAmt;

  const completeSale = async () => {
    if (posCart.length === 0) return;
    setError('');
    setBusy(true);
    try {
      const res = await apiRequest('/api/sales', {
        method: 'POST',
        body: JSON.stringify({
          customer_name: customerName,
          discount_pct: Number(discountPct) || 0,
          tax_pct: Number(taxPct) || 0,
          payment_method: paymentMethod,
          items: posCart.map((i) => ({ medicine_id: i.medicine_id, quantity: i.quantity })),
        }),
      });
      setReceipt(res);
      setPosCart([]);
      setCustomerName('Walk-in Customer');
      setDiscountPct(0);
      loadData();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className="mb-3 no-print">
        <h4 className="fw-bold mb-0">Process Sale & Billing — POS (SP2)</h4>
        <small className="text-secondary">Auto FEFO stock deduction, instant totals, and printable invoice</small>
      </div>

      {error && <div className="alert alert-danger py-2 small no-print">{error}</div>}

      {/* Printable Receipt Banner */}
      {receipt && (
        <div className="clean-card p-4 mb-4 border-success">
          <div className="d-flex justify-content-between align-items-start mb-3">
            <div>
              <h5 className="fw-bold mb-0">MedCore Pharmacy — Tax Invoice</h5>
              <small className="text-secondary">Invoice: {receipt.invoice_number} · Cashier: {receipt.cashier_name}</small>
            </div>
            <div className="d-flex gap-2 no-print">
              <button className="btn btn-brand btn-sm" onClick={() => window.print()}>
                <i className="bi bi-printer me-1"></i> Print Receipt
              </button>
              <button className="btn btn-light btn-sm border" onClick={() => setReceipt(null)}>Close</button>
            </div>
          </div>
          <div className="small mb-2">
            <strong>Customer:</strong> {receipt.customer_name} &nbsp;|&nbsp; <strong>Payment:</strong> {receipt.payment_method}
          </div>
          <table className="table table-sm table-bordered small mb-2">
            <thead>
              <tr><th>Medicine</th><th>Batch</th><th>Qty</th><th>Rate</th><th>Total (PKR)</th></tr>
            </thead>
            <tbody>
              {receipt.items.map((it, idx) => (
                <tr key={idx}>
                  <td>{it.medicine_name}</td>
                  <td>{it.batch_number}</td>
                  <td>{it.quantity}</td>
                  <td>{it.unit_price}</td>
                  <td>{it.line_total}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-end fw-bold">Grand Total: PKR {receipt.total_amount.toLocaleString()}</div>
        </div>
      )}

      <div className="row g-3 no-print">
        {/* Left: Quick Add Medicine & Cart */}
        <div className="col-lg-7">
          <div className="clean-card p-3 mb-3">
            <label className="form-label small fw-semibold">Quick Add Verified Medicine</label>
            <div className="d-flex flex-wrap gap-2">
              {meds.slice(0, 8).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className="btn btn-light btn-sm border"
                  onClick={() => addToPosCart(m)}
                >
                  + {m.name} <span className="text-secondary">(PKR {m.selling_price})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="clean-card p-3">
            <h6 className="fw-bold mb-3">Current Bill Cart ({posCart.length})</h6>
            {posCart.length === 0 ? (
              <div className="text-secondary small py-4 text-center">
                Cart is empty. Add medicines above or from Stock & Expiry (SP1).
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table align-middle small mb-0">
                  <thead className="table-light">
                    <tr><th>Medicine</th><th>Price</th><th style={{ width: 110 }}>Qty</th><th>Subtotal</th><th></th></tr>
                  </thead>
                  <tbody>
                    {posCart.map((i) => (
                      <tr key={i.medicine_id}>
                        <td className="fw-medium">{i.name}</td>
                        <td>PKR {i.unit_price}</td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            max={i.max_qty}
                            className="form-control form-control-sm"
                            value={i.quantity}
                            onChange={(e) => updateQty(i.medicine_id, parseInt(e.target.value, 10) || 1)}
                          />
                        </td>
                        <td className="fw-semibold">PKR {(i.unit_price * i.quantity).toFixed(2)}</td>
                        <td className="text-end">
                          <button className="btn btn-sm text-danger" onClick={() => updateQty(i.medicine_id, 0)}>
                            <i className="bi bi-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Right: Checkout Summary */}
        <div className="col-lg-5">
          <div className="clean-card p-4">
            <h6 className="fw-bold mb-3">Checkout Summary</h6>
            <div className="mb-3">
              <label className="form-label small fw-medium">Customer Name</label>
              <input className="form-control form-control-sm" value={customerName} onChange={(e) => setCustomerName(e.target.value)} />
            </div>
            <div className="row g-2 mb-3">
              <div className="col-6">
                <label className="form-label small fw-medium">Discount (%)</label>
                <input type="number" min="0" max="50" className="form-control form-control-sm" value={discountPct} onChange={(e) => setDiscountPct(e.target.value)} />
              </div>
              <div className="col-6">
                <label className="form-label small fw-medium">Tax (%)</label>
                <input type="number" min="0" max="30" className="form-control form-control-sm" value={taxPct} onChange={(e) => setTaxPct(e.target.value)} />
              </div>
            </div>
            <div className="mb-3">
              <label className="form-label small fw-medium">Payment Method</label>
              <div className="d-flex gap-2">
                {['Cash', 'Card', 'QR'].map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    className={`btn btn-sm flex-grow-1 ${paymentMethod === pm ? 'btn-brand' : 'btn-light border'}`}
                    onClick={() => setPaymentMethod(pm)}
                  >
                    {pm}
                  </button>
                ))}
              </div>
            </div>

            <div className="border-top pt-3 mb-3 small">
              <div className="d-flex justify-content-between mb-1"><span>Subtotal</span><span>PKR {subtotal.toFixed(2)}</span></div>
              <div className="d-flex justify-content-between mb-1 text-secondary"><span>Discount</span><span>- PKR {discountAmt.toFixed(2)}</span></div>
              <div className="d-flex justify-content-between mb-2 text-secondary"><span>Tax</span><span>+ PKR {taxAmt.toFixed(2)}</span></div>
              <div className="d-flex justify-content-between fs-5 fw-bold"><span>Total</span><span className="text-brand">PKR {grandTotal.toFixed(2)}</span></div>
            </div>

            <div className="d-flex gap-2">
              <button className="btn btn-brand flex-grow-1 py-2 rounded-3" disabled={busy || posCart.length === 0} onClick={completeSale}>
                {busy ? 'Processing...' : 'Complete Sale'}
              </button>
              <button className="btn btn-outline-danger rounded-3" disabled={posCart.length === 0} onClick={() => setPosCart([])}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="clean-card p-3 mt-4 no-print">
        <h6 className="fw-bold mb-3">Recent Completed Invoices</h6>
        <div className="table-responsive">
          <table className="table table-sm table-hover align-middle small mb-0">
            <thead className="table-light">
              <tr><th>Invoice</th><th>Customer</th><th>Method</th><th>Total (PKR)</th><th>Action</th></tr>
            </thead>
            <tbody>
              {sales.slice(0, 8).map((s) => (
                <tr key={s.id}>
                  <td className="fw-semibold">{s.invoice_number}</td>
                  <td>{s.customer_name}</td>
                  <td>{s.payment_method}</td>
                  <td>PKR {s.total_amount.toLocaleString()}</td>
                  <td><button className="btn btn-light btn-sm border" onClick={() => setReceipt(s)}>View Receipt</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

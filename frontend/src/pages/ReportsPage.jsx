import React, { useEffect, useState } from 'react';
import { apiRequest } from '../api';

export default function ReportsPage() {
  const [reportType, setReportType] = useState('sales');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  const fetchReport = async (type = reportType, sd = startDate, ed = endDate) => {
    setError('');
    try {
      const params = new URLSearchParams({ report_type: type });
      if (sd) params.append('start_date', sd);
      if (ed) params.append('end_date', ed);
      const res = await apiRequest(`/api/reports?${params.toString()}`);
      setReport(res);
    } catch (e) { setError(e.message); }
  };

  useEffect(() => { fetchReport(); }, []);

  const exportCsv = () => {
    if (!report || report.empty) return;
    const cols = Object.keys(report.rows[0]);
    const csvLines = [
      cols.join(','),
      ...report.rows.map((row) => cols.map((c) => `"${String(row[c] ?? '').replace(/"/g, '""')}"`).join(',')),
    ];
    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `medcore_${report.report_type}_report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-print">
        <div>
          <h4 className="fw-bold mb-0">Business Reports (SP5)</h4>
          <small className="text-secondary">Filter sales, purchases, inventory, or expiry data and export CSV/PDF</small>
        </div>
        <div className="d-flex gap-2">
          <button className="btn btn-outline-brand btn-sm rounded-3" disabled={!report || report.empty} onClick={exportCsv}>
            <i className="bi bi-download me-1"></i> Export CSV
          </button>
          <button className="btn btn-brand btn-sm rounded-3" disabled={!report || report.empty} onClick={() => window.print()}>
            <i className="bi bi-printer me-1"></i> Print / PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="clean-card p-3 mb-3 no-print">
        <div className="row g-2 align-items-end">
          <div className="col-md-3">
            <label className="form-label small fw-medium">Report Type</label>
            <select className="form-select form-select-sm" value={reportType} onChange={(e) => setReportType(e.target.value)}>
              <option value="sales">Sales Report</option>
              <option value="purchases">Purchases Report</option>
              <option value="inventory">Inventory Valuation</option>
              <option value="expiry">Batch Expiry Report</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-medium">Start Date</label>
            <input type="date" className="form-control form-control-sm" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <label className="form-label small fw-medium">End Date</label>
            <input type="date" className="form-control form-control-sm" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="col-md-3">
            <button className="btn btn-brand btn-sm w-100" onClick={() => fetchReport(reportType, startDate, endDate)}>
              Generate Report
            </button>
          </div>
        </div>
      </div>

      {error && <div className="alert alert-danger py-2 small">{error}</div>}

      {report && (
        <div className="clean-card p-3 p-md-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
            <h6 className="fw-bold text-capitalize mb-0">{report.report_type} Report ({report.start_date} to {report.end_date})</h6>
            <div className="d-flex gap-2 flex-wrap">
              {Object.entries(report.summary).map(([k, v]) => (
                <span key={k} className="badge bg-brand-soft text-brand border px-3 py-2">
                  {k}: <strong>{typeof v === 'number' ? v.toLocaleString() : v}</strong>
                </span>
              ))}
            </div>
          </div>

          {report.empty ? (
            <div className="alert alert-warning py-3 mb-0 small text-center">
              No transaction data found for the selected period. Adjust filters and try again.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-sm table-hover align-middle small mb-0">
                <thead className="table-light">
                  <tr>
                    {Object.keys(report.rows[0]).map((col) => <th key={col}>{col}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {report.rows.map((row, i) => (
                    <tr key={i}>
                      {Object.values(row).map((val, j) => <td key={j}>{val}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

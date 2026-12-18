// View damage reports (GET /api/reports?status=)
import { useEffect, useState } from "react";
import api from "../../api/client";
import "./Admin.css";

const FILTERS = ["", "open", "in_review", "resolved"];

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = filter ? { status: filter } : {};
    api.get("/reports", { params })
      .then((res) => setReports(res.data))
      .catch(() => setError("Could not load reports."));
  }, [filter]);

  return (
    <main className="admin-page">
      <h1>Damage reports</h1>
      {error && <p className="error">{error}</p>}

      <div className="filter-row">
        <label>Show:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {FILTERS.map((f) => <option key={f} value={f}>{f || "all"}</option>)}
        </select>
      </div>

      {reports.length === 0 && !error && <p>No reports.</p>}

      {reports.length > 0 && (
        <table>
          <thead>
            <tr><th>Date</th><th>Bike</th><th>Rider</th><th>Description</th><th>Status</th></tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.report_id}>
                <td>{new Date(r.reported_at).toLocaleString()}</td>
                <td>#{r.bike_id} ({r.qr_code})</td>
                <td>{r.rider_name}</td>
                <td>{r.description}</td>
                <td>{r.report_status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}

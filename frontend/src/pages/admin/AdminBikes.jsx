// Bikes management: list (GET /api/bikes), add (POST /api/bikes)
// and change status (PATCH /api/bikes/:id/status)
import { useEffect, useState } from "react";
import api from "../../api/client";
import "./Admin.css";

const FILTERS = ["", "available", "rented", "maintenance", "damaged"];
const SETTABLE = ["available", "maintenance", "damaged"]; // "rented" is only set by unlocking

export default function AdminBikes() {
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState("");
  const [filter, setFilter] = useState("");
  const [newQr, setNewQr] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    const params = filter ? { status: filter } : {};
    return Promise.all([api.get("/bikes", { params }), api.get("/stations")])
      .then(([b, s]) => { setBikes(b.data); setStations(s.data); })
      .catch(() => setError("Could not load bikes."));
  };

  useEffect(() => { load(); }, [filter]);

  const add = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post("/bikes", { station_id: stationId ? Number(stationId) : null });
      setNewQr(res.data); // { bike, qr_payload, qr_image }
      setStationId("");
      load();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Could not add bike.");
    }
  };

  const setStatus = async (id, status) => {
    setError("");
    try {
      await api.patch(`/bikes/${id}/status`, { status });
      load();
    } catch (err) {
      // 409 = bike is rented right now
      setError(err.response?.data?.error || err.response?.data?.message || "Could not update bike.");
    }
  };

  return (
    <main className="admin-page">
      <h1>Manage bikes</h1>

      <form onSubmit={add} className="admin-form">
        <select value={stationId} onChange={(e) => setStationId(e.target.value)}>
          <option value="">No station</option>
          {stations.map((s) => <option key={s.station_id} value={s.station_id}>{s.station_name}</option>)}
        </select>
        <button type="submit">Add bike</button>
      </form>

      {newQr && (
        <div className="admin-form">
          <p>New bike #{newQr.bike.bike_id} added. QR code: <b>{newQr.qr_payload}</b></p>
          <img src={newQr.qr_image} alt="New bike QR code" width="150" />
        </div>
      )}

      {error && <p className="error">{error}</p>}

      <div className="filter-row">
        <label>Show:</label>
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {FILTERS.map((f) => <option key={f} value={f}>{f || "all"}</option>)}
        </select>
      </div>

      <table>
        <thead>
          <tr><th>ID</th><th>QR code</th><th>Station</th><th>Lock</th><th>Status</th></tr>
        </thead>
        <tbody>
          {bikes.map((b) => (
            <tr key={b.bike_id}>
              <td>{b.bike_id}</td>
              <td>{b.qr_code}</td>
              <td>{b.station_name || "-"}</td>
              <td>{b.lock_state}</td>
              <td>
                {b.bike_status === "rented" ? (
                  "rented"
                ) : (
                  <select value={b.bike_status} onChange={(e) => setStatus(b.bike_id, e.target.value)}>
                    {SETTABLE.map((s) => <option key={s}>{s}</option>)}
                  </select>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

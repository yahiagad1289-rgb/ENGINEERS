// Stations management: list (GET /api/stations) and add (POST /api/stations)
import { useEffect, useState } from "react";
import api from "../../api/client";
import "./Admin.css";

const EMPTY = { station_name: "", location_description: "", latitude: "", longitude: "", capacity: "" };

export default function AdminStations() {
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = () =>
    api.get("/stations")
      .then((res) => setStations(res.data))
      .catch(() => setError("Could not load stations."));

  useEffect(() => { load(); }, []);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    // Empty optional fields are sent as null; numbers are sent as numbers
    const body = {
      station_name: form.station_name,
      location_description: form.location_description,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
      capacity: form.capacity === "" ? null : Number(form.capacity),
    };

    try {
      await api.post("/stations", body);
      setForm(EMPTY);
      setMessage("Station added.");
      load();
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || "Could not add station.");
    }
  };

  return (
    <main className="admin-page">
      <h1>Manage stations</h1>

      <form onSubmit={save} className="admin-form">
        <input name="station_name" placeholder="Station name" value={form.station_name} onChange={change} required />
        <input name="location_description" placeholder="Location description" value={form.location_description} onChange={change} required />
        <input name="latitude" type="number" step="any" placeholder="Latitude (optional)" value={form.latitude} onChange={change} />
        <input name="longitude" type="number" step="any" placeholder="Longitude (optional)" value={form.longitude} onChange={change} />
        <input name="capacity" type="number" min="1" max="1000" placeholder="Capacity (default 10)" value={form.capacity} onChange={change} />
        <button type="submit">Add station</button>
      </form>

      {error && <p className="error">{error}</p>}
      {message && <p className="success">{message}</p>}

      <table>
        <thead>
          <tr>
            <th>ID</th><th>Name</th><th>Location</th><th>Capacity</th>
            <th>Docked</th><th>Available</th><th>Status</th>
          </tr>
        </thead>
        <tbody>
          {stations.map((s) => (
            <tr key={s.station_id}>
              <td>{s.station_id}</td>
              <td>{s.station_name}</td>
              <td>{s.location_description}</td>
              <td>{s.capacity}</td>
              <td>{s.bikes_docked}</td>
              <td>{s.available_bikes}</td>
              <td>{s.station_status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </main>
  );
}

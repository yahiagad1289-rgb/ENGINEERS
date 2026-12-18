// Admin home + admin statistics (GET /api/admin/stats)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/client";
import "./Admin.css";

export default function AdminHome() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => setError("Could not load statistics."));
  }, []);

  return (
    <main className="admin-page">
      <h1>Admin dashboard</h1>

      <nav className="admin-links">
        <Link to="/admin/stations">Manage stations</Link>
        <Link to="/admin/bikes">Manage bikes</Link>
        <Link to="/admin/reports">Damage reports</Link>
      </nav>

      <h2>Fleet statistics</h2>
      {error && <p className="error">{error}</p>}
      {!stats && !error && <p>Loading...</p>}

      {stats && (
        <>
          <h3>Bikes</h3>
          <div className="stat-grid">
            <Stat label="Total bikes" value={stats.bikes.total} />
            <Stat label="Available" value={stats.bikes.available} />
            <Stat label="Rented" value={stats.bikes.rented} />
            <Stat label="Maintenance" value={stats.bikes.maintenance} />
            <Stat label="Damaged" value={stats.bikes.damaged} />
          </div>

          <h3>Rentals</h3>
          <div className="stat-grid">
            <Stat label="Total rentals" value={stats.rentals.total} />
            <Stat label="Active" value={stats.rentals.active} />
            <Stat label="Completed" value={stats.rentals.completed} />
            <Stat label="Revenue (EGP)" value={stats.rentals.revenue.toFixed(2)} />
            <Stat label="Distance (km)" value={stats.rentals.total_distance_km.toFixed(1)} />
            <Stat label="CO₂ saved (kg)" value={stats.rentals.total_co2_saved_kg.toFixed(2)} />
            <Stat label="Calories burned" value={Math.round(stats.rentals.total_calories_burned)} />
            <Stat label="Avg ride (min)" value={stats.rentals.avg_duration_minutes.toFixed(1)} />
          </div>

          <h3>Users, stations and reports</h3>
          <div className="stat-grid">
            <Stat label="Riders" value={stats.users.riders} />
            <Stat label="Admins" value={stats.users.admins} />
            <Stat label="Stations" value={stats.stations.total} />
            <Stat label="Open reports" value={stats.damage_reports.open} />
            <Stat label="In review" value={stats.damage_reports.in_review} />
            <Stat label="Resolved" value={stats.damage_reports.resolved} />
          </div>
        </>
      )}
    </main>
  );
}

function Stat({ label, value }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value ?? "-"}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}

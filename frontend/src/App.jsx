
import { Routes, Route, Navigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Unlock from "./pages/Unlock";

import History from "./pages/History";
import Profile from "./profile";
import AdminHome from "./pages/admin/AdminHome";
import AdminStations from "./pages/admin/AdminStations";
import AdminBikes from "./pages/admin/AdminBikes";
import AdminReports from "./pages/admin/AdminReports";
import DamageReport from "./pages/DamageReport";
function Placeholder({ title }) {
  return (
    <div style={{ padding: "24px" }}>
      <h1>{title}</h1>
      <p>
        This page will be implemented by the assigned team member.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <>
      <Navbar />

      <Routes>
        <Route
          path="/"
          element={<Navigate to="/stations" replace />}
        />

        {/* Public Authentication Pages */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Rider Pages */}
        <Route element={<ProtectedRoute />}>
          <Route
            path="/stations"
            element={<Placeholder title="Stations" />}
          />

          <Route
            path="/bikes"
            element={<Placeholder title="Bikes" />}
          />

          <Route
            path="/unlock/:bikeId"
            element={<Unlock />}
          />

          <Route
            path="/ride"
            element={<Placeholder title="Active Ride" />}
          />

          <Route
            path="/history"
            element={<History />}
          />

          <Route
            path="/profile"
            element={<Profile />}
          />

          <Route
            path="/report"
            element={<DamageReport />}
          />
        </Route>

        {/* Protected Admin Pages */}
        <Route element={<ProtectedRoute adminOnly />}>
                <Route
          path="/admin"
          element={<AdminHome />}
        />
          <Route
            path="/admin/stations"
            element={<AdminStations />}
          />

          <Route
            path="/admin/bikes"
            element={<AdminBikes />}
          />

          <Route
            path="/admin/reports"
            element={<AdminReports />}
          />

          <Route
            path="/admin/stats"
            element={<AdminHome />}
          />
        </Route>

        <Route
          path="*"
          element={<Placeholder title="Page Not Found" />}
        />
      </Routes>
    </>
  );
}

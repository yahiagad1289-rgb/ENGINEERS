
import { Routes, Route, Navigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Stations from "./pages/Stations";
import Bikes from "./pages/Bikes";

// Temporary pages for sections not yet integrated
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
        {/* Home */}
        <Route
          path="/"
          element={<Navigate to="/stations" replace />}
        />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Protected Rider Pages */}
        <Route element={<ProtectedRoute />}>
          {/* Actual Stations Page */}
          <Route
            path="/stations"
            element={<Stations />}
          />

          {/* Actual Bikes Page */}
          <Route
            path="/bikes"
            element={<Bikes />}
          />

          {/* Other Rider Pages */}
          <Route
            path="/unlock/:bikeId"
            element={<Placeholder title="Unlock Bike" />}
          />

          <Route
            path="/ride"
            element={<Placeholder title="Active Ride" />}
          />

          <Route
            path="/history"
            element={<Placeholder title="History" />}
          />

          <Route
            path="/profile"
            element={<Placeholder title="Profile" />}
          />

          <Route
            path="/report"
            element={<Placeholder title="Report Problem" />}
          />
        </Route>

        {/* Protected Admin Pages */}
        <Route element={<ProtectedRoute adminOnly />}>
          <Route
            path="/admin/stations"
            element={<Placeholder title="Admin Stations" />}
          />

          <Route
            path="/admin/bikes"
            element={<Placeholder title="Admin Bikes" />}
          />

          <Route
            path="/admin/reports"
            element={<Placeholder title="Admin Reports" />}
          />

          <Route
            path="/admin/stats"
            element={<Placeholder title="Admin Statistics" />}
          />
        </Route>

        {/* Unknown Routes */}
        <Route
          path="*"
          element={<Placeholder title="Page Not Found" />}
        />
      </Routes>
    </>
  );
}

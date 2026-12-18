
import { Routes, Route, Navigate } from "react-router-dom";

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
<<<<<<< HEAD
import Unlock from "./pages/Unlock";

=======
import History from "./pages/History";
import Profile from "./profile";
import DamageReport from "./pages/DamageReport";
>>>>>>> origin/main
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

        <Route
          path="*"
          element={<Placeholder title="Page Not Found" />}
        />
      </Routes>
    </>
  );
}

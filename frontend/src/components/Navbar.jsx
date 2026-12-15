
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout, loading } = useAuth();

  return (
    <nav className="navbar">
      <Link
        to={user ? "/stations" : "/login"}
        className="nav-logo"
      >
        GIU Bike Rental
      </Link>

      <div className="nav-links">
        {!loading && user && (
          <>
            <Link to="/stations">Stations</Link>
            <Link to="/bikes">Bikes</Link>
            <Link to="/history">History</Link>
            <Link to="/profile">Profile</Link>

            {user.role === "admin" && (
              <>
                <Link to="/admin/stations">
                  Admin Stations
                </Link>

                <Link to="/admin/bikes">
                  Admin Bikes
                </Link>

                <Link to="/admin/reports">
                  Admin Reports
                </Link>

                <Link to="/admin/stats">
                  Admin Stats
                </Link>
              </>
            )}

            <button onClick={logout}>
              Logout
            </button>
          </>
        )}

        {!loading && !user && (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </div>
    </nav>
  );
}

import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bike, Menu, X, User, ShieldCheck, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const isAdmin = user && String(user.role).toLowerCase() === 'admin';

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  return (
    <header className={`navbar ${open ? 'open' : ''}`}>
      <div className="container navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-icon">
            <Bike size={20} />
          </span>
          <span>VeloCity</span>
        </Link>

        <button
          className="mobile-toggle"
          aria-label="Toggle navigation"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>

        <nav className="nav-links">
          <NavLink to="/" end className="nav-link" onClick={() => setOpen(false)}>
            Home
          </NavLink>
          <NavLink to="/bikes" className="nav-link" onClick={() => setOpen(false)}>
            Browse Bikes
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className="nav-link" onClick={() => setOpen(false)}>
              My Rentals
            </NavLink>
          )}
          {user && (
            <NavLink to="/profile" className="nav-link" onClick={() => setOpen(false)}>
              Profile
            </NavLink>
          )}
          {isAdmin && (
            <NavLink to="/admin" className="nav-link" onClick={() => setOpen(false)}>
              Admin Panel
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          {user ? (
            <>
              <Link to={isAdmin ? '/admin' : '/profile'} className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>
                {isAdmin ? <ShieldCheck size={15} /> : <User size={15} />}
                <span>{user.full_name}</span>
              </Link>
              <button className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                <span>Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setOpen(false)}>
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

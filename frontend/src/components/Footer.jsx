import React from 'react';
import { Link } from 'react-router-dom';
import { Bike } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 24 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#fff', fontWeight: 700, fontSize: '1.1rem', marginBottom: 8 }}>
            <Bike size={20} color="#14b8a6" />
            <span>VeloCity Smart Bike Rental</span>
          </div>
          <p style={{ fontSize: '0.88rem', color: '#94a3b8', maxWidth: 360 }}>
            Built by the ENGINEERS team — smart QR-enabled urban mobility with live station tracking and instant booking.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 32, fontSize: '0.88rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ color: '#fff' }}>Platform</strong>
            <Link to="/bikes">Browse Fleet</Link>
            <Link to="/login">Customer Sign In</Link>
            <Link to="/register">Create Account</Link>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <strong style={{ color: '#fff' }}>Account</strong>
            <Link to="/dashboard">My Rentals</Link>
            <Link to="/profile">Profile & Stats</Link>
            <Link to="/admin">Admin Dashboard</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

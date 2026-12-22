import React, { useEffect, useState } from 'react';
import { User, CheckCircle2, Award } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [stats, setStats] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    api.getMe().then((me) => {
      setFullName(me.full_name || '');
      setPhone(me.phone || '');
    }).catch(() => {});
    api.getMyStats().then(setStats).catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      await api.updateMe({
        full_name: fullName.trim(),
        phone: phone.trim() ? phone.trim() : null,
      });
      await refreshUser();
      setSuccess('Profile updated successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container section" style={{ maxWidth: 880 }}>
      <h1 style={{ marginBottom: 6 }}>Customer Profile</h1>
      <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Manage your account details and track your eco-friendly impact.</p>

      {stats && (
        <div className="grid-4" style={{ marginBottom: 28 }}>
          <div className="card stat-card">
            <span className="stat-label">Completed Rides</span>
            <span className="stat-value">{stats.total_rentals}</span>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Distance Ridden</span>
            <span className="stat-value">{Number(stats.total_distance_km).toFixed(1)} km</span>
          </div>
          <div className="card stat-card">
            <span className="stat-label">CO2 Saved</span>
            <span className="stat-value" style={{ color: 'var(--success)' }}>{Number(stats.total_co2_saved_kg).toFixed(2)} kg</span>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Calories Burned</span>
            <span className="stat-value">{Number(stats.total_calories_burned).toFixed(0)} kcal</span>
          </div>
        </div>
      )}

      <div className="card card-body" style={{ padding: 28 }}>
        <h2 style={{ fontSize: '1.2rem', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          <User size={18} color="var(--primary)" /> Personal Information
        </h2>

        {error && <div className="alert alert-error">{error}</div>}
        {success && (
          <div className="alert alert-success">
            <CheckCircle2 size={18} /> <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSave}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input className="form-control" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input className="form-control" placeholder="+20 100 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-control" disabled value={user?.email || ''} />
            </div>
            <div className="form-group">
              <label className="form-label">Role</label>
              <div style={{ paddingTop: 8 }}>
                <span className="badge badge-type">
                  <Award size={13} /> {user?.role}
                </span>
              </div>
            </div>
          </div>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>
      </div>
    </div>
  );
}

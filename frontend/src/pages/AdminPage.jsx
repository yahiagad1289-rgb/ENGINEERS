import React, { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, Edit3, CheckCircle2, QrCode, X } from 'lucide-react';
import { api } from '../api/client';

export default function AdminPage() {
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [users, setUsers] = useState([]);
  const [rentals, setRentals] = useState([]);
  const [reports, setReports] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Bike modal state
  const [bikeModal, setBikeModal] = useState(false);
  const [editingBike, setEditingBike] = useState(null);
  const [bikeForm, setBikeForm] = useState({
    model_name: '',
    bike_type: 'electric',
    hourly_rate: '25',
    current_station_id: '',
    bike_status: 'available',
    image_url: '',
    description: '',
  });
  const [createdQr, setCreatedQr] = useState(null);

  // Station modal state
  const [stationModal, setStationModal] = useState(false);
  const [editingStation, setEditingStation] = useState(null);
  const [stationForm, setStationForm] = useState({
    station_name: '',
    location_description: '',
    latitude: '',
    longitude: '',
    capacity: '10',
    station_status: 'active',
  });

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [st, bk, sta, us, rn, rp] = await Promise.all([
        api.getAdminStats(),
        api.getBikes(),
        api.getStations(),
        api.getAdminUsers(),
        api.getAdminRentals(),
        api.getAdminReports(),
      ]);
      setStats(st);
      setBikes(bk);
      setStations(sta);
      setUsers(us);
      setRentals(rn);
      setReports(rp);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Bike handlers
  const openAddBike = () => {
    setEditingBike(null);
    setBikeForm({
      model_name: '',
      bike_type: 'electric',
      hourly_rate: '30',
      current_station_id: stations[0]?.station_id ? String(stations[0].station_id) : '',
      bike_status: 'available',
      image_url: '',
      description: '',
    });
    setBikeModal(true);
  };

  const openEditBike = (b) => {
    setEditingBike(b);
    setBikeForm({
      model_name: b.model_name || '',
      bike_type: b.bike_type || 'city',
      hourly_rate: String(b.hourly_rate ?? 25),
      current_station_id: b.current_station_id ? String(b.current_station_id) : '',
      bike_status: b.bike_status || 'available',
      image_url: b.image_url || '',
      description: b.description || '',
    });
    setBikeModal(true);
  };

  const saveBike = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      if (editingBike) {
        await api.updateBike(editingBike.bike_id, {
          model_name: bikeForm.model_name,
          bike_type: bikeForm.bike_type,
          hourly_rate: Number(bikeForm.hourly_rate),
          current_station_id: bikeForm.current_station_id ? Number(bikeForm.current_station_id) : null,
          bike_status: editingBike.bike_status === 'rented' ? undefined : bikeForm.bike_status,
          image_url: bikeForm.image_url,
          description: bikeForm.description,
        });
        setSuccess('Bike updated!');
      } else {
        const res = await api.createBike({
          station_id: bikeForm.current_station_id ? Number(bikeForm.current_station_id) : null,
          model_name: bikeForm.model_name,
          bike_type: bikeForm.bike_type,
          hourly_rate: Number(bikeForm.hourly_rate),
          image_url: bikeForm.image_url,
          description: bikeForm.description,
        });
        setCreatedQr({ payload: res.qr_payload, image: res.qr_image });
        setSuccess(`Bike added with QR code ${res.qr_payload}!`);
      }
      setBikeModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeBike = async (id) => {
    setError('');
    setSuccess('');
    try {
      await api.deleteBike(id);
      setSuccess('Bike deleted.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  // Station handlers
  const openAddStation = () => {
    setEditingStation(null);
    setStationForm({
      station_name: '',
      location_description: '',
      latitude: '',
      longitude: '',
      capacity: '12',
      station_status: 'active',
    });
    setStationModal(true);
  };

  const openEditStation = (s) => {
    setEditingStation(s);
    setStationForm({
      station_name: s.station_name || '',
      location_description: s.location_description || '',
      latitude: s.latitude ?? '',
      longitude: s.longitude ?? '',
      capacity: String(s.capacity ?? 10),
      station_status: s.station_status || 'active',
    });
    setStationModal(true);
  };

  const saveStation = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const payload = {
        station_name: stationForm.station_name,
        location_description: stationForm.location_description,
        latitude: stationForm.latitude !== '' ? Number(stationForm.latitude) : null,
        longitude: stationForm.longitude !== '' ? Number(stationForm.longitude) : null,
        capacity: Number(stationForm.capacity),
        station_status: stationForm.station_status,
      };
      if (editingStation) {
        await api.updateStation(editingStation.station_id, payload);
        setSuccess('Station updated!');
      } else {
        await api.createStation(payload);
        setSuccess('Station created!');
      }
      setStationModal(false);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeStation = async (id) => {
    setError('');
    setSuccess('');
    try {
      await api.deleteStation(id);
      setSuccess('Station deleted.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReportStatus = async (reportId, status) => {
    setError('');
    try {
      await api.updateReportStatus(reportId, status);
      setSuccess('Damage report updated.');
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAdminRentalAction = async (rentalId, action) => {
    setError('');
    try {
      if (action === 'end') await api.endRental(rentalId);
      if (action === 'cancel') await api.cancelRental(rentalId);
      setSuccess(`Rental #${rentalId} updated.`);
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1>Admin Operations Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>Monitor fleet revenue, manage bikes & stations, and resolve damage reports.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} /> <span>{success}</span>
        </div>
      )}

      {createdQr && (
        <div className="card card-body" style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 16 }}>
          <img src={createdQr.image} alt="Generated QR" style={{ width: 90, height: 90 }} />
          <div style={{ flex: 1 }}>
            <strong><QrCode size={15} /> New Bike QR Generated: {createdQr.payload}</strong>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Print or attach this QR code to the bike frame.</p>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={() => setCreatedQr(null)}>Dismiss</button>
        </div>
      )}

      <div className="tabs">
        {[
          ['overview', 'Overview & Revenue'],
          ['bikes', `Bikes (${bikes.length})`],
          ['stations', `Stations (${stations.length})`],
          ['customers', `Customers (${users.length})`],
          ['rentals', `Rentals (${rentals.length})`],
          ['reports', `Damage Reports (${reports.length})`],
        ].map(([key, label]) => (
          <button key={key} className={`tab-btn ${tab === key ? 'active' : ''}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && stats && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="grid-4">
            <div className="card stat-card">
              <span className="stat-label">Total Revenue</span>
              <span className="stat-value" style={{ color: 'var(--primary-dark)' }}>{Number(stats.rentals.revenue).toFixed(2)} EGP</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Active / Completed Rides</span>
              <span className="stat-value">{stats.rentals.active} / {stats.rentals.completed}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Fleet Availability</span>
              <span className="stat-value">{stats.bikes.available} / {stats.bikes.total}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Registered Riders</span>
              <span className="stat-value">{stats.users.riders}</span>
            </div>
          </div>

          <div className="grid-4">
            <div className="card stat-card">
              <span className="stat-label">Docking Stations</span>
              <span className="stat-value">{stats.stations.total}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Open Damage Reports</span>
              <span className="stat-value" style={{ color: 'var(--danger)' }}>{stats.damage_reports.open}</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">Total Distance</span>
              <span className="stat-value">{Number(stats.rentals.total_distance_km).toFixed(1)} km</span>
            </div>
            <div className="card stat-card">
              <span className="stat-label">CO2 Saved</span>
              <span className="stat-value" style={{ color: 'var(--success)' }}>{Number(stats.rentals.total_co2_saved_kg).toFixed(2)} kg</span>
            </div>
          </div>
        </div>
      )}

      {tab === 'bikes' && (
        <div className="card card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.2rem' }}>Fleet Management</h2>
            <button className="btn btn-primary btn-sm" onClick={openAddBike}>
              <Plus size={15} /> Add Bike
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Model & QR</th>
                  <th>Type</th>
                  <th>Rate</th>
                  <th>Station</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bikes.map((b) => (
                  <tr key={b.bike_id}>
                    <td>
                      <strong>{b.model_name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{b.qr_code}</div>
                    </td>
                    <td><span className="badge badge-type">{b.bike_type}</span></td>
                    <td>{b.hourly_rate} EGP/hr</td>
                    <td>{b.station_name || '—'}</td>
                    <td><span className={`badge badge-${b.bike_status}`}>{b.bike_status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditBike(b)}><Edit3 size={14} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => removeBike(b.bike_id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'stations' && (
        <div className="card card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.2rem' }}>Docking Stations</h2>
            <button className="btn btn-primary btn-sm" onClick={openAddStation}>
              <Plus size={15} /> Add Station
            </button>
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Station Name</th>
                  <th>Location</th>
                  <th>Occupancy</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((s) => (
                  <tr key={s.station_id}>
                    <td><strong>{s.station_name}</strong></td>
                    <td style={{ fontSize: '0.85rem' }}>{s.location_description}</td>
                    <td>{s.bikes_docked} / {s.capacity} ({s.available_bikes} avail.)</td>
                    <td><span className={`badge badge-${s.station_status}`}>{s.station_status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEditStation(s)}><Edit3 size={14} /></button>
                        <button className="btn btn-danger btn-sm" onClick={() => removeStation(s.station_id)}><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'customers' && (
        <div className="card card-body">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 16 }}>Registered Users</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Rentals</th>
                  <th>Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.full_name}</strong></td>
                    <td>{u.email}</td>
                    <td>{u.phone || '—'}</td>
                    <td><span className="badge badge-type">{u.role}</span></td>
                    <td>{u.total_rentals}</td>
                    <td>{Number(u.total_spent).toFixed(2)} EGP</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'rentals' && (
        <div className="card card-body">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 16 }}>All Platform Rentals</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Customer</th>
                  <th>Bike</th>
                  <th>Plan</th>
                  <th>Cost</th>
                  <th>Status</th>
                  <th>Manage</th>
                </tr>
              </thead>
              <tbody>
                {rentals.map((r) => (
                  <tr key={r.rental_id}>
                    <td>#{r.rental_id}</td>
                    <td>
                      <strong>{r.rider_name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{r.rider_email}</div>
                    </td>
                    <td>{r.model_name} ({r.qr_code})</td>
                    <td>{r.plan_name}</td>
                    <td>{r.total_cost != null ? `${r.total_cost} EGP` : '—'}</td>
                    <td><span className={`badge badge-${r.rental_status}`}>{r.rental_status}</span></td>
                    <td>
                      {r.rental_status === 'active' && (
                        <button className="btn btn-danger btn-sm" onClick={() => handleAdminRentalAction(r.rental_id, 'end')}>
                          Force End
                        </button>
                      )}
                      {r.rental_status === 'requested' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => handleAdminRentalAction(r.rental_id, 'cancel')}>
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reports' && (
        <div className="card card-body">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 16 }}>Damage Reports</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bike</th>
                  <th>Rider</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((rp) => (
                  <tr key={rp.report_id}>
                    <td>
                      <strong>{rp.model_name}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{rp.qr_code}</div>
                    </td>
                    <td>{rp.rider_name}</td>
                    <td style={{ maxWidth: 320 }}>{rp.description}</td>
                    <td><span className={`badge badge-${rp.report_status}`}>{rp.report_status.replace('_', ' ')}</span></td>
                    <td>
                      <select
                        className="form-control"
                        style={{ width: 150 }}
                        value={rp.report_status}
                        onChange={(e) => handleReportStatus(rp.report_id, e.target.value)}
                      >
                        <option value="open">Open</option>
                        <option value="in_review">In Review</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bike Modal */}
      {bikeModal && (
        <div className="modal-backdrop">
          <div className="modal-card card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>{editingBike ? 'Edit Bike' : 'Add New Bike'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setBikeModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={saveBike}>
              <div className="form-group">
                <label className="form-label">Model Name</label>
                <input className="form-control" required value={bikeForm.model_name} onChange={(e) => setBikeForm({ ...bikeForm, model_name: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-control" value={bikeForm.bike_type} onChange={(e) => setBikeForm({ ...bikeForm, bike_type: e.target.value })}>
                    <option value="electric">Electric</option>
                    <option value="city">City</option>
                    <option value="hybrid">Hybrid</option>
                    <option value="mountain">Mountain</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Hourly Rate (EGP)</label>
                  <input type="number" step="0.5" min="0" className="form-control" required value={bikeForm.hourly_rate} onChange={(e) => setBikeForm({ ...bikeForm, hourly_rate: e.target.value })} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Docking Station</label>
                  <select className="form-control" value={bikeForm.current_station_id} onChange={(e) => setBikeForm({ ...bikeForm, current_station_id: e.target.value })}>
                    <option value="">Unassigned</option>
                    {stations.map((s) => (
                      <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
                    ))}
                  </select>
                </div>
                {editingBike && editingBike.bike_status !== 'rented' && (
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={bikeForm.bike_status} onChange={(e) => setBikeForm({ ...bikeForm, bike_status: e.target.value })}>
                      <option value="available">Available</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="damaged">Damaged</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Image URL</label>
                <input className="form-control" placeholder="https://..." value={bikeForm.image_url} onChange={(e) => setBikeForm({ ...bikeForm, image_url: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea className="form-control" rows={2} value={bikeForm.description} onChange={(e) => setBikeForm({ ...bikeForm, description: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {editingBike ? 'Save Changes' : 'Create Bike & Generate QR'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Station Modal */}
      {stationModal && (
        <div className="modal-backdrop">
          <div className="modal-card card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3>{editingStation ? 'Edit Station' : 'Add Station'}</h3>
              <button className="btn btn-secondary btn-sm" onClick={() => setStationModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={saveStation}>
              <div className="form-group">
                <label className="form-label">Station Name</label>
                <input className="form-control" required value={stationForm.station_name} onChange={(e) => setStationForm({ ...stationForm, station_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Location Description</label>
                <input className="form-control" required value={stationForm.location_description} onChange={(e) => setStationForm({ ...stationForm, location_description: e.target.value })} />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Latitude</label>
                  <input type="number" step="any" className="form-control" value={stationForm.latitude} onChange={(e) => setStationForm({ ...stationForm, latitude: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Longitude</label>
                  <input type="number" step="any" className="form-control" value={stationForm.longitude} onChange={(e) => setStationForm({ ...stationForm, longitude: e.target.value })} />
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Capacity</label>
                  <input type="number" min="1" className="form-control" required value={stationForm.capacity} onChange={(e) => setStationForm({ ...stationForm, capacity: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={stationForm.station_status} onChange={(e) => setStationForm({ ...stationForm, station_status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>
                {editingStation ? 'Save Station' : 'Create Station'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

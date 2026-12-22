import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Play, Square, XCircle, AlertTriangle, CheckCircle2, Bike } from 'lucide-react';
import { api } from '../api/client';

export default function DashboardPage() {
  const [rentals, setRentals] = useState([]);
  const [stations, setStations] = useState([]);
  const [bikes, setBikes] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [endStationMap, setEndStationMap] = useState({});

  // Damage report form
  const [reportBikeId, setReportBikeId] = useState('');
  const [reportDesc, setReportDesc] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [hist, st, bk, rp] = await Promise.all([
        api.getRentalHistory(),
        api.getStations(),
        api.getBikes(),
        api.getMyReports(),
      ]);
      setRentals(hist);
      setStations(st);
      setBikes(bk);
      setReports(rp);
      if (bk.length > 0 && !reportBikeId) setReportBikeId(String(bk[0].bike_id));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [reportBikeId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeRentals = rentals.filter((r) => r.rental_status === 'active');
  const requestedRentals = rentals.filter((r) => r.rental_status === 'requested');

  const handleEndRental = async (rentalId) => {
    setError('');
    setSuccess('');
    try {
      const endStationId = endStationMap[rentalId];
      await api.endRental(rentalId, endStationId ? { end_station_id: Number(endStationId) } : {});
      setSuccess('Ride ended and bike locked safely!');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStartBooking = async (rentalId) => {
    setError('');
    setSuccess('');
    try {
      await api.startBooking(rentalId);
      setSuccess('Booking started! Your bike is now unlocked.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancelBooking = async (rentalId) => {
    setError('');
    setSuccess('');
    try {
      await api.cancelRental(rentalId);
      setSuccess('Booking cancelled.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await api.submitReport({ bike_id: Number(reportBikeId), description: reportDesc });
      setReportDesc('');
      setSuccess('Damage report submitted.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1>My Rentals & Bookings</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage active rides, scheduled bookings, rental history, and damage reports.</p>
        </div>
        <Link to="/bikes" className="btn btn-primary">
          <Bike size={16} /> Rent Another Bike
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} /> <span>{success}</span>
        </div>
      )}

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading your dashboard...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          {/* Active Rentals */}
          <div className="card card-body">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Active Rides ({activeRentals.length})</h2>
            {activeRentals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>No active rides right now.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {activeRentals.map((r) => (
                  <div
                    key={r.rental_id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 14,
                      padding: 16,
                      borderRadius: 10,
                      background: 'var(--surface-alt)',
                    }}
                  >
                    <div>
                      <strong>{r.model_name || `Bike #${r.bike_id}`}</strong>{' '}
                      <span className="badge badge-active">active</span>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        QR: {r.qr_code} • Started: {r.start_time ? new Date(r.start_time).toLocaleString() : 'Now'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                      <select
                        className="form-control"
                        style={{ width: 210 }}
                        value={endStationMap[r.rental_id] || ''}
                        onChange={(e) => setEndStationMap((m) => ({ ...m, [r.rental_id]: e.target.value }))}
                      >
                        <option value="">Return to start station</option>
                        {stations
                          .filter((s) => s.station_status === 'active')
                          .map((s) => (
                            <option key={s.station_id} value={s.station_id}>
                              {s.station_name}
                            </option>
                          ))}
                      </select>
                      <button className="btn btn-danger btn-sm" onClick={() => handleEndRental(r.rental_id)}>
                        <Square size={14} /> End Ride & Lock
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Scheduled / Requested Bookings */}
          <div className="card card-body">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Upcoming Bookings ({requestedRentals.length})</h2>
            {requestedRentals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>No upcoming bookings.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {requestedRentals.map((r) => (
                  <div
                    key={r.rental_id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 14,
                      padding: 16,
                      borderRadius: 10,
                      border: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <strong>{r.model_name || `Bike #${r.bike_id}`}</strong>{' '}
                      <span className="badge badge-requested">requested</span>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        {r.scheduled_start
                          ? `${new Date(r.scheduled_start).toLocaleString()} → ${new Date(r.scheduled_end).toLocaleString()}`
                          : `Requested: ${new Date(r.requested_at).toLocaleString()}`}
                        {r.total_cost != null && ` • Est. ${r.total_cost} EGP`}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button className="btn btn-primary btn-sm" onClick={() => handleStartBooking(r.rental_id)}>
                        <Play size={14} /> Start Ride
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleCancelBooking(r.rental_id)}>
                        <XCircle size={14} /> Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Rental History */}
          <div className="card card-body">
            <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Rental History</h2>
            {rentals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No rentals yet. Browse bikes to start your first ride!</p>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Bike</th>
                      <th>Plan</th>
                      <th>Stations</th>
                      <th>Date</th>
                      <th>Distance</th>
                      <th>Cost</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rentals.map((r) => (
                      <tr key={r.rental_id}>
                        <td>
                          <strong>{r.model_name || `Bike #${r.bike_id}`}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{r.qr_code}</div>
                        </td>
                        <td>{r.plan_name}</td>
                        <td style={{ fontSize: '0.84rem' }}>
                          {r.start_station || '—'} → {r.end_station || '—'}
                        </td>
                        <td style={{ fontSize: '0.84rem' }}>
                          {new Date(r.start_time || r.scheduled_start || r.requested_at).toLocaleDateString()}
                        </td>
                        <td>{r.distance_km != null ? `${r.distance_km} km` : '—'}</td>
                        <td>{r.total_cost != null ? `${r.total_cost} EGP` : '—'}</td>
                        <td>
                          <span className={`badge badge-${r.rental_status}`}>{r.rental_status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Damage Reporting */}
          <div className="grid-2">
            <div className="card card-body">
              <h2 style={{ fontSize: '1.2rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} color="var(--warning)" /> Report Bike Damage
              </h2>
              <form onSubmit={handleReportSubmit}>
                <div className="form-group">
                  <label className="form-label">Select Bike</label>
                  <select className="form-control" value={reportBikeId} onChange={(e) => setReportBikeId(e.target.value)} required>
                    {bikes.map((b) => (
                      <option key={b.bike_id} value={b.bike_id}>
                        {b.model_name} ({b.qr_code})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Issue Description</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    required
                    placeholder="Describe the issue..."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm">Submit Report</button>
              </form>
            </div>

            <div className="card card-body">
              <h2 style={{ fontSize: '1.2rem', marginBottom: 12 }}>My Damage Reports ({reports.length})</h2>
              {reports.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>You haven&apos;t submitted any damage reports.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {reports.map((rp) => (
                    <div key={rp.report_id} style={{ padding: 12, borderRadius: 8, border: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{rp.model_name || rp.qr_code}</strong>
                        <span className={`badge badge-${rp.report_status}`}>{rp.report_status.replace('_', ' ')}</span>
                      </div>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>{rp.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

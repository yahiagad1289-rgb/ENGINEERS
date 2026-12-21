import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { MapPin, QrCode, Calendar, Unlock, AlertTriangle, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import InteractiveMap from '../components/InteractiveMap';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80';

function toLocalInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function BikeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [bike, setBike] = useState(null);
  const [stations, setStations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  // Booking form state
  const now = new Date();
  const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
  const [scheduledStart, setScheduledStart] = useState(toLocalInput(now));
  const [scheduledEnd, setScheduledEnd] = useState(toLocalInput(twoHoursLater));
  const [planId, setPlanId] = useState('');
  const [qrInput, setQrInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Damage report state
  const [showReport, setShowReport] = useState(false);
  const [reportDesc, setReportDesc] = useState('');

  useEffect(() => {
    Promise.all([api.getBike(id), api.getPricingPlans(), api.getStations()])
      .then(([b, p, s]) => {
        setBike(b);
        setQrInput(b.qr_code || '');
        setPlans(p);
        setStations(s);
        if (p.length > 0) setPlanId(String(p[0].pricing_plan_id));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await api.bookBike({
        bike_id: bike.bike_id,
        pricing_plan_id: planId ? Number(planId) : undefined,
        scheduled_start: new Date(scheduledStart).toISOString(),
        scheduled_end: new Date(scheduledEnd).toISOString(),
      });
      setFeedback('Bike booked! Manage or start your booking from My Rentals.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnlockNow = async () => {
    if (!user) return navigate('/login');
    setSubmitting(true);
    setError('');
    setFeedback('');
    try {
      await api.unlockBike(bike.bike_id, {
        qr_payload: qrInput.trim(),
        pricing_plan_id: planId ? Number(planId) : undefined,
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    setSubmitting(true);
    setError('');
    try {
      await api.submitReport({ bike_id: bike.bike_id, description: reportDesc });
      setReportDesc('');
      setShowReport(false);
      setFeedback('Damage report submitted. Thank you for helping keep our fleet safe!');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="container section">Loading bike details...</div>;
  if (!bike) return <div className="container section"><div className="alert alert-error">{error || 'Bike not found'}</div></div>;

  const isAvailable = bike.bike_status === 'available';

  return (
    <div className="container section">
      <Link to="/bikes" className="btn btn-secondary btn-sm" style={{ marginBottom: 20 }}>
        <ArrowLeft size={15} /> Back to Fleet
      </Link>

      {error && <div className="alert alert-error">{error}</div>}
      {feedback && (
        <div className="alert alert-success">
          <CheckCircle2 size={18} />
          <span>{feedback}</span>
          <Link to="/dashboard" style={{ marginLeft: 'auto', fontWeight: 700, textDecoration: 'underline' }}>
            Go to My Rentals
          </Link>
        </div>
      )}

      <div className="grid-2" style={{ gap: 28, alignItems: 'start' }}>
        <div className="card">
          <img
            src={bike.image_url || FALLBACK_IMG}
            alt={bike.model_name}
            style={{ width: '100%', height: 340, objectFit: 'cover' }}
          />
          <div className="card-body">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <span className="badge badge-type">{bike.bike_type}</span>
              <span className={`badge badge-${bike.bike_status}`}>{bike.bike_status}</span>
            </div>
            <h1 style={{ fontSize: '1.8rem', marginBottom: 8 }}>{bike.model_name}</h1>
            <p style={{ color: 'var(--text-muted)', marginBottom: 18 }}>{bike.description}</p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: 14, background: 'var(--surface-alt)', borderRadius: 10 }}>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Hourly Rate</div>
                <div style={{ fontWeight: 800, fontSize: '1.15rem', color: 'var(--primary-dark)' }}>
                  {Number(bike.hourly_rate || 25).toFixed(2)} EGP / hr
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Station</div>
                <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <MapPin size={14} color="var(--primary)" />
                  {bike.station_name || 'On Ride / Unassigned'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Lock State</div>
                <div style={{ fontWeight: 600 }}>{bike.lock_state}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>GPS Coordinates</div>
                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>
                  {bike.lat && bike.lng ? `${bike.lat.toFixed(4)}, ${bike.lng.toFixed(4)}` : 'Station Docked'}
                </div>
              </div>
            </div>

            {bike.qr_image && (
              <div style={{ marginTop: 18, display: 'flex', alignItems: 'center', gap: 16, padding: 14, border: '1px solid var(--border)', borderRadius: 10 }}>
                <img src={bike.qr_image} alt="Bike QR Code" style={{ width: 88, height: 88 }} />
                <div>
                  <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <QrCode size={16} color="var(--primary)" /> {bike.qr_code}
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Scan or enter this QR payload to unlock the smart lock immediately.
                  </p>
                </div>
              </div>
            )}

            <div style={{ marginTop: 18 }}>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', marginBottom: 8 }}>Live Location Map</div>
              <InteractiveMap
                stations={stations}
                bikes={[bike]}
                height={230}
                focusCoords={
                  bike.lat != null && bike.lng != null
                    ? [Number(bike.lat), Number(bike.lng)]
                    : stations.find((s) => String(s.station_id) === String(bike.current_station_id))?.latitude != null
                      ? [
                          Number(stations.find((s) => String(s.station_id) === String(bike.current_station_id)).latitude),
                          Number(stations.find((s) => String(s.station_id) === String(bike.current_station_id)).longitude),
                        ]
                      : null
                }
              />
            </div>

            <button
              className="btn btn-secondary btn-sm"
              style={{ marginTop: 16 }}
              onClick={() => setShowReport((v) => !v)}
            >
              <AlertTriangle size={15} color="var(--warning)" /> Report Bike Damage
            </button>

            {showReport && (
              <form onSubmit={handleSubmitReport} style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
                <div className="form-group">
                  <label className="form-label">Describe the issue</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    required
                    placeholder="e.g., Flat rear tire, loose brake lever..."
                    value={reportDesc}
                    onChange={(e) => setReportDesc(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-danger btn-sm" disabled={submitting}>
                  Submit Damage Report
                </button>
              </form>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card card-body">
            <h2 style={{ fontSize: '1.25rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={18} color="var(--primary)" /> Book Rental Dates & Times
            </h2>
            <form onSubmit={handleBook}>
              <div className="form-group">
                <label className="form-label">Pricing Plan</label>
                <select className="form-control" value={planId} onChange={(e) => setPlanId(e.target.value)}>
                  {plans.map((p) => (
                    <option key={p.pricing_plan_id} value={p.pricing_plan_id}>
                      {p.plan_name} ({p.price} {p.currency_code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Pickup Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  required
                  value={scheduledStart}
                  onChange={(e) => setScheduledStart(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Return Date & Time</label>
                <input
                  type="datetime-local"
                  className="form-control"
                  required
                  value={scheduledEnd}
                  onChange={(e) => setScheduledEnd(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={!isAvailable || submitting}>
                {isAvailable ? 'Book Bike for Selected Time' : `Unavailable (${bike.bike_status})`}
              </button>
            </form>
          </div>

          <div className="card card-body">
            <h2 style={{ fontSize: '1.25rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Unlock size={18} color="var(--primary)" /> Instant QR Unlock
            </h2>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', marginBottom: 12 }}>
              Standing next to this bike? Enter or confirm the QR payload to unlock and start riding immediately.
            </p>
            <div className="form-group">
              <label className="form-label">QR Code Payload</label>
              <input
                className="form-control"
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder="QR-BIKE-XXXX"
              />
            </div>
            <button
              className="btn btn-secondary"
              style={{ width: '100%', borderColor: 'var(--primary)', color: 'var(--primary-dark)' }}
              disabled={!isAvailable || submitting}
              onClick={handleUnlockNow}
            >
              <Unlock size={16} /> Unlock & Start Ride Now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

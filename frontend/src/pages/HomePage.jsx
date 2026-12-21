import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, QrCode, MapPin, ShieldCheck, Zap, Clock, Leaf } from 'lucide-react';
import { api } from '../api/client';
import BikeCard from '../components/BikeCard';
import InteractiveMap from '../components/InteractiveMap';

export default function HomePage() {
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getBikes(), api.getStations(), api.getPricingPlans()])
      .then(([b, s, p]) => {
        setBikes(b);
        setStations(s);
        setPlans(p);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const availableBikes = bikes.filter((b) => b.bike_status === 'available');

  return (
    <div>
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <div className="hero-pill">
              <Zap size={15} /> Smart Urban Mobility Platform
            </div>
            <h1>Unlock a Smart Bike in Seconds. Ride Anywhere.</h1>
            <p>
              Reserve electric, city, and hybrid bikes across Cairo docking stations. Scan the QR code to unlock instantly or schedule your ride ahead of time.
            </p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/bikes" className="btn btn-primary btn-lg">
                <span>Browse Available Bikes</span>
                <ArrowRight size={18} />
              </Link>
              <Link to="/register" className="btn btn-secondary btn-lg">
                Create Free Account
              </Link>
            </div>
            <div style={{ display: 'flex', gap: 28, marginTop: 32, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text)' }}>{availableBikes.length}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Bikes Ready Now</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text)' }}>{stations.length}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Docking Stations</div>
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text)' }}>24/7</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>QR Smart Unlock</div>
              </div>
            </div>
          </div>

          <div className="hero-image-card">
            <img
              src="https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=1100&q=85"
              alt="Smart electric bike in city"
            />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <h2>How VeloCity Works</h2>
              <p style={{ color: 'var(--text-muted)' }}>Simple, automated, and eco-friendly rides in three steps</p>
            </div>
          </div>
          <div className="grid-3">
            <div className="card card-body">
              <div className="brand-icon" style={{ marginBottom: 14 }}>
                <Clock size={20} />
              </div>
              <h3 style={{ marginBottom: 8 }}>1. Search & Reserve</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Filter by bike type, station, and hourly rate. Book your preferred dates and times or pick one nearby.
              </p>
            </div>
            <div className="card card-body">
              <div className="brand-icon" style={{ marginBottom: 14 }}>
                <QrCode size={20} />
              </div>
              <h3 style={{ marginBottom: 8 }}>2. Scan QR & Unlock</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Use the bike&apos;s unique QR code to unlock the smart lock immediately and track your ride live.
              </p>
            </div>
            <div className="card card-body">
              <div className="brand-icon" style={{ marginBottom: 14 }}>
                <Leaf size={20} />
              </div>
              <h3 style={{ marginBottom: 8 }}>3. Dock & Track Impact</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>
                Return your bike to any active station and view your distance, calories burned, and CO2 saved.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <h2>Featured Bikes</h2>
              <p style={{ color: 'var(--text-muted)' }}>Live availability from our docking stations</p>
            </div>
            <Link to="/bikes" className="btn btn-secondary">
              View All Bikes <ArrowRight size={16} />
            </Link>
          </div>

          {loading ? (
            <p style={{ color: 'var(--text-muted)' }}>Loading bikes...</p>
          ) : (
            <div className="grid-3">
              {bikes.slice(0, 3).map((bike) => (
                <BikeCard key={bike.bike_id} bike={bike} />
              ))}
            </div>
          )}
        </div>
      </section>

      {plans.length > 0 && (
        <section className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="section-header">
              <div>
                <h2>Transparent Pricing Plans</h2>
                <p style={{ color: 'var(--text-muted)' }}>Choose pay-per-ride or save with passes</p>
              </div>
            </div>
            <div className="grid-3">
              {plans.map((plan) => (
                <div key={plan.pricing_plan_id} className="card card-body">
                  <span className="badge badge-type" style={{ marginBottom: 10 }}>
                    {plan.plan_type.replaceAll('_', ' ')}
                  </span>
                  <h3>{plan.plan_name}</h3>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: 'var(--primary-dark)', margin: '10px 0' }}>
                    {plan.price} {plan.currency_code}
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    {plan.duration_minutes ? `Includes up to ${plan.duration_minutes} minutes` : 'Flexible duration'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {stations.length > 0 && (
        <section className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="section-header">
              <div>
                <h2>Docking Stations & Live Map</h2>
                <p style={{ color: 'var(--text-muted)' }}>Real-time dock occupancy and bike availability across the city</p>
              </div>
            </div>
            <div style={{ marginBottom: 24 }}>
              <InteractiveMap stations={stations} bikes={bikes} height={380} />
            </div>
            <div className="grid-2">
              {stations.map((st) => (
                <div key={st.station_id} className="card card-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <MapPin size={16} color="var(--primary)" />
                      <strong>{st.station_name}</strong>
                      <span className={`badge badge-${st.station_status}`}>{st.station_status}</span>
                    </div>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{st.location_description}</p>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: '1.2rem', color: 'var(--primary-dark)' }}>
                      {st.available_bikes} / {st.capacity}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>available</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

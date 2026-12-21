import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, QrCode, ArrowRight } from 'lucide-react';

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=900&q=80';

export default function BikeCard({ bike }) {
  return (
    <div className="card bike-card">
      <div className="bike-card-img">
        <img src={bike.image_url || FALLBACK_IMG} alt={bike.model_name} loading="lazy" />
        <div className="bike-card-badges">
          <span className="badge badge-type">{bike.bike_type || 'city'}</span>
          <span className={`badge badge-${bike.bike_status}`}>{bike.bike_status}</span>
        </div>
      </div>

      <div className="card-body" style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <h3 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{bike.model_name || `Bike #${bike.bike_id}`}</h3>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <QrCode size={13} /> {bike.qr_code}
            </span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--primary-dark)' }}>
              {Number(bike.hourly_rate || 25).toFixed(0)} EGP
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>per hour</div>
          </div>
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', flex: 1 }}>
          {bike.description || 'Smart GPS-tracked bike ready for campus and city rides.'}
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.83rem', color: 'var(--text-muted)' }}>
          <MapPin size={14} color="var(--primary)" />
          <span>{bike.station_name || (bike.bike_status === 'rented' ? 'Currently on a ride' : 'Unassigned')}</span>
        </div>

        <Link
          to={`/bikes/${bike.bike_id}`}
          className={`btn ${bike.bike_status === 'available' ? 'btn-primary' : 'btn-secondary'}`}
          style={{ width: '100%', marginTop: 4 }}
        >
          <span>{bike.bike_status === 'available' ? 'Book or Unlock' : 'View Details'}</span>
          <ArrowRight size={15} />
        </Link>
      </div>
    </div>
  );
}

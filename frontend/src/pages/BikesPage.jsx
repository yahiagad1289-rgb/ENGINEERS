import React, { useEffect, useState, useCallback } from 'react';
import { Search, SlidersHorizontal, RotateCcw, Map } from 'lucide-react';
import { api } from '../api/client';
import BikeCard from '../components/BikeCard';
import InteractiveMap from '../components/InteractiveMap';

export default function BikesPage() {
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [bikeType, setBikeType] = useState('');
  const [status, setStatus] = useState('');
  const [stationId, setStationId] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showMap, setShowMap] = useState(true);

  const loadBikes = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getBikes({
        search: search.trim(),
        bike_type: bikeType,
        status,
        station_id: stationId,
        max_price: maxPrice,
      });
      setBikes(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, bikeType, status, stationId, maxPrice]);

  useEffect(() => {
    api.getStations().then(setStations).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(loadBikes, 200);
    return () => clearTimeout(t);
  }, [loadBikes]);

  const resetFilters = () => {
    setSearch('');
    setBikeType('');
    setStatus('');
    setStationId('');
    setMaxPrice('');
  };

  return (
    <div className="container section">
      <div className="section-header">
        <div>
          <h1>Browse Smart Bikes</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Search by model, QR code, or station and filter by type, availability, and hourly price.
          </p>
        </div>
      </div>

      <div className="card card-body" style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14, fontWeight: 700, fontSize: '0.95rem' }}>
          <SlidersHorizontal size={16} color="var(--primary)" />
          <span>Search & Filter Fleet</span>
        </div>
        <div className="grid-4" style={{ gap: 12 }}>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: 13, color: 'var(--text-muted)' }} />
            <input
              className="form-control"
              style={{ paddingLeft: 36 }}
              placeholder="Search model, QR, station..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="form-control" value={bikeType} onChange={(e) => setBikeType(e.target.value)}>
            <option value="">All Bike Types</option>
            <option value="electric">Electric</option>
            <option value="city">City</option>
            <option value="hybrid">Hybrid</option>
            <option value="mountain">Mountain</option>
          </select>

          <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Availability</option>
            <option value="available">Available Only</option>
            <option value="rented">Rented</option>
            <option value="maintenance">Maintenance</option>
            <option value="damaged">Damaged</option>
          </select>

          <select className="form-control" value={stationId} onChange={(e) => setStationId(e.target.value)}>
            <option value="">All Stations</option>
            {stations.map((s) => (
              <option key={s.station_id} value={s.station_id}>
                {s.station_name}
              </option>
            ))}
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ fontSize: '0.85rem', fontWeight: 600 }}>Max Hourly Rate (EGP):</label>
            <input
              type="number"
              min="0"
              className="form-control"
              style={{ width: 120 }}
              placeholder="Any"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setShowMap((v) => !v)}>
              <Map size={14} /> {showMap ? 'Hide Map' : 'Show Map'}
            </button>
            <button className="btn btn-secondary btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
          </div>
        </div>
      </div>

      {showMap && stations.length > 0 && (
        <div style={{ marginBottom: 28 }}>
          <InteractiveMap
            stations={stations}
            bikes={bikes}
            height={340}
            onSelectStation={(id) => setStationId(id)}
          />
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <p style={{ color: 'var(--text-muted)' }}>Loading bikes...</p>
      ) : bikes.length === 0 ? (
        <div className="card card-body" style={{ textAlign: 'center', padding: 40 }}>
          <h3 style={{ marginBottom: 8 }}>No bikes match your filters</h3>
          <p style={{ color: 'var(--text-muted)', marginBottom: 16 }}>Try clearing your search or selecting another station.</p>
          <button className="btn btn-primary" onClick={resetFilters}>Show All Bikes</button>
        </div>
      ) : (
        <div className="grid-3">
          {bikes.map((bike) => (
            <BikeCard key={bike.bike_id} bike={bike} />
          ))}
        </div>
      )}
    </div>
  );
}

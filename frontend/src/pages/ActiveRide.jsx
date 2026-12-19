import { useState, useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";
import api from "../api/client"; // change "client" if your api file has a different name

// Fixes the missing marker icon
L.Marker.prototype.options.icon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// Replace these with the formulas from the Milestone 4 PDF
const CO2_KG_PER_KM = 0.21;
const CALORIES_PER_KM = 30;

// Distance in km between two GPS points
function haversine([lat1, lon1], [lat2, lon2]) {
  const R = 6371;
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

// Keeps the map centred on the user
function Recenter({ position }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position);
  }, [position, map]);
  return null;
}

export default function ActiveRide() {
  const [seconds, setSeconds] = useState(0);
  const [position, setPosition] = useState(null);
  const [distance, setDistance] = useState(0);
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState("");
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const lastPoint = useRef(null);

  // Start time is saved so a refresh doesn't reset the timer
  const startTime = useRef(
    Number(localStorage.getItem("rideStart")) || Date.now()
  );
  useEffect(() => {
    localStorage.setItem("rideStart", startTime.current);
  }, []);

  // Timer
  useEffect(() => {
    const t = setInterval(
      () => setSeconds(Math.floor((Date.now() - startTime.current) / 1000)),
      1000
    );
    return () => clearInterval(t);
  }, []);

  // GPS + distance
  useEffect(() => {
    if (!navigator.geolocation) {
      setError("Location is not supported on this device.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        const point = [p.coords.latitude, p.coords.longitude];
        if (lastPoint.current) {
          const d = haversine(lastPoint.current, point);
          if (d > 0.003) {
            setDistance((prev) => prev + d);
            lastPoint.current = point;
          }
        } else {
          lastPoint.current = point;
        }
        setPosition(point);
      },
      () => setError("Please allow location access."),
      { enableHighAccuracy: true }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  // Stations for the return dropdown
  useEffect(() => {
    api
      .get("/stations")
      .then((r) => setStations(r.data))
      .catch(() => setError("Could not load stations."));
  }, []);

  async function endRide() {
    setError("");
    try {
      const r = await api.post("/rides/end", {
        returnStationId: stationId,
        distance,
      });
      localStorage.removeItem("rideStart");
      setSummary({
        distance: r.data.distance ?? distance,
        co2: r.data.co2 ?? distance * CO2_KG_PER_KM,
        calories: r.data.calories ?? distance * CALORIES_PER_KM,
        seconds,
      });
    } catch (e) {
      setError(e.response?.data?.message || "Could not end the ride.");
    }
  }

  if (summary) {
    return (
      <div style={{ padding: 16 }}>
        <h2>Ride Summary</h2>
        <p>Duration: {Math.floor(summary.seconds / 60)} min</p>
        <p>Distance: {Number(summary.distance).toFixed(2)} km</p>
        <p>CO₂ saved: {Number(summary.co2).toFixed(2)} kg</p>
        <p>Calories: {Math.round(summary.calories)}</p>
        <a href="/stations">Back to stations</a>
      </div>
    );
  }

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div style={{ padding: 16 }}>
      <h2>Time: {mm}:{ss}</h2>
      <p>Distance: {distance.toFixed(2)} km</p>

      {position ? (
        <MapContainer center={position} zoom={16} style={{ height: 300 }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker position={position} />
          <Recenter position={position} />
        </MapContainer>
      ) : (
        <p>Finding your location...</p>
      )}

      <select value={stationId} onChange={(e) => setStationId(e.target.value)}>
        <option value="">Select return station</option>
        {stations.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <button disabled={!stationId} onClick={endRide}>End Ride</button>
      {error && <p style={{ color: "red" }}>{error}</p>}
    </div>
  );
}
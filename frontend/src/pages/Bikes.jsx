
import { useEffect, useState } from "react";
import api from "../api/client";

export default function Bikes() {
  const [bikes, setBikes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBikes = async () => {
      try {
        const response = await api.get("/bikes");
        setBikes(response.data);
      } catch (err) {
        console.error("Error fetching bikes:", err);
        setError("Could not load bikes. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchBikes();
  }, []);

  if (loading) return <div className="bikes-page">Loading bikes...</div>;
  if (error) return <div className="bikes-page">{error}</div>;

  return (
    <div className="bikes-page">
      <h1>Available Bikes</h1>
      <p>Check the bikes available at each station.</p>

      <div className="bikes-grid">
        {bikes.length > 0 ? (
          bikes.map((bike) => (
            <div className="bike-card" key={bike.bike_id}>
              <h2>Bike #{bike.bike_id}</h2>
              <p>QR Code: {bike.qr_code}</p>
              <p>
                Status: <strong>{bike.bike_status}</strong>
              </p>
              <p>Station: {bike.station_name || "Not assigned"}</p>
            </div>
          ))
        ) : (
          <p>No bikes found.</p>
        )}
      </div>
    </div>
  );
}

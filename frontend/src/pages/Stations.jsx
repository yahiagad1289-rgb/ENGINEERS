
import { useEffect, useState } from "react";
import api from "../api/client";

export default function Stations() {
  const [stations, setStations] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchStations = async () => {
      try {
        const response = await api.get("/stations");
        setStations(response.data);
      } catch (err) {
        console.error("Error fetching stations:", err);
        setError("Could not load stations. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchStations();
  }, []);

  const filteredStations = stations.filter((station) =>
    station.station_name
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  if (loading) {
    return <div className="stations-page">Loading stations...</div>;
  }

  if (error) {
    return <div className="stations-page">{error}</div>;
  }

  return (
    <div className="stations-page">
      <h1>Bike Stations</h1>
      <p>Find a nearby station and check available bikes.</p>

      <input
        type="text"
        placeholder="Search stations..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="station-search"
      />

      <div className="stations-grid">
        {filteredStations.length > 0 ? (
          filteredStations.map((station) => (
            <div className="station-card" key={station.station_id}>
              <h2>{station.station_name}</h2>

              <p>{station.location_description}</p>

              <p>
                Available bikes: <strong>{station.available_bikes}</strong>
              </p>

              <p>
                Status: <strong>{station.station_status}</strong>
              </p>
            </div>
          ))
        ) : (
          <p>No stations found.</p>
        )}
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import api from "../api/client";

export default function History() {
    const [rentals, setRentals] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        async function fetchHistory() {
            try {
                const response = await api.get("/rentals/history");

                const data = response.data;
                const rides = Array.isArray(data)
                    ? data
                    : data.rentals;

                if (!Array.isArray(rides)) {
                    throw new Error("Unexpected response");
                }

                setRentals(rides);
            } catch {
                setError("Failed to load rental history.");
            } finally {
                setLoading(false);
            }
        }

        fetchHistory();
    }, []);

    return (
        <div style={{ padding: "20px" }}>
            <h1>Rental History</h1>
            <p>View your previous bike rides.</p>

            {loading && <p>Loading...</p>}
            {error && <p>{error}</p>}

            {!loading && !error && rentals.length === 0 && (
                <p>No previous rides found.</p>
            )}

            {rentals.map((ride, index) => (
                <div
                    key={ride.rental_id ?? index}
                    style={{
                        background: "#F7F5F0",
                        border: "1px solid #B8812A",
                        borderRadius: "10px",
                        padding: "15px",
                        marginBottom: "12px"
                    }}
                >
                    <h3>Ride {ride.rental_id ?? index + 1}</h3>
                    <p>Bike: {ride.bike_id ?? "—"}</p>
                    <p>Distance: {ride.distance_km ?? "—"} km</p>
                    <p>Status: {ride.status ?? "—"}</p>
                </div>
            ))}
        </div>
    );
}
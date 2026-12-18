import { useEffect, useState } from "react";
import axios from "axios";

export default function Profile() {
  const [profile, setProfile] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: ""
  });

  const [stats, setStats] = useState(null);
  const [message, setMessage] = useState("");

  const API = "http://localhost:3000/api/users";

  const headers = {
    Authorization: `Bearer ${localStorage.getItem("token")}`
  };

  useEffect(() => {
    axios.get(`${API}/me`, { headers })
      .then(res => setProfile(res.data))
      .catch(() => setMessage("Failed to load profile"));

    axios.get(`${API}/me/stats`, { headers })
      .then(res => setStats(res.data))
      .catch(() => setStats(null));
  }, []);

  function handleChange(e) {
    setProfile({
      ...profile,
      [e.target.name]: e.target.value
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      await axios.patch(`${API}/me`, {
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone
      }, { headers });

      setMessage("Profile updated successfully");
    } catch {
      setMessage("Failed to update profile");
    }
  }

  return (
    <div>
      <h1>My Profile</h1>
      <p>View and update your personal information.</p>

      <form onSubmit={handleSubmit}>
        <label>First Name</label>
        <input
          name="first_name"
          value={profile.first_name || ""}
          onChange={handleChange}
          required
        />

        <label>Last Name</label>
        <input
          name="last_name"
          value={profile.last_name || ""}
          onChange={handleChange}
          required
        />

        <label>Email</label>
        <input
          type="email"
          value={profile.email || ""}
          disabled
        />

        <label>Phone Number</label>
        <input
          name="phone"
          value={profile.phone || ""}
          onChange={handleChange}
        />

        <button type="submit">Save Changes</button>
      </form>

      <p>{message}</p>

      <h2>Personal Statistics</h2>

      {stats ? (
        <div>
          <p>Total Rides: {stats.total_rides ?? "N/A"}</p>
          <p>Total Distance: {stats.total_distance ?? "N/A"}</p>
          <p>CO₂ Saved: {stats.co2_saved ?? "N/A"}</p>
          <p>Calories Burned: {stats.calories_burned ?? "N/A"}</p>
        </div>
      ) : (
        <p>Statistics unavailable.</p>
      )}
    </div>
  );
}
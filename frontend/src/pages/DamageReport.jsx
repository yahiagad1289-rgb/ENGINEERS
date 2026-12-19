import { useState } from "react";
import axios from "axios";

export default function DamageReport() {
  const [bikeId, setBikeId] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    try {
      await axios.post(
        "http://localhost:3000/api/reports",
        {
          bike_id: Number(bikeId),
          description: description
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`
          }
        }
      );

      setMessage("Report submitted successfully");
      setBikeId("");
      setDescription("");
    } catch {
      setMessage("Failed to submit report");
    }
  }

  return (
    <div>
      <h1>Report Bike Damage</h1>

      <form onSubmit={handleSubmit}>
        <label>Bike ID</label>
        <input
          type="number"
          min="1"
          value={bikeId}
          onChange={e => setBikeId(e.target.value)}
          required
        />

        <label>Damage Description</label>
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          required
        />

        <button type="submit">Submit Report</button>
      </form>

      <p>{message}</p>
    </div>
  );
}
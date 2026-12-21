// Ride statistics. The assumptions are documented in the README.
const AVERAGE_SPEED_KMH = 15;   // used only when no GPS/station data is available
const CO2_KG_PER_KM = 0.12;     // average passenger car emissions avoided per km
const KCAL_PER_KM = 40;         // moderate-effort cycling

function haversineKm(lat1, lng1, lat2, lng2) {
  const toRad = (d) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

const isNum = (v) => v !== null && v !== undefined && Number.isFinite(Number(v));

// start / end = { lat, lng } or null. minutes = ride duration.
function computeTripMetrics({ start, end, minutes }) {
  let distance;
  let source;
  if (start && end && isNum(start.lat) && isNum(start.lng) && isNum(end.lat) && isNum(end.lng)) {
    distance = haversineKm(Number(start.lat), Number(start.lng), Number(end.lat), Number(end.lng));
    source = 'gps';
  } else {
    distance = (Math.max(minutes, 0) / 60) * AVERAGE_SPEED_KMH;
    source = 'estimated';
  }
  const distance_km = Math.round(distance * 100) / 100;
  return {
    distance_km,
    co2_saved_kg: Math.round(distance_km * CO2_KG_PER_KM * 1000) / 1000,
    calories_burned: Math.round(distance_km * KCAL_PER_KM * 10) / 10,
    distance_source: source,
  };
}

module.exports = { haversineKm, computeTripMetrics, AVERAGE_SPEED_KMH, CO2_KG_PER_KM, KCAL_PER_KM };

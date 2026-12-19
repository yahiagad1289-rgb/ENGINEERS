import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";

import api from "../api/client";
import "./Unlock.css";

// The API needs a pricing plan id when a bike is unlocked.
// Set VITE_PRICING_PLAN_ID in frontend/.env if your plan is not number 1.
const PRICING_PLAN_ID = Number(import.meta.env.VITE_PRICING_PLAN_ID) || 1;

const SCANNER_ELEMENT_ID = "qr-reader";

// Turns an Axios error into a short message a rider can understand.
function getUnlockErrorMessage(error) {
  // No response at all means the request never reached the server.
  if (!error.response) {
    return "No internet connection. Unlocking a bike needs internet, so please try again when you are online.";
  }

  const status = error.response.status;
  const serverMessage = String(error.response.data?.message || "");

  if (status === 400) {
    return "That QR code is not valid for this bike. Check the code or scan the QR code on the bike again.";
  }

  if (status === 409) {
    if (serverMessage.toLowerCase().includes("active rental")) {
      return "You already have a ride in progress. End it before unlocking another bike.";
    }
    return "This bike is not available right now. Someone else may have taken it, so please choose another bike.";
  }

  if (status === 404) {
    return "We could not find this bike. Please go back and choose a bike again.";
  }

  return "Something went wrong while unlocking the bike. Please try again.";
}

export default function Unlock() {
  const { bikeId } = useParams();
  const navigate = useNavigate();

  const [mode, setMode] = useState("scan"); // "scan" or "manual"
  const [manualCode, setManualCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [cameraNotice, setCameraNotice] = useState("");
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const scannerRef = useRef(null);
  const busyRef = useRef(false); // stops the scanner from sending the same code many times

  // Keep track of the internet connection.
  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);

    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Sends the unlock request. Used by both the scanner and the manual form.
  async function unlockWithCode(code) {
    const cleanCode = code.trim();

    if (!cleanCode) {
      setError("Please enter the bike code.");
      return;
    }

    if (busyRef.current) return;
    busyRef.current = true;

    setError("");

    if (!navigator.onLine) {
      setError(
        "You are offline. Unlocking a bike needs internet, so please connect and try again."
      );
      busyRef.current = false;
      return;
    }

    // Pause the camera while the request is running.
    try {
      scannerRef.current?.pause(true);
    } catch {
      // The scanner was not running, nothing to pause.
    }

    setLoading(true);

    try {
      const response = await api.post(`/bikes/${bikeId}/unlock`, {
        qr_code: cleanCode,
        pricing_plan_id: PRICING_PLAN_ID,
      });

      const rental = response.data.rental;

      // Save what the ride page needs, so a refresh does not lose the ride.
      const startTime = rental?.start_time
        ? new Date(rental.start_time).getTime()
        : Date.now();

      localStorage.setItem("rideStart", String(startTime));
      localStorage.setItem(
        "activeRental",
        JSON.stringify({
          rental_id: rental?.rental_id,
          bike_id: Number(bikeId),
        })
      );

      navigate("/ride", { state: { rental, bikeId } });
    } catch (err) {
      setError(getUnlockErrorMessage(err));
      setLoading(false);
      busyRef.current = false;
    }
  }

  // Start the camera when the page is in "scan" mode.
  useEffect(() => {
    if (mode !== "scan") return undefined;

    const scanner = new Html5Qrcode(SCANNER_ELEMENT_ID);
    scannerRef.current = scanner;

    const startPromise = scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 220, height: 220 } },
      (decodedText) => unlockWithCode(decodedText),
      () => {} // called for every frame without a QR code, ignore it
    );

    startPromise.catch(() => {
      setCameraNotice(
        "The camera could not start. Allow camera access in your browser, or enter the code by hand."
      );
      setMode("manual");
    });

    // Stop the camera when we leave the page or switch to manual entry.
    return () => {
      startPromise
        .then(() => scanner.stop())
        .then(() => scanner.clear())
        .catch(() => {});
      scannerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, bikeId]);

  function handleManualSubmit(event) {
    event.preventDefault();
    unlockWithCode(manualCode);
  }

  function scanAgain() {
    setError("");
    busyRef.current = false;

    try {
      scannerRef.current?.resume();
    } catch {
      // The scanner was not paused.
    }
  }

  function switchMode(newMode) {
    setError("");
    setCameraNotice("");
    busyRef.current = false;
    setMode(newMode);
  }

  if (!bikeId || Number.isNaN(Number(bikeId))) {
    return (
      <div className="unlock-page">
        <h1>Unlock bike</h1>
        <p className="unlock-error" role="alert">
          No bike was selected. Please choose a bike first.
        </p>
        <Link to="/stations" className="unlock-link">
          Back to stations
        </Link>
      </div>
    );
  }

  return (
    <div className="unlock-page">
      <h1>Unlock bike #{bikeId}</h1>

      {!isOnline && (
        <p className="unlock-offline" role="status">
          You are offline. Unlocking a bike needs internet.
        </p>
      )}

      {cameraNotice && (
        <p className="unlock-notice" role="status">
          {cameraNotice}
        </p>
      )}

      {mode === "scan" ? (
        <>
          <p>Scan the QR code on the bike.</p>
          <div id={SCANNER_ELEMENT_ID} className="unlock-scanner" />
          <button
            type="button"
            className="unlock-button unlock-button-secondary"
            onClick={() => switchMode("manual")}
            disabled={loading}
          >
            Enter code
          </button>
        </>
      ) : (
        <form onSubmit={handleManualSubmit} className="unlock-form">
          <label htmlFor="bike-code">Bike code (printed under the QR code)</label>
          <input
            id="bike-code"
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Example: QR-BIKE-0001"
            autoComplete="off"
            disabled={loading}
          />
          <button
            type="submit"
            className="unlock-button"
            disabled={loading || !isOnline}
          >
            {loading ? "Unlocking..." : "Unlock bike"}
          </button>
          <button
            type="button"
            className="unlock-button unlock-button-secondary"
            onClick={() => switchMode("scan")}
            disabled={loading}
          >
            Scan QR code instead
          </button>
        </form>
      )}

      {loading && <p role="status">Unlocking your bike...</p>}

      {error && (
        <div className="unlock-error" role="alert">
          <p>{error}</p>
          {mode === "scan" && (
            <button
              type="button"
              className="unlock-button unlock-button-secondary"
              onClick={scanAgain}
            >
              Scan again
            </button>
          )}
        </div>
      )}

      <Link to="/stations" className="unlock-link">
        Cancel
      </Link>
    </div>
  );
}
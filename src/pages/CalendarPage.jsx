import { useEffect, useState } from "react";
import FacilityCalendar from "../FacilityCalendar.jsx";
import { request } from "../api.js";

export default function CalendarPage() {
  const [facilities, setFacilities] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await request("/facilities");
        if (!cancelled) setFacilities(Array.isArray(data) ? data : []);
      } catch {
        if (!cancelled) setFacilities([]);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  function onPickSlot(facilityId, startIso, endIso) {
    setMessage(`Selected slot. Go to facility details to book: ${facilityId}`);
    // We keep booking creation on Facility Details page for now.
    // (Could be extended to inline booking here too.)
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Calendar</h1>
          <div className="muted">Weekly availability per facility.</div>
        </div>
      </div>

      {message && <div className="toast">{message}</div>}

      <FacilityCalendar facilities={facilities} request={request} onPickSlot={onPickSlot} />
    </div>
  );
}


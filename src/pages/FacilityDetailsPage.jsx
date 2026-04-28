import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import FacilityCalendar from "../FacilityCalendar.jsx";
import { request } from "../api.js";
import { useAuth } from "../auth.jsx";

function toIsoLocal(value) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
function toRfc3339(value) {
  return new Date(value).toISOString();
}

export default function FacilityDetailsPage() {
  const { id } = useParams();
  const { token } = useAuth();

  const [facility, setFacility] = useState(null);
  const [facilities, setFacilities] = useState([]);
  const [message, setMessage] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [bookingForm, setBookingForm] = useState({ facility_id: id, start_time: "", end_time: "" });

  useEffect(() => {
    setBookingForm((b) => ({ ...b, facility_id: id }));
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setErr("");
      try {
        const [f, list] = await Promise.all([request(`/facilities/${id}`), request("/facilities")]);
        if (!cancelled) {
          setFacility(f || null);
          setFacilities(Array.isArray(list) ? list : []);
        }
      } catch (e) {
        if (!cancelled) setErr(e.message || "Failed to load facility");
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const title = facility?.name || "Facility";

  const facilitySelectList = useMemo(() => {
    const list = Array.isArray(facilities) ? facilities : [];
    if (!list.length && facility) return [facility];
    return list;
  }, [facilities, facility]);

  function onPickSlot(facility_id, startIso, endIso) {
    setBookingForm({
      facility_id,
      start_time: toIsoLocal(startIso),
      end_time: toIsoLocal(endIso),
    });
    setMessage("Slot selected. Review times then click Book.");
  }

  async function onCreateBooking(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      await request("/bookings", {
        token,
        method: "POST",
        body: {
          facility_id: bookingForm.facility_id,
          start_time: toRfc3339(bookingForm.start_time),
          end_time: toRfc3339(bookingForm.end_time),
        },
      });
      setMessage("Booking created.");
    } catch (e2) {
      setMessage(e2.message || "Booking failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="crumbs">
            <Link to="/facilities" className="crumb">
              Facilities
            </Link>
            <span className="crumb-sep">/</span>
            <span className="crumb">{title}</span>
          </div>
          <h1>{title}</h1>
          <div className="muted">
            {facility ? (
              <>
                <span className="pill">{facility.type}</span>{" "}
                <span className="pill subtle">cap {facility.capacity}</span>{" "}
                {facility.location && <><span className="pill subtle">📍 {facility.location}</span>{" "}</>}
                <span className={`pill ${facility.status === "active" ? "ok" : "warn"}`}>{facility.status}</span>
              </>
            ) : (
              "Loading…"
            )}
          </div>
        </div>
      </div>

      {err && <div className="toast danger">{err}</div>}
      {message && <div className="toast">{message}</div>}

      <div className="grid2">
        <section className="panel">
          <h2>Book this facility</h2>
          <form className="form" onSubmit={onCreateBooking}>
            <label>Facility</label>
            <select value={bookingForm.facility_id} onChange={(e) => setBookingForm({ ...bookingForm, facility_id: e.target.value })} required>
              {facilitySelectList.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.type})
                </option>
              ))}
            </select>
            <label>Start</label>
            <input type="datetime-local" value={bookingForm.start_time} onChange={(e) => setBookingForm({ ...bookingForm, start_time: e.target.value })} required />
            <label>End</label>
            <input type="datetime-local" value={bookingForm.end_time} onChange={(e) => setBookingForm({ ...bookingForm, end_time: e.target.value })} required />
            <button className="btn primary" disabled={loading || !token}>
              Book
            </button>
            {!token && <div className="muted">Login to create bookings.</div>}
          </form>
        </section>

        <FacilityCalendar facilities={facilitySelectList} request={request} onPickSlot={onPickSlot} defaultFacilityId={id} compact />
      </div>
    </div>
  );
}


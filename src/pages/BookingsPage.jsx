import { useCallback, useEffect, useMemo, useState } from "react";
import { request } from "../api.js";
import { useAuth } from "../auth.jsx";

function toIsoLocal(value) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export default function BookingsPage() {
  const { token, role } = useAuth();
  const [myBookings, setMyBookings] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [facilities, setFacilities] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const facilityMap = useMemo(() => {
    const list = Array.isArray(facilities) ? facilities : [];
    return Object.fromEntries(list.map((f) => [f.id, f.name]));
  }, [facilities]);

  const refresh = useCallback(async () => {
    if (!token) return;
    const [mine, all, facs] = await Promise.all([
      request("/bookings/me", { token }).catch(() => []),
      request("/bookings", { token }).catch(() => []),
      request("/facilities").catch(() => []),
    ]);
    setMyBookings(Array.isArray(mine) ? mine : []);
    setAllBookings(Array.isArray(all) ? all : []);
    setFacilities(Array.isArray(facs) ? facs : []);
  }, [token]);

  useEffect(() => {
    refresh().catch(() => {});
  }, [refresh]);

  async function onCancel(id) {
    setLoading(true);
    setMessage("");
    try {
      await request(`/bookings/${id}`, { token, method: "DELETE" });
      await refresh();
      setMessage("Booking cancelled.");
    } catch (e) {
      setMessage(e.message || "Cancel failed");
    } finally {
      setLoading(false);
    }
  }

  async function onApprove(id) {
    setLoading(true);
    setMessage("");
    try {
      await request(`/bookings/${id}/approve`, { token, method: "PUT" });
      await refresh();
      setMessage("Booking approved.");
    } catch (e) {
      setMessage(e.message || "Approve failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Bookings</h1>
          <div className="muted">Manage your reservations and approvals.</div>
        </div>
      </div>

      {message && <div className="toast">{message}</div>}
      {!token && <div className="toast danger">Please login to view bookings.</div>}

      {token && (
        <div className="grid2">
          <section className="panel">
            <h2>My bookings</h2>
            <div className="list">
              {(Array.isArray(myBookings) ? myBookings : []).map((b) => (
                <div className="row" key={b.id}>
                  <div className="row-main">
                    <div className="row-title">{facilityMap[b.facility_id] || b.facility_id}</div>
                    <div className="muted">
                      {toIsoLocal(b.start_time)} → {toIsoLocal(b.end_time)}
                    </div>
                  </div>
                  <div className="row-side">
                    <span className={`pill ${b.status === "approved" ? "ok" : b.status === "pending" ? "warn" : ""}`}>{b.status}</span>
                    {b.status !== "cancelled" && (
                      <button className="btn danger" onClick={() => onCancel(b.id)} disabled={loading}>
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {!myBookings?.length && <div className="empty muted">No bookings yet.</div>}
            </div>
          </section>

          {(role === "admin" || role === "teacher") && (
            <section className="panel">
              <h2>All bookings (approve)</h2>
              <div className="list">
                {(Array.isArray(allBookings) ? allBookings : []).map((b) => (
                  <div className="row" key={b.id}>
                    <div className="row-main">
                      <div className="row-title">{facilityMap[b.facility_id] || b.facility_id}</div>
                      <div className="muted">
                        {toIsoLocal(b.start_time)} → {toIsoLocal(b.end_time)}
                      </div>
                    </div>
                    <div className="row-side">
                      <span className={`pill ${b.status === "approved" ? "ok" : b.status === "pending" ? "warn" : ""}`}>{b.status}</span>
                      <button className="btn" onClick={() => onApprove(b.id)} disabled={loading || b.status === "approved"}>
                        Approve
                      </button>
                      {role === "admin" && b.status !== "cancelled" && (
                        <button className="btn danger" onClick={() => onCancel(b.id)} disabled={loading}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {!allBookings?.length && <div className="empty muted">No bookings to show.</div>}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}


import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { request } from "../api.js";
import { useAuth } from "../auth.jsx";

export default function FacilitiesPage() {
  const { token, role } = useAuth();
  const [facilities, setFacilities] = useState([]);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [facilityForm, setFacilityForm] = useState({ name: "", type: "room", capacity: 1, location: "" });

  const refresh = useCallback(async () => {
    setErr("");
    const data = await request("/facilities");
    setFacilities(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    let cancelled = false;
    refresh().catch((e) => {
      if (!cancelled) setErr(e.message || "Failed to load facilities");
    });
    return () => {
      cancelled = true;
    };
  }, [refresh]);

  async function onDeleteFacility(id) {
    if (!window.confirm("Delete this facility? This cannot be undone.")) return;
    setLoading(true);
    setMessage("");
    try {
      await request(`/facilities/${id}`, { token, method: "DELETE" });
      await refresh();
      setMessage("Facility deleted.");
    } catch (e2) {
      setMessage(e2.message || "Delete failed");
    } finally {
      setLoading(false);
    }
  }

  async function onCreateFacility(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      await request("/facilities", {
        token,
        method: "POST",
        body: { ...facilityForm, capacity: Number(facilityForm.capacity) },
      });
      setFacilityForm({ name: "", type: "room", capacity: 1, location: "" });
      await refresh();
      setMessage("Facility created.");
    } catch (e2) {
      setMessage(e2.message || "Create failed");
    } finally {
      setLoading(false);
    }
  }

  const filtered = useMemo(() => {
    const list = Array.isArray(facilities) ? facilities : [];
    const s = q.trim().toLowerCase();
    if (!s) return list;
    return list.filter((f) => `${f.name} ${f.type} ${f.status}`.toLowerCase().includes(s));
  }, [facilities, q]);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>Facilities</h1>
          <div className="muted">Browse rooms, labs, and equipment.</div>
        </div>
        <div className="page-actions">
          <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search facilities…" />
        </div>
      </div>

      {err && <div className="toast danger">{err}</div>}
      {message && <div className="toast">{message}</div>}

      <div className="grid2">
        <section className="panel">
          <h2>Available facilities</h2>
          <div className="cards" style={{ marginTop: 10 }}>
            {filtered.map((f) => (
              <div key={f.id} className="card2-wrapper" style={{ position: "relative" }}>
                <Link className="card-link" to={`/facilities/${f.id}`}>
                  <div className="card2">
                    <div className="card2-title">{f.name}</div>
                    <div className="card2-meta">
                      <span className="pill">{f.type}</span>
                      <span className="pill subtle">cap {f.capacity}</span>
                      {f.location && <span className="pill subtle">📍 {f.location}</span>}
                      <span className={`pill ${f.status === "active" ? "ok" : "warn"}`}>{f.status}</span>
                    </div>
                  </div>
                </Link>
                {role === "admin" && (
                  <button
                    className="btn danger"
                    style={{ position: "absolute", top: 8, right: 8 }}
                    disabled={loading}
                    onClick={(e) => { e.preventDefault(); onDeleteFacility(f.id); }}
                    title="Delete facility"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
            {!filtered.length && (
              <div className="empty">
                <div className="empty-title">No facilities found</div>
                <div className="muted">Try a different search term.</div>
              </div>
            )}
          </div>
        </section>

        {role === "admin" ? (
          <section className="panel">
            <h2>Add facility (admin)</h2>
            <form className="form" onSubmit={onCreateFacility}>
              <label>Name</label>
              <input
                value={facilityForm.name}
                onChange={(e) => setFacilityForm({ ...facilityForm, name: e.target.value })}
                placeholder="e.g., Room A"
                required
              />
              <label>Type</label>
              <select value={facilityForm.type} onChange={(e) => setFacilityForm({ ...facilityForm, type: e.target.value })}>
                <option value="room">room</option>
                <option value="lab">lab</option>
                <option value="equipment">equipment</option>
              </select>
              <label>Capacity</label>
              <input
                type="number"
                min="1"
                value={facilityForm.capacity}
                onChange={(e) => setFacilityForm({ ...facilityForm, capacity: e.target.value })}
                required
              />
              <label>Location</label>
              <input
                value={facilityForm.location}
                onChange={(e) => setFacilityForm({ ...facilityForm, location: e.target.value })}
                placeholder="e.g., Building A, Floor 2, Room 201"
              />
              <button className="btn primary" disabled={loading || !token}>
                Create
              </button>
              {!token && <div className="muted">Login as admin to add facilities.</div>}
            </form>
          </section>
        ) : (
          <section className="panel">
            <h2>Admin actions</h2>
            <div className="muted">Only admins can add or manage facilities.</div>
          </section>
        )}
      </div>
    </div>
  );
}


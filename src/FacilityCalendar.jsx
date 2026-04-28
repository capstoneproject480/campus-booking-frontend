import { useEffect, useMemo, useState } from "react";

function startOfWeek(d) {
  const date = new Date(d);
  // Monday as first day of week
  const day = (date.getDay() + 6) % 7;
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - day);
  return date;
}

function addDays(d, n) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function pad2(n) {
  return String(n).padStart(2, "0");
}

function fmtDayLabel(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function overlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function minutesSinceMidnight(d) {
  return d.getHours() * 60 + d.getMinutes();
}

export default function FacilityCalendar({
  facilities,
  request,
  onPickSlot,
  defaultFacilityId = "",
  compact = false,
}) {
  const [facilityId, setFacilityId] = useState(defaultFacilityId);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date()));
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const [selectStart, setSelectStart] = useState(null); // Date
  const [hover, setHover] = useState(null); // { dayIdx:number, minute:number } | null

  useEffect(() => {
    if (!facilityId && Array.isArray(facilities) && facilities.length) {
      setFacilityId(facilities[0].id);
    }
  }, [facilityId, facilities]);

  const range = useMemo(() => {
    const from = new Date(weekStart);
    const to = addDays(from, 7);
    return { from, to };
  }, [weekStart]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!facilityId) return;
      setLoading(true);
      setErr("");
      try {
        const from = range.from.toISOString();
        const to = range.to.toISOString();
        const data = await request(`/facilities/${facilityId}/bookings?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
        if (!cancelled) setBlocks(Array.isArray(data) ? data : []);
      } catch (e) {
        if (!cancelled) {
          setBlocks([]);
          setErr(e.message || "Failed to load calendar");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [facilityId, range.from, range.to, request]);

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const dayStartMin = 8 * 60;
  const dayEndMin = 20 * 60;
  const pxPerMin = compact ? 0.78 : 1.15;
  const stepMin = 30;
  const totalHeight = (dayEndMin - dayStartMin) * pxPerMin;

  const parsedBlocks = useMemo(() => {
    return (Array.isArray(blocks) ? blocks : [])
      .map((b) => ({
        id: b.id,
        start: new Date(b.start_time),
        end: new Date(b.end_time),
        status: b.status,
      }))
      .filter((b) => !Number.isNaN(b.start.getTime()) && !Number.isNaN(b.end.getTime()));
  }, [blocks]);

  const dayBlocks = useMemo(() => {
    const byDay = days.map(() => []);
    for (const b of parsedBlocks) {
      days.forEach((d, idx) => {
        if (sameDay(d, b.start) || sameDay(d, b.end) || overlap(b.start, b.end, d, addDays(d, 1))) {
          // We only render the part inside this day.
          const dayStart = new Date(d);
          dayStart.setHours(0, 0, 0, 0);
          const dayEnd = addDays(dayStart, 1);
          const s = new Date(Math.max(b.start.getTime(), dayStart.getTime()));
          const e = new Date(Math.min(b.end.getTime(), dayEnd.getTime()));
          byDay[idx].push({ ...b, start: s, end: e });
        }
      });
    }
    return byDay;
  }, [days, parsedBlocks]);

  const gridLines = useMemo(() => {
    const out = [];
    for (let m = dayStartMin; m <= dayEndMin; m += stepMin) {
      out.push(m);
    }
    return out;
  }, []);

  function minuteToTop(min) {
    return (min - dayStartMin) * pxPerMin;
  }

  function pickAt(day, minute) {
    const d = new Date(day);
    d.setHours(0, 0, 0, 0);
    d.setMinutes(minute);
    return d;
  }

  function isMinuteBooked(day, minute) {
    const s = pickAt(day, minute);
    const e = new Date(s);
    e.setMinutes(e.getMinutes() + stepMin);
    return parsedBlocks.some((b) => overlap(b.start, b.end, s, e));
  }

  const preview = useMemo(() => {
    if (!selectStart || !hover) return null;
    const day = days[hover.dayIdx];
    if (!day) return null;
    const endCandidate = pickAt(day, hover.minute);
    let a = selectStart;
    let b = endCandidate;
    if (b < a) [a, b] = [b, a];
    const end = new Date(b);
    end.setMinutes(end.getMinutes() + stepMin);
    const diffMin = Math.round((end.getTime() - a.getTime()) / 60000);
    if (diffMin <= 0) return null;
    const maxMinutes = 4 * 60;
    const finalEnd = diffMin > maxMinutes ? new Date(a.getTime() + maxMinutes * 60000) : end;
    return { start: a, end: finalEnd };
  }, [days, hover, selectStart, stepMin]);

  const previewByDay = useMemo(() => {
    if (!preview) return [];
    const out = days.map(() => null);
    for (let i = 0; i < days.length; i++) {
      const d = new Date(days[i]);
      d.setHours(0, 0, 0, 0);
      const next = addDays(d, 1);
      const s = new Date(Math.max(preview.start.getTime(), d.getTime()));
      const e = new Date(Math.min(preview.end.getTime(), next.getTime()));
      if (e > s) out[i] = { start: s, end: e };
    }
    return out;
  }, [days, preview]);

  function onClickSlot(day, minute) {
    const start = pickAt(day, minute);
    if (isMinuteBooked(day, minute)) return;

    if (!selectStart) {
      setSelectStart(start);
      return;
    }

    // second click: range end
    let a = selectStart;
    let b = start;
    if (b < a) [a, b] = [b, a];
    const end = new Date(b);
    end.setMinutes(end.getMinutes() + stepMin);

    // cap selection to same facility/week interaction; allow spanning days but keep sane
    const maxMinutes = 4 * 60; // backend rule: max 4h
    const diffMin = Math.round((end.getTime() - a.getTime()) / 60000);
    if (diffMin <= 0) {
      setSelectStart(null);
      return;
    }
    const finalEnd = diffMin > maxMinutes ? new Date(a.getTime() + maxMinutes * 60000) : end;
    onPickSlot?.(facilityId, a.toISOString(), finalEnd.toISOString());
    setSelectStart(null);
    setHover(null);
  }

  return (
    <section className="panel">
      <div className="cal-top">
        <div className="cal-left">
          <h2 style={{ margin: 0 }}>Weekly calendar</h2>
          <div className="muted" style={{ marginTop: 4 }}>
            {selectStart ? "Pick an end time…" : "Click a start time, then click an end time."}
          </div>
        </div>

        <div className="cal-controls">
          <select value={facilityId} onChange={(e) => setFacilityId(e.target.value)} aria-label="Facility">
            {(Array.isArray(facilities) ? facilities : []).map((f) => (
              <option key={f.id} value={f.id}>
                {f.name} ({f.type})
              </option>
            ))}
          </select>
          <button type="button" className="btn" onClick={() => setWeekStart(addDays(weekStart, -7))} disabled={loading}>
            Prev
          </button>
          <div className="cal-range">
            {fmtDayLabel(range.from)} → {fmtDayLabel(addDays(range.to, -1))}
          </div>
          <button type="button" className="btn" onClick={() => setWeekStart(addDays(weekStart, 7))} disabled={loading}>
            Next
          </button>
        </div>
      </div>

      {err && <div className="toast danger">{err}</div>}

      <div className="cal-wrap">
        <div className={`cal-grid ${compact ? "compact" : ""}`} style={{ ["--calH"]: `${totalHeight}px` }}>
          <div className="cal-head">
            <div className="cal-head-time" />
            {days.map((d) => (
              <div key={d.toISOString()} className="cal-head-day">
                <div className="cal-head-dow">{d.toLocaleDateString(undefined, { weekday: "short" })}</div>
                <div className="cal-head-date">{pad2(d.getDate())}</div>
              </div>
            ))}
          </div>

          <div className="cal-body">
            <div className="cal-timecol">
              {gridLines.map((m) => {
                const h = Math.floor(m / 60);
                const mm = m % 60;
                const label = `${pad2(h)}:${pad2(mm)}`;
                return (
                  <div key={label} className="cal-tick" style={{ top: `${minuteToTop(m)}px` }}>
                    {label}
                  </div>
                );
              })}
            </div>

            {days.map((d, idx) => (
              <div key={d.toISOString()} className="cal-daycol">
                {/* grid lines */}
                {gridLines.map((m) => (
                  <div
                    key={m}
                    className={`cal-line ${m % 60 === 0 ? "major" : ""}`}
                    style={{ top: `${minuteToTop(m)}px` }}
                  />
                ))}

                {/* preview range (Airbnb-ish) */}
                {previewByDay[idx] && (() => {
                  const seg = previewByDay[idx];
                  const sMin = clamp(minutesSinceMidnight(seg.start), dayStartMin, dayEndMin);
                  const eMin = clamp(minutesSinceMidnight(seg.end), dayStartMin, dayEndMin);
                  const top = minuteToTop(sMin);
                  const height = Math.max(8, (eMin - sMin) * pxPerMin);
                  return <div className="cal-preview" style={{ top: `${top}px`, height: `${height}px` }} />;
                })()}

                {/* clickable slots */}
                {gridLines.slice(0, -1).map((m) => {
                  const booked = isMinuteBooked(d, m);
                  const top = minuteToTop(m);
                  return (
                    <button
                      key={`${d.toISOString()}-${m}`}
                      type="button"
                      className={`cal-slot ${booked ? "booked" : ""}`}
                      style={{ top: `${top}px`, height: `${stepMin * pxPerMin}px` }}
                      disabled={loading}
                      onClick={() => onClickSlot(d, m)}
                      onMouseEnter={() => setHover({ dayIdx: idx, minute: m })}
                      title={booked ? "Booked" : "Click to select"}
                    />
                  );
                })}

                {/* booking blocks */}
                {dayBlocks[idx].map((b) => {
                  const sMin = clamp(minutesSinceMidnight(b.start), dayStartMin, dayEndMin);
                  const eMin = clamp(minutesSinceMidnight(b.end), dayStartMin, dayEndMin);
                  const top = minuteToTop(sMin);
                  const height = Math.max(8, (eMin - sMin) * pxPerMin);
                  const label = `${pad2(b.start.getHours())}:${pad2(b.start.getMinutes())}–${pad2(
                    b.end.getHours()
                  )}:${pad2(b.end.getMinutes())}`;
                  return (
                    <div
                      key={b.id + String(top)}
                      className={`cal-block ${b.status === "approved" ? "ok" : "warn"}`}
                      style={{ top: `${top}px`, height: `${height}px` }}
                      title={`${b.status} • ${label}`}
                    >
                      <div className="cal-block-title">{b.status}</div>
                      <div className="cal-block-sub">{label}</div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}


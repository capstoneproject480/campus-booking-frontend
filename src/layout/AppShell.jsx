import { NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth.jsx";

function Item({ to, label }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) => `nav-item ${isActive ? "active" : ""}`}
      end
    >
      {label}
    </NavLink>
  );
}

export default function AppShell() {
  const { role, logout } = useAuth();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-dot" />
          <div>
            <div className="brand-title">Campus Booking</div>
            <div className="brand-sub">Signed in: {role}</div>
          </div>
        </div>

        <nav className="nav">
          <Item to="/facilities" label="Facilities" />
          <Item to="/bookings" label="Bookings" />
          <Item to="/calendar" label="Calendar" />
        </nav>

        <div className="sidebar-footer">
          <button className="btn" type="button" onClick={logout}>
            Logout
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}


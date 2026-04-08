import { useState, useEffect, createContext, useContext } from "react";
import { BrowserRouter, Routes, Route, Link, useNavigate } from "react-router-dom";

// ================= API =================
const API = "http://localhost:8080";
async function request(path, options = {}) {
  const res = await fetch(API + path, {
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

const api = {
  login: (data) => request("/login", { method: "POST", body: JSON.stringify(data) }),
  register: (data) => request("/register", { method: "POST", body: JSON.stringify(data) }),
  logout: () => request("/logout", { method: "POST" }),
  facilities: () => request("/facilities"),
  createBooking: (data) => request("/bookings", { method: "POST", body: JSON.stringify(data) }),
  myBookings: () => request("/bookings/me"),
  allBookings: () => request("/bookings"),
  cancelBooking: (id) => request(`/bookings/${id}`, { method: "DELETE" }),
  approveBooking: (id) => request(`/bookings/${id}/approve`, { method: "POST" }),
};

// ================= AUTH =================
const AuthContext = createContext();
const useAuth = () => useContext(AuthContext);

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  return <AuthContext.Provider value={{ user, setUser }}>{children}</AuthContext.Provider>;
}

// ================= STYLES =================
const styles = {
  page: { fontFamily: "Arial, sans-serif", background: "#f5f6fa", minHeight: "100vh" },
  nav: { background: "white", padding: "15px 20px", display: "flex", justifyContent: "space-between", boxShadow: "0 2px 5px rgba(0,0,0,0.1)" },
  container: { maxWidth: 900, margin: "20px auto", padding: 20 },
  card: { background: "white", padding: 20, borderRadius: 12, boxShadow: "0 2px 8px rgba(0,0,0,0.08)", marginBottom: 15 },
  button: { background: "#2563eb", color: "white", padding: "8px 12px", border: "none", borderRadius: 6, cursor: "pointer" },
  input: { padding: 10, marginBottom: 10, width: "100%", borderRadius: 6, border: "1px solid #ccc" },
};

// ================= UI =================
function Layout({ children }) {
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  async function logout() {
    await api.logout();
    setUser(null);
    navigate("/");
  }

  return (
    <div style={styles.page}>
      <div style={styles.nav}>
        <div>
          <Link to="/dashboard">Dashboard</Link> | <Link to="/bookings">My Bookings</Link> | <Link to="/admin">Admin</Link>
        </div>
        {user && <button style={{ ...styles.button, background: "#dc2626" }} onClick={logout}>Logout</button>}
      </div>
      <div style={styles.container}>{children}</div>
    </div>
  );
}

// ================= AUTH =================
function Login() {
  const { setUser } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function handle() {
    try {
      const u = await api.login({ email, password });
      setUser(u);
      nav("/dashboard");
    } catch {
      alert("Login failed");
    }
  }

  return (
    <div style={{ ...styles.page, display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={styles.card}>
        <h2>Login</h2>
        <input style={styles.input} placeholder="Email" onChange={(e) => setEmail(e.target.value)} />
        <input style={styles.input} type="password" placeholder="Password" onChange={(e) => setPassword(e.target.value)} />
        <button style={styles.button} onClick={handle}>Login</button>
        <p><Link to="/register">Register</Link></p>
      </div>
    </div>
  );
}

function Register() {
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });

  async function handle() {
    try {
      await api.register(form);
      alert("Registered");
      nav("/");
    } catch {
      alert("Failed");
    }
  }

  return (
    <div style={{ ...styles.page, display: "flex", justifyContent: "center", alignItems: "center" }}>
      <div style={styles.card}>
        <h2>Register</h2>
        <input style={styles.input} placeholder="Email" onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input style={styles.input} type="password" placeholder="Password" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        <button style={styles.button} onClick={handle}>Register</button>
      </div>
    </div>
  );
}

// ================= DASHBOARD =================
function Dashboard() {
  const [facilities, setFacilities] = useState([]);

  useEffect(() => {
    api.facilities().then(setFacilities);
  }, []);

  async function book(id) {
    const start = prompt("Start ISO time");
    const end = prompt("End ISO time");
    try {
      await api.createBooking({ facility_id: id, start_time: start, end_time: end });
      alert("Booked!");
    } catch {
      alert("Booking failed");
    }
  }

  return (
    <Layout>
      <h2>Facilities</h2>
      {facilities.map((f) => (
        <div key={f.id} style={styles.card}>
          <h3>{f.name}</h3>
          <p>{f.type} • {f.capacity}</p>
          <button style={styles.button} onClick={() => book(f.id)}>Book</button>
        </div>
      ))}
    </Layout>
  );
}

// ================= BOOKINGS =================
function Bookings() {
  const [list, setList] = useState([]);

  useEffect(() => {
    api.myBookings().then(setList);
  }, []);

  async function cancel(id) {
    await api.cancelBooking(id);
    setList((l) => l.filter((x) => x.id !== id));
  }

  return (
    <Layout>
      <h2>My Bookings</h2>
      {list.map((b) => (
        <div key={b.id} style={styles.card}>
          <p>{b.facility_name}</p>
          <p>{b.start_time} → {b.end_time}</p>
          <button style={{ ...styles.button, background: "#dc2626" }} onClick={() => cancel(b.id)}>Cancel</button>
        </div>
      ))}
    </Layout>
  );
}

// ================= ADMIN =================
function Admin() {
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    api.allBookings().then(setBookings);
  }, []);

  async function approve(id) {
    await api.approveBooking(id);
    setBookings((b) => b.map((x) => (x.id === id ? { ...x, status: "approved" } : x)));
  }

  return (
    <Layout>
      <h2>Admin Panel</h2>
      {bookings.map((b) => (
        <div key={b.id} style={styles.card}>
          <p>{b.facility_name}</p>
          <p>Status: {b.status}</p>
          <button style={styles.button} onClick={() => approve(b.id)}>Approve</button>
        </div>
      ))}
    </Layout>
  );
}

// ================= APP =================
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/bookings" element={<Bookings />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

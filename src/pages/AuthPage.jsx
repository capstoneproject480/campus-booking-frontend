import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../auth.jsx";

const ROLES = ["student", "teacher", "admin"];

export default function AuthPage() {
  const nav = useNavigate();
  const { login, register } = useAuth();
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [loginForm, setLoginForm] = useState({ email: "", password: "", role: "student" });
  const [registerForm, setRegisterForm] = useState({
    email: "",
    password: "",
    name: "",
    role: "student",
  });

  async function onLogin(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      await login(loginForm.email, loginForm.password, loginForm.role);
      nav("/facilities");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function onRegister(e) {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    try {
      await register(registerForm);
      setMessage("Registration successful. You can now login.");
    } catch (err) {
      setMessage(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-inline">
            <div className="brand-dot" />
            <div>
              <div className="brand-title">Campus Booking</div>
              <div className="brand-sub">Facilities & reservations</div>
            </div>
          </div>
        </div>

        {message && <div className="toast">{message}</div>}

        <div className="auth-grid">
          <section className="panel">
            <h2>Login</h2>
            <form onSubmit={onLogin} className="form">
              <label>Email</label>
              <input value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} placeholder="you@uni.edu" required />
              <label>Password</label>
              <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} placeholder="••••••••" required />
              <label>Role (UI)</label>
              <select value={loginForm.role} onChange={(e) => setLoginForm({ ...loginForm, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button className="btn primary" disabled={loading}>
                Login
              </button>
            </form>
          </section>

          <section className="panel">
            <h2>Register</h2>
            <form onSubmit={onRegister} className="form">
              <label>Name</label>
              <input value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} placeholder="Your name" />
              <label>Email</label>
              <input value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} placeholder="you@uni.edu" required />
              <label>Password</label>
              <input type="password" value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} placeholder="min 6 chars" required />
              <label>Role</label>
              <select value={registerForm.role} onChange={(e) => setRegisterForm({ ...registerForm, role: e.target.value })}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
              <button className="btn" disabled={loading}>
                Register
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}


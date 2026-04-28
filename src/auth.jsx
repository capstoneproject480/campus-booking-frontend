import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { request, safeGet, safeSet } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => safeGet("token", ""));
  const [role, setRole] = useState(() => safeGet("role", "student"));

  useEffect(() => {
    safeSet("token", token);
    safeSet("role", role);
  }, [token, role]);

  const api = useMemo(() => ({ request }), []);

  const value = useMemo(
    () => ({
      token,
      role,
      setRole,
      async login(email, password, uiRole) {
        const data = await request("/login", { method: "POST", body: { email, password } });
        setToken(data?.token || "");
        setRole(uiRole || "student");
      },
      async register(payload) {
        await request("/register", { method: "POST", body: payload });
      },
      async logout() {
        const t = token;
        setToken("");
        try {
          if (t) await request("/logout", { token: t, method: "POST" });
        } catch {
          // ignore
        }
      },
      api,
    }),
    [token, role, api]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}


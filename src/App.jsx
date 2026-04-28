import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./auth.jsx";
import AppShell from "./layout/AppShell.jsx";
import AuthPage from "./pages/AuthPage.jsx";
import FacilitiesPage from "./pages/FacilitiesPage.jsx";
import FacilityDetailsPage from "./pages/FacilityDetailsPage.jsx";
import BookingsPage from "./pages/BookingsPage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";

function Protected({ children }) {
  const { token } = useAuth();
  if (!token) return <Navigate to="/auth" replace />;
  return children;
}

export default function App() {
  const { token } = useAuth();

  return (
    <Routes>
      <Route path="/auth" element={token ? <Navigate to="/facilities" replace /> : <AuthPage />} />

      <Route
        path="/"
        element={
          <Protected>
            <AppShell />
          </Protected>
        }
      >
        <Route index element={<Navigate to="/facilities" replace />} />
        <Route path="facilities" element={<FacilitiesPage />} />
        <Route path="facilities/:id" element={<FacilityDetailsPage />} />
        <Route path="bookings" element={<BookingsPage />} />
        <Route path="calendar" element={<CalendarPage />} />
      </Route>

      <Route path="*" element={<Navigate to={token ? "/facilities" : "/auth"} replace />} />
    </Routes>
  );
}

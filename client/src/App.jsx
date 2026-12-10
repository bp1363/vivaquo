import { useState } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import ProtectedRoute from "./components/ProtectedRoute";
import Sidebar from "./components/Sidebar";
import Navbar from "./components/Navbar";
import Landing from "./pages/Landing";
import Legal from "./pages/Legal";
import Account from "./pages/Account";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import NewSession from "./pages/NewSession";
import Interview from "./pages/Interview";
import SessionSummary from "./pages/SessionSummary";
import History from "./pages/History";
import NotFound from "./pages/NotFound";
import { useAuth } from "./context/AuthContext";

function DashboardLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="app-layout">
      <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
      {menuOpen && (
        <button
          className="backdrop"
          aria-label="Close menu"
          onClick={() => setMenuOpen(false)}
        />
      )}
      <main className="main-content">
        <Navbar onMenu={() => setMenuOpen(true)} />
        <div className="page-container">
          <ErrorBoundary key={pathname}>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/new-session" element={<NewSession />} />
              <Route path="/interview/:id" element={<Interview />} />
              <Route path="/summary/:id" element={<SessionSummary />} />
              <Route path="/history" element={<History />} />
              <Route path="/account" element={<Account />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </ErrorBoundary>
        </div>
      </main>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/*" element={user ? <DashboardLayout /> : <Landing />} />
      <Route
        path="/login"
        element={user ? <Navigate to="/" replace /> : <Login />}
      />
      <Route
        path="/register"
        element={user ? <Navigate to="/" replace /> : <Register />}
      />
      <Route path="/privacy" element={<Legal page="privacy" />} />
      <Route path="/terms" element={<Legal page="terms" />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/*" element={<DashboardLayout />} />
      </Route>
    </Routes>
  );
}

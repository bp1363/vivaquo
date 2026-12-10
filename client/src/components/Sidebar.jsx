import {
  LayoutDashboard,
  PlusCircle,
  History,
  LogOut,
  Sparkles,
  Moon,
  Sun,
  UserRound,
} from "lucide-react";

import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useState } from "react";

const Sidebar = ({ open, onNavigate }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() =>
    document.documentElement.classList.contains("dark-mode"),
  );

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle("dark-mode", next);
      localStorage.setItem("vivaquo_theme", next ? "dark" : "light");
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside
      className={`sidebar ${open ? "open" : ""}`}
      onClick={(e) => e.target.closest("a, .sidebar-promo button") && onNavigate()}
    >
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Sparkles size={21} />
        </div>
        <h2>
          Vivaquo<span>.</span>
        </h2>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-label">WORKSPACE</p>

        <nav className="sidebar-nav">
          <NavLink to="/" end className="sidebar-link">
            <LayoutDashboard size={19} />
            <span>Dashboard</span>
          </NavLink>

          <NavLink to="/new-session" className="sidebar-link">
            <PlusCircle size={19} />
            <span>New Interview</span>
          </NavLink>

          <NavLink to="/history" className="sidebar-link">
            <History size={19} />
            <span>My Sessions</span>
          </NavLink>

          <NavLink to="/account" className="sidebar-link">
            <UserRound size={19} />
            <span>Account</span>
          </NavLink>
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-promo">
          <Sparkles size={22} />
          <h4>Keep improving!</h4>
          <p>Every interview makes you more confident.</p>
          <button onClick={() => navigate("/new-session")}>
            Start practicing →
          </button>
        </div>

        <button className="theme-toggle" onClick={toggleTheme}>
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
          <span>{darkMode ? "Light Mode" : "Dark Mode"}</span>
        </button>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.name?.charAt(0).toUpperCase() || "U"}
          </div>

          <div className="user-info">
            <h4>{user?.name || "User"}</h4>
            <p>Free Account</p>
          </div>

          <button
            className="logout-button"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={17} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;

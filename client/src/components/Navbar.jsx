import { ChevronRight, Menu } from "lucide-react";
import { useLocation } from "react-router-dom";

const Navbar = ({ onMenu }) => {
  const location = useLocation();

  const pageNames = {
    "/": "Dashboard",
    "/new-session": "New Interview",
    "/history": "My Sessions",
    "/account": "Account",
  };

  const currentPage =
    pageNames[location.pathname] ||
    (location.pathname.startsWith("/interview/")
      ? "Interview Practice"
      : location.pathname.startsWith("/summary/")
        ? "Session Summary"
        : "Workspace");

  return (
    <header className="navbar">
      <div className="navbar-breadcrumb">
        <button className="mobile-menu-icon icon-button" onClick={onMenu} aria-label="Open menu">
          <Menu size={19} />
        </button>
        <span>Workspace</span>
        <ChevronRight size={15} />
        <strong>{currentPage}</strong>
      </div>
    </header>
  );
};

export default Navbar;

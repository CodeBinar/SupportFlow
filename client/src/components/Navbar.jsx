import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// NavLink adds the class "active" to the link of the page you are on
function navClass({ isActive }) {
  return isActive ? "active" : "";
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="navbar">
      <Link to="/tickets" className="brand">
        <span className="logo">S</span>
        <span>SupportFlow</span>
      </Link>

      <div className="nav-links">
        <NavLink to="/tickets" className={navClass}>Tickets</NavLink>
        {user.role === "admin" && <NavLink to="/admin/dashboard" className={navClass}>Dashboard</NavLink>}
        {user.role === "admin" && <NavLink to="/admin/users" className={navClass}>Users</NavLink>}
      </div>

      <div className="nav-user">
        <div className="nav-person">
          <span className="avatar">{user.name?.charAt(0).toUpperCase()}</span>
          <div className="nav-who">
            <span className="nav-name">{user.name}</span>
            <span className="role">{user.role}</span>
          </div>
        </div>
        <button className="link-button" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
}
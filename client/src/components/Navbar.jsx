import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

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
        <Link to="/tickets">Tickets</Link>
        {user.role === "admin" && <Link to="/admin/dashboard">Dashboard</Link>}
        {user.role === "admin" && <Link to="/admin/users">Users</Link>}
      </div>

      <div className="nav-user">
        <span className="avatar">{user.name?.charAt(0).toUpperCase()}</span>
        <span className="nav-name">{user.name}</span>
        <span className="role">{user.role}</span>
        <button className="link-button" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
}
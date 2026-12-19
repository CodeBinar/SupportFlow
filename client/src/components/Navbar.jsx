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
      <Link to="/tickets" className="brand">SupportFlow</Link>
      <div>
        <span>{user.name} ({user.role})</span>
        <button className="link-button" onClick={handleLogout}>Logout</button>
      </div>
    </div>
  );
}
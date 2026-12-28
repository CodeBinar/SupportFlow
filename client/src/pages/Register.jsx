import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await register(name, email, password);
      navigate("/tickets");
    } catch (err) {
      setError(err.response?.data?.message || "Signup failed");
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-side">
        <div className="auth-brand">
          <span className="logo">S</span>
          SupportFlow
        </div>
        <h1>Get help faster, from the first message.</h1>
        <p>Create a free account to raise tickets and follow every reply in one place.</p>
        <ul className="auth-features">
          <li>Track every request in one list</li>
          <li>Search and filter your tickets</li>
          <li>See agent replies as they happen</li>
        </ul>
      </aside>

      <main className="auth-main">
        <div className="auth-box">
          <h2>Create your account</h2>
          {error && <p className="error">{error}</p>}
          <form onSubmit={handleSubmit}>
            <input
              placeholder="Name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <input
              type="email"
              placeholder="Email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Sign up</button>
          </form>
          <p>Already have an account? <Link to="/login">Log in</Link></p>
        </div>
      </main>
    </div>
  );
}
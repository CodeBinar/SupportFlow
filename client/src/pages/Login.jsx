import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault(); // stops the page from reloading
    setError("");
    try {
      await login(email, password);
      navigate("/tickets");
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  }

  return (
    <div className="auth-page">
      <aside className="auth-side">
        <div className="auth-brand">
          <span className="logo">S</span>
          SupportFlow
        </div>
        <h1>Support that keeps up with your customers.</h1>
        <p>Raise a ticket, chat with the team, and get answers without refreshing the page.</p>
        <ul className="auth-features">
          <li>Create a ticket in seconds</li>
          <li>Live replies from our agents</li>
          <li>AI-assisted triage and replies</li>
        </ul>
      </aside>

      <main className="auth-main">
        <div className="auth-box">
          <h2>Welcome back</h2>
          {error && <p className="error">{error}</p>}
          <form onSubmit={handleSubmit}>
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
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button type="submit">Log in</button>
          </form>
          <p>New here? <Link to="/register">Create an account</Link></p>
        </div>
      </main>
    </div>
  );
}
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "open", label: "Open" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
];

// turns a date into "5 min ago", "3 hours ago", "2 days ago"
function timeAgo(dateString) {
  const seconds = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)} min ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)} hours ago`;
  if (seconds < 7 * 86400) return `${Math.floor(seconds / 86400)} days ago`;
  return new Date(dateString).toLocaleDateString();
}

export default function Tickets() {
  const { user } = useAuth();

  const [tickets, setTickets] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);

  // searchInput is what you type, search is what we actually send (after pressing Enter)
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const filtersActive = Boolean(search || status || priority);

  // runs on the first load and again whenever page, search, status or priority changes
  useEffect(() => {
    async function loadTickets() {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/tickets", {
          params: { page, limit: 8, search, status, priority },
        });
        setTickets(res.data.tickets);
        setTotal(res.data.total);
        setTotalPages(res.data.totalPages);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load tickets");
      } finally {
        setLoading(false);
      }
    }
    loadTickets();
  }, [page, search, status, priority]);

  function handleSearch(e) {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1); // a new search always starts from page 1
  }

  function chooseStatus(value) {
    setStatus(value);
    setPage(1);
  }

  function handlePriorityChange(e) {
    setPriority(e.target.value);
    setPage(1);
  }

  return (
    <>
      <Navbar />
      <div className="page">
        <div className="page-header">
          <div>
            <h2>{user.role === "customer" ? "My tickets" : "All tickets"} ({total})</h2>
            <p className="subtitle">
              {user.role === "customer"
                ? "Track your requests and talk to our team."
                : "Review, assign and resolve customer requests."}
            </p>
          </div>
          {user.role === "customer" && <Link to="/tickets/new" className="button">New ticket</Link>}
        </div>

        <div className="tabs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.value}
              className={`tab ${status === tab.value ? "active" : ""}`}
              onClick={() => chooseStatus(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="toolbar">
          <form onSubmit={handleSearch} className="search-form">
            <input
              placeholder="Search tickets"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
          <select value={priority} onChange={handlePriorityChange}>
            <option value="">All priority</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>

        {error && <p className="error">{error}</p>}
        {loading && <div className="spinner" />}

        {!loading && !error && tickets.length === 0 && (
          <div className="empty-state">
            <div className="empty-icon">+</div>
            <h3>{filtersActive ? "No tickets match your filters" : "No tickets yet"}</h3>
            <p>
              {filtersActive
                ? "Try a different search or clear the filters."
                : user.role === "customer"
                ? "When you need help, create a ticket and our team will reply here."
                : "New tickets from customers will show up here."}
            </p>
            {!filtersActive && user.role === "customer" && (
              <Link to="/tickets/new" className="button">Create your first ticket</Link>
            )}
          </div>
        )}

        <div className="ticket-list">
          {tickets.map((t) => (
            <Link to={`/tickets/${t._id}`} key={t._id} className={`ticket-row accent-${t.priority}`}>
              <div className="ticket-main">
                <strong>{t.title}</strong>
                <p className="ticket-desc">{t.description}</p>
                <div className="ticket-tags">
                  <span className="chip">{t.category}</span>
                  {user.role !== "customer" && <span>by {t.createdBy?.name}</span>}
                  {t.assignedTo && <span>assigned to {t.assignedTo.name}</span>}
                  <span>{timeAgo(t.createdAt)}</span>
                </div>
              </div>
              <span className={`badge priority-${t.priority}`}>{t.priority}</span>
              <span className={`badge status-${t.status}`}>{t.status.replace("_", " ")}</span>
              <span className="chevron">&rsaquo;</span>
            </Link>
          ))}
        </div>

        {totalPages > 1 && (
          <div className="pagination">
            <button disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>Next</button>
          </div>
        )}
      </div>
    </>
  );
}
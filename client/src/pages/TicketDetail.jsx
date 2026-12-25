import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../api";
import { useAuth } from "../context/AuthContext";
import Navbar from "../components/Navbar";

// the socket server is the same server as the API, without the /api part
const SOCKET_URL = import.meta.env.VITE_API_URL.replace(/\/api$/, "");

export default function TicketDetail() {
  const { id } = useParams(); // the ticket id from the address
  const { user } = useAuth();
  const isStaff = user.role === "agent" || user.role === "admin";

  const [ticket, setTicket] = useState(null);
  const [comments, setComments] = useState([]);
  const [agents, setAgents] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [live, setLive] = useState(false);
  const [suggesting, setSuggesting] = useState(false);
  const bottomRef = useRef(null);

  async function loadTicket() {
    try {
      const res = await api.get(`/tickets/${id}`);
      setTicket(res.data.ticket);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load ticket");
    }
  }

  // adds a comment only if we don't already have it (it can arrive twice)
  function addComment(comment) {
    setComments((current) =>
      current.some((c) => c._id === comment._id) ? current : [...current, comment]
    );
  }

  // load the ticket, its comments, and the agent list (staff only)
  useEffect(() => {
    loadTicket();
    api.get(`/tickets/${id}/comments`).then((res) => setComments(res.data.comments)).catch(() => {});
    if (isStaff) {
      api.get("/users/agents").then((res) => setAgents(res.data.agents)).catch(() => {});
    }
  }, [id]);

  // real-time connection
  useEffect(() => {
    const socket = io(SOCKET_URL, { auth: { token: localStorage.getItem("token") } });

    socket.on("connect", () => {
      socket.emit("joinTicket", id, (res) => setLive(res.ok));
    });
    socket.on("disconnect", () => setLive(false));
    socket.on("newComment", addComment);
    socket.on("ticketUpdated", () => loadTicket()); // simplest: just reload the ticket

    // cleanup when leaving the page
    return () => {
      socket.emit("leaveTicket", id);
      socket.disconnect();
    };
  }, [id]);

  // scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [comments]);

  async function handleSend(e) {
    e.preventDefault();
    if (!message.trim()) return;
    try {
      const res = await api.post(`/tickets/${id}/comments`, { message });
      addComment(res.data.comment);
      setMessage("");
    } catch (err) {
      setError(err.response?.data?.message || "Could not send message");
    }
  }

  async function updateTicket(changes) {
    try {
      await api.patch(`/tickets/${id}`, changes);
      loadTicket();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update ticket");
    }
  }

  // asks the AI for a draft and puts it in the reply box, so the agent can edit it
  async function handleSuggestReply() {
    setError("");
    setSuggesting(true);
    try {
      const res = await api.post(`/tickets/${id}/ai/suggest-reply`);
      setMessage(res.data.reply);
    } catch (err) {
      setError(err.response?.data?.message || "Could not get a suggestion");
    } finally {
      setSuggesting(false);
    }
  }

  if (error && !ticket) {
    return (
      <>
        <Navbar />
        <div className="page">
          <p className="error">{error}</p>
          <Link to="/tickets">Back to tickets</Link>
        </div>
      </>
    );
  }

  if (!ticket) {
    return (
      <>
        <Navbar />
        <div className="page"><p>Loading...</p></div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="page">
        <Link to="/tickets">&larr; Back to tickets</Link>

        <div className="ticket-card">
          <div className="page-header">
            <h2>{ticket.title}</h2>
            <small className={live ? "live-on" : "live-off"}>{live ? "Live" : "Offline"}</small>
          </div>
          <p>{ticket.description}</p>
          <div className="meta">
            <span className={`badge priority-${ticket.priority}`}>{ticket.priority}</span>
            <span className={`badge status-${ticket.status}`}>{ticket.status.replace("_", " ")}</span>
            <small>{ticket.category}</small>
            <small>by {ticket.createdBy?.name}</small>
            <small>{ticket.assignedTo ? `assigned to ${ticket.assignedTo.name}` : "unassigned"}</small>
          </div>

          {isStaff && (
            <div className="staff-controls">
              <label>Status</label>
              <select value={ticket.status} onChange={(e) => updateTicket({ status: e.target.value })}>
                <option value="open">Open</option>
                <option value="in_progress">In progress</option>
                <option value="resolved">Resolved</option>
              </select>

              <label>Assign to</label>
              <select
                value={ticket.assignedTo?._id || ""}
                onChange={(e) => updateTicket({ assignedTo: e.target.value })}
              >
                <option value="" disabled>Choose agent</option>
                {agents.map((a) => (
                  <option key={a._id} value={a._id}>{a.name} ({a.role})</option>
                ))}
              </select>
            </div>
          )}

          {isStaff && ticket.aiCategory && (
            <div className="ai-box">
              <strong>AI suggestion</strong>
              <p>
                Category: <b>{ticket.aiCategory}</b> · Priority: <b>{ticket.aiPriority}</b>
              </p>
              {ticket.aiReason && <small>{ticket.aiReason}</small>}
              {ticket.aiCategory === ticket.category && ticket.aiPriority === ticket.priority ? (
                <small>The ticket already matches this suggestion.</small>
              ) : (
                <button
                  onClick={() => updateTicket({ category: ticket.aiCategory, priority: ticket.aiPriority })}
                >
                  Apply suggestion
                </button>
              )}
            </div>
          )}
        </div>

        {error && <p className="error">{error}</p>}

        <h3>Conversation</h3>
        <div className="chat">
          {comments.length === 0 && <p className="empty">No messages yet.</p>}
          {comments.map((c) => (
            <div key={c._id} className={`bubble ${c.sender._id === user.id ? "mine" : "theirs"}`}>
              <small>{c.sender.name} ({c.sender.role}) · {new Date(c.createdAt).toLocaleString()}</small>
              <p>{c.message}</p>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={handleSend} className="chat-form">
          <input
            placeholder="Write a reply"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
          {isStaff && (
            <button
              type="button"
              className="ai-button"
              onClick={handleSuggestReply}
              disabled={suggesting}
            >
              {suggesting ? "Thinking..." : "Suggest reply"}
            </button>
          )}
          <button type="submit">Send</button>
        </form>
        {isStaff && <small className="muted">AI drafts can be wrong. Read and edit before sending.</small>}
      </div>
    </>
  );
}
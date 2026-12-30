# SupportFlow

A customer support and ticketing platform built with the MERN stack. Customers raise tickets, support agents resolve them in real time, and admins monitor performance. Redis handles caching, rate limiting and background jobs, and an AI assistant helps agents triage and reply.

**Live demo:** https://support-flow-tau.vercel.app/

> The backend runs on a free tier that sleeps when idle, so the first request after a quiet period can take about a minute. After that it responds normally.

## Screenshots

| Login | Tickets |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Tickets](docs/screenshots/tickets.png) |

| Ticket with live chat | Admin dashboard |
|---|---|
| ![Ticket](docs/screenshots/ticket-detail.png) | ![Dashboard](docs/screenshots/dashboard.png) |

## Features

**Customers**
- Sign up, log in, and raise tickets with a title, description, category and priority
- See only their own tickets, with search, status tabs, priority filter and pagination
- Chat with agents on each ticket, with replies appearing live

**Agents**
- See every ticket and filter or search them
- Assign tickets, and change status, category and priority
- AI triage suggestion (category and priority) that can be applied with one click
- AI-drafted replies that they review and edit before sending

**Admins**
- Dashboard with ticket counts by status and priority, plus workload per agent
- User management: promote or demote users between customer, agent and admin

**Platform**
- JWT authentication with role-based access control
- Real-time updates over Socket.IO with per-ticket rooms
- Redis caching for dashboard statistics, with cache invalidation when tickets change
- Redis-backed rate limiting for login and AI endpoints
- BullMQ job queue for AI triage, with automatic retries
- Responsive layout that works on phones

## Tech stack

| Area | Technology |
|---|---|
| Frontend | React (Vite), React Router, Axios, Socket.IO client, plain CSS |
| Backend | Node.js, Express, Mongoose, Socket.IO |
| Database | MongoDB (Atlas in production) |
| Cache, limits, queue | Redis (ioredis), BullMQ, express-rate-limit |
| Auth and security | JWT, bcryptjs, helmet, CORS allow-list |
| AI | Groq API (OpenAI-compatible), configured through environment variables |
| Hosting | Vercel (frontend), Render (backend and Redis), MongoDB Atlas |

## Architecture

```mermaid
flowchart LR
  B["Browser (React)"] -->|"REST /api"| API["Express API"]
  B <-->|"WebSocket"| IO["Socket.IO (same server)"]
  API --> DB[("MongoDB")]
  API --> R[("Redis: cache, rate limits, queue")]
  API -->|"add triage job"| W["BullMQ worker (same process)"]
  W --> AI["Groq API"]
  W --> DB
```

**What happens when a customer creates a ticket**

1. The API validates the request, saves the ticket, clears the cached dashboard stats, and responds right away.
2. A triage job is added to the Redis queue. The customer never waits for the AI.
3. The worker asks the AI model for a category and priority, checks the answer against the allowed values, and saves it on the ticket. If the call fails, it retries with a delay.
4. Agents see the suggestion on the ticket page and can apply it.

## Roles and permissions

| Action | Customer | Agent | Admin |
|---|:---:|:---:|:---:|
| Create tickets and comment on their own tickets | Yes | Yes | Yes |
| View all tickets | No | Yes | Yes |
| Change status, assignee, category, priority | No | Yes | Yes |
| AI suggested reply | No | Yes | Yes |
| Dashboard stats, user list, change roles | No | No | Yes |

Permissions are enforced on the server. Hiding a button in the UI is only for convenience.

## API overview

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public (always creates a customer) |
| POST | `/api/auth/login` | Public, rate limited |
| GET | `/api/tickets` | Logged in (customers see only their own). Supports `status`, `priority`, `category`, `search`, `page`, `limit` |
| POST | `/api/tickets` | Logged in |
| GET | `/api/tickets/:id` | Owner, agent or admin |
| PATCH | `/api/tickets/:id` | Agent or admin |
| GET / POST | `/api/tickets/:id/comments` | Owner, agent or admin |
| POST | `/api/tickets/:id/ai/suggest-reply` | Agent or admin, rate limited |
| GET | `/api/users` | Admin |
| GET | `/api/users/agents` | Agent or admin |
| PATCH | `/api/users/:id/role` | Admin |
| GET | `/api/dashboard/stats` | Admin (cached in Redis) |
| GET | `/api/health` | Public |

## Project structure

```
supportflow/
  client/                 React app
    src/
      api.js              Axios instance that attaches the token
      context/            Auth state
      components/         Navbar, route guards
      pages/              Login, Tickets, TicketDetail, Dashboard, Users
  server/
    server.js             HTTP server, Socket.IO and queue worker start-up
    src/
      app.js              Express app and middleware
      config/             MongoDB and Redis connections
      controllers/        Request handling
      middleware/         Auth, roles, rate limits, error handling
      models/             User, Ticket, Comment
      routes/             Route definitions
      queues/             BullMQ queue and worker
      services/           AI, cache, triage logic
      socket/             Socket.IO authentication and rooms
      scripts/            Admin seed script
```

## Run it locally

**Requirements:** Node.js 22 or newer, MongoDB (local or Atlas), Docker (for Redis), and a Groq API key if you want the AI features.

```bash
# 1. Redis
docker run -d --name supportflow-redis -p 6379:6379 redis:7

# 2. Backend
cd server
npm install
# create server/.env (see below)
npm run seed:admin      # creates the first admin account
npm run dev

# 3. Frontend (in a second terminal)
cd client
npm install
# create client/.env (see below)
npm run dev
```

Then open http://localhost:5173.

**`server/.env`**

```
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/supportflow
JWT_SECRET=replace_with_a_long_random_string
CLIENT_URL=http://localhost:5173
REDIS_URL=redis://127.0.0.1:6379
AI_API_URL=https://api.groq.com/openai/v1
AI_API_KEY=your_groq_api_key
AI_MODEL=openai/gpt-oss-20b
ADMIN_NAME=Admin
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=choose_a_strong_password
```

**`client/.env`**

```
VITE_API_URL=http://localhost:5000/api
```

AI is optional. Without an `AI_API_KEY`, tickets work normally and the AI features are simply skipped. Redis is optional too. If it is unavailable, the app falls back to MongoDB and keeps running.

## Design decisions

- **Signup never creates staff.** Anyone can register, but only as a customer. The first admin comes from a seed script, and only an admin can promote others.
- **Roles live in the JWT.** This keeps requests fast, with no database lookup on each one. The trade-off is that a role change applies the next time that person logs in.
- **Redis only makes things faster, it never makes the app fail.** Cache reads, rate limiting and the queue all fall back gracefully when Redis is down.
- **Dashboard cache with invalidation.** Stats are cached for 60 seconds and deleted whenever a ticket is created or updated, so the numbers stay correct.
- **AI is advisory and treated as untrusted.** Ticket text is passed to the model as data, never as instructions. The model's answer is validated against allowed values, and AI suggestions are stored separately from what the customer chose. Agents decide what to apply.
- **Slow work leaves the request.** AI triage runs through a queue with retries and a rate limit, so a slow or failing AI provider never delays creating a ticket.
- **Server-side enforcement everywhere.** Every route checks the token and role, and customers are filtered to their own data in the database query.
- **Indexes** on the fields used for listing and filtering tickets.

## Deployment

- **Frontend:** Vercel, with `VITE_API_URL` set at build time and a rewrite rule so page refreshes work
- **Backend:** Render web service with the worker running in the same process
- **Redis:** Render Key Value (in-memory, so cached data and job history reset on restart)
- **Database:** MongoDB Atlas

## Known limitations and roadmap

- Automated tests (Jest and Supertest) are planned
- Conversation summary for agents, using the same AI service
- Tokens are stored in `localStorage`. Moving to httpOnly cookies would be a further hardening step
- Email notifications and per-agent "my tickets" views

## Author

Built by Prithvi. [GitHub](https://github.com/CodeBinar)
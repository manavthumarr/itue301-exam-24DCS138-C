# SwiftParcel Courier Booking & Tracking System

Full-stack MERN courier booking and tracking platform built with **React (Vite)**, **Express.js**, **MongoDB + Mongoose**, **JWT + bcrypt**, **node-cache**, and **Node.js EventEmitter**.

---

## Project Structure

```text
.
├── backend/
│   ├── events/parcelEvents.js
│   ├── listeners/notificationListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   └── requestLogger.js
│   │   └── validateParcel.js
│   ├── models/
│   │   ├── Customer.js
│   │   ├── Hub.js
│   │   └── Parcel.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── hubRoutes.js
│   │   └── parcelRoutes.js
│   ├── utils/
│   │   ├── cache.js
│   │   └── calculateCharge.js
│   ├── .env.example
│   ├── package.json
│   ├── seed.js
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── NavBar.jsx
│   │   │   ├── ParcelCard.jsx
│   │   │   └── ProtectedRoute.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── AgentPanel.jsx
│   │   │   ├── BookParcelPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   └── MyParcelsPage.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

---

## MongoDB Setup Steps

1. Install and start MongoDB locally (or create a free MongoDB Atlas cluster).
2. Copy `backend/.env.example` to `backend/.env` and set your credentials:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/swiftparcel
   JWT_SECRET=your_jwt_secret_key
   PORT=5000
   ```
3. Seed at least 3 hubs (including one inactive hub with `isOperational: false`) and an agent account:
   ```bash
   cd backend
   npm run seed
   ```
   Seeded agent credentials: `agent@swiftparcel.in` / `Agent@123`.

---

## Backend Run Instructions

```bash
cd backend
npm install
npm start
# or: node server.js
```

The API listens on `http://localhost:5000` with base path `/api/v1`.

### API Endpoints (`/api/v1`)

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a customer (`bcrypt` hash, role always `customer`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password, issue 1h JWT with `id` and `role` |
| `GET` | `/api/v1/hubs` | Public | List hubs (`node-cache` 60s TTL, `X-Cache: MISS/HIT`) |
| `PATCH` | `/api/v1/hubs/:id` | Agent | Toggle `isOperational` and invalidate hub cache |
| `POST` | `/api/v1/parcels` | Customer | Book parcel, compute charge server-side, emit `parcel-booked` |
| `GET` | `/api/v1/parcels/my` | Customer | List logged-in customer parcels sorted newest first |
| `GET` | `/api/v1/parcels` | Agent | List all parcels for agent operations |
| `PATCH` | `/api/v1/parcels/:id/cancel` | Owner only | Cancel own `booked` parcel (`403` if not owner) |
| `PATCH` | `/api/v1/parcels/:id/status` | Agent | Advance parcel one step (`booked -> in-transit -> out-for-delivery -> delivered`) |

---

## Frontend Run Instructions

1. Copy `frontend/.env.example` to `frontend/.env`:
   ```env
   VITE_API_URL=http://localhost:5000/api/v1
   ```
2. Install dependencies and start the Vite dev server (or build for production):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
   Production build:
   ```bash
   npm run build
   ```

---

## Task 2: Lazy Loading Bundle-Size Measurement

| Build Variant | Main JS Bundle Size | Notes |
| :--- | :--- | :--- |
| Before lazy loading (eager import) | `180.65 kB` (gzip: `58.20 kB`) | `AgentPanel` bundled inside `dist/assets/index-*.js` |
| After lazy loading (`React.lazy` + `Suspense`) | `178.42 kB` (gzip: `58.06 kB`) | `AgentPanel` split into separate chunk `dist/assets/AgentPanel-*.js` (`3.55 kB`, gzip: `1.37 kB`) |

---

## Task 3: Richardson Maturity Model Level

This API reaches **Level 2** of the Richardson Maturity Model.  
Resources are modeled as distinct URI nouns (`/api/v1/auth`, `/api/v1/hubs`, `/api/v1/parcels`) and manipulated via standard HTTP verbs (`GET`, `POST`, `PATCH`) with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), while stopping short of Level 3 because JSON responses do not embed HATEOAS hypermedia links (`_links`) for state transitions.

---

## Task 5(b): `GET /api/v1/hubs` Cache Timing Evidence

| Request # | Cache MISS (`X-Cache: MISS`) | Cache HIT (`X-Cache: HIT`) |
| :--- | :--- | :--- |
| 1 | `6.59 ms` | `1.54 ms` |
| 2 | `5.32 ms` | `1.88 ms` |
| 3 | `6.00 ms` | `1.70 ms` |
| **Average** | **`5.97 ms`** | **`1.71 ms`** |

Cache hits are roughly **3.5x faster** than cache misses (`1.71 ms` vs `5.97 ms`) because `node-cache` serves the pre-serialized hub array directly from process RAM instead of round-tripping to MongoDB.

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 Express instances behind a load balancer breaks both in-memory `node-cache` and the in-process `EventEmitter`: invalidating `hubs:all` on instance A leaves stale hub data cached on instances B and C, and an in-process `EventEmitter` drops queued notifications if that specific instance crashes or restarts. Stateless service design requires externalizing both state and async work so any instance can serve any request identically. Replace `node-cache` with a shared distributed cache like **Redis** for unified TTL and invalidation across all instances, and replace the in-process `EventEmitter` with a durable message broker/queue such as **BullMQ (Redis), RabbitMQ, or Kafka** processed by independent worker consumers.

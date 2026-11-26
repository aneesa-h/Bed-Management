# Bed board

A hospital bed availability board. Nurses see every ward at a glance, with each bed colour-coded as available, occupied, cleaning or reserved, and update a bed's status in two clicks. Admins manage wards, beds and staff accounts.

**Live demo:** <your-vercel-url>
**API health check:** <your-render-url>/api/health

> The server runs on Render's free tier and sleeps when idle, so the first request after a quiet period can take up to a minute.

![Dashboard](docs/screenshots/dashboard.png)
![Admin](docs/screenshots/admin.png)

## Demo logins

| Role  | Email                | Password   |
| ----- | -------------------- | ---------- |
| Admin | admin@bedboard.dev   | admin123   |
| Nurse | nurse@bedboard.dev   | nurse123   |

Demo data only. The app contains no real patient information.

## Features

- Occupancy overview: donut chart, per-status counts and a per-ward breakdown
- Colour-coded bed grid grouped by ward, filterable by ward
- Status workflow: available, occupied, cleaning, reserved, with every change logged (who, when, from and to)
- Board refreshes every 5 seconds through polling, and immediately after any change
- Role-based access: nurses can change bed status; only admins can add or remove wards and beds or create staff accounts
- JWT authentication with bcrypt-hashed passwords and validated request bodies

## Tech stack

| Layer    | Tools |
| -------- | ----- |
| Frontend | React (Vite), TanStack Query, React Router, Tailwind CSS |
| Backend  | Node.js, Express, Mongoose, JWT, bcryptjs, Zod |
| Database | MongoDB Atlas |
| Testing  | Jest, Supertest, mongodb-memory-server |
| Hosting  | Vercel (client), Render (server), MongoDB Atlas (database) |

## Run it locally

Requires Node 20.19+ (or 22+) and a free MongoDB Atlas cluster.

```bash
# 1. Server
cd server
npm install
cp .env.example .env     # then fill in MONGO_URI and JWT_SECRET
npm run seed             # creates demo wards, beds and the two logins
npm run dev              # http://localhost:5000

# 2. Client (in a second terminal)
cd client
npm install
npm run dev              # http://localhost:5173
```

### Environment variables

| File | Variable | Purpose |
| ---- | -------- | ------- |
| `server/.env` | `MONGO_URI` | Atlas connection string, including the database name |
| `server/.env` | `JWT_SECRET` | Long random string used to sign login tokens |
| `server/.env` | `CLIENT_URL` | Allowed browser origin for CORS, with no trailing slash |
| `server/.env` | `PORT` | Defaults to 5000 |
| Vercel | `VITE_API_URL` | The Render server URL, set only in production |

## Tests

```bash
cd server
npm test
```

The API tests use an in-memory MongoDB, so they never touch real data. They cover login, role-based access, ward occupancy calculations, bed status changes and the change log.

## API overview

| Method | Route | Access |
| ------ | ----- | ------ |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/me` | Signed in |
| POST | `/api/auth/register` | Admin |
| GET | `/api/wards`, `/api/wards/summary` | Signed in |
| POST, DELETE | `/api/wards`, `/api/wards/:id` | Admin |
| GET | `/api/beds?ward=&status=` | Signed in |
| PATCH | `/api/beds/:id/status` | Admin, nurse |
| GET | `/api/beds/:id/history` | Signed in |
| POST, DELETE | `/api/beds`, `/api/beds/:id` | Admin |

## Project structure

```
bed-board/
├── client/   React app (pages, components, auth context, API helper)
└── server/   Express API (models, routes, middleware, tests, seed script)
```

## Deployment

- **Database:** MongoDB Atlas, with network access allowing the hosting provider
- **Server:** Render web service, root directory `server`, start command `npm start`
- **Client:** Vercel, root directory `client`, with `VITE_API_URL` pointing at the Render URL

## Possible next steps

Bed history panel, a real 7-day occupancy trend, a cleaning queue, patient assignment, and WebSocket updates in place of polling.

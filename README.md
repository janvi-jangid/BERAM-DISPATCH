# BERAM Dispatch – Delivery Management Console

Admin panel for a delivery company. Orders are accepted, auto-assigned to the nearest free rider, and riders move live on a map until delivery. **All rules run on the server.**

- **Backend:** FastAPI + PostgreSQL (SQLAlchemy) – `backend/`
- **Frontend:** React + Vite + Leaflet (OpenStreetMap, no API key) – `frontend/`
- **Live updates:** polling every 1–2 seconds

Live link: _add here after deploying_ · Demo video: _add here_

## Demo logins

| Role  | Email             | Password   |
|-------|-------------------|------------|
| Admin | admin@beram.com   | Admin@123  |
| Rider | rider1@beram.com  | Rider@123  |

(`rider1` … `rider10` all use `Rider@123`.)

## Run locally

You need **Python 3.11+**, **Node 20+** and **PostgreSQL** (install it, or use pgAdmin to manage it).

### 1. Database
Create an empty database (psql or pgAdmin → right-click Databases → Create):
```bash
createdb -U postgres beram_dispatch
```

### 2. Backend  (http://localhost:8000, docs at /docs)
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # edit DATABASE_URL if your user/password differ
uvicorn app.main:app --port 8000
```
On first start the tables are created and **demo data is seeded automatically** (1 admin, 10 riders, 5 stores, 200 orders).
To wipe and re-seed any time: `python -m app.seed`.

> Run a single uvicorn worker (the default). The rider simulation runs inside the app process.

### 3. Frontend  (http://localhost:5173)
```bash
cd frontend
npm install
npm run dev
```
The dev server forwards `/api` to `localhost:8000`.

### Or with Docker (db + backend + frontend)
```bash
docker compose up --build
```
Open http://localhost:8080 (change with `FRONTEND_PORT=9000 docker compose up`).

### Tests
```bash
cd backend && pytest      # uses a separate "beram_test" database on the same server
```
Covers status rules, the 2-order limit, auto-cancel and rider movement. Runs in GitHub Actions too.

## How the rules work (all in `backend/app/`)

| Rule | Where |
|------|-------|
| Roles + JWT, bcrypt password hashes | `auth.py` – every API except login needs a token; admin-only routes use `admin_only` |
| Status flow `placed → accepted → rider_assigned → picked_up → delivered` | `rules.py` `TRANSITIONS` table + `change_status()`. Any other jump returns **409**. No API lets a client set a status directly. |
| Cancel only when `placed`/`accepted` | same table: other statuses have no `cancelled` transition |
| Auto assign nearest free rider | `rules.py` `assign_rider()` (haversine distance). Rider rows are locked so two accepts can't both take a rider's last slot. If nobody is free the order stays `accepted` and is retried every second |
| Max 2 orders per rider | `assign_rider()` counts `rider_assigned` + `picked_up` orders |
| Auto cancel after 2 min | `rules.py` `auto_cancel_stale()`, called every second from `simulation.py` |
| Rider movement | `simulation.py`: background task moves each rider 80 m/second to the store (→ `picked_up`), then the customer (→ `delivered`). A rider with 2 orders handles the oldest first |
| Input checks | pydantic models in `routes_orders.py` (lat/lng range, amount > 0, store must exist) → 422 |

## API (all under `/api`)

`POST /auth/login` · `GET /auth/me` · `GET|POST /orders` · `GET /orders/{id}` · `POST /orders/{id}/accept` · `POST /orders/{id}/cancel` · `GET /riders` · `GET /stores` · `GET /reports` (cancel rate, avg delivery time, orders per rider). Admin sees all orders; a rider only sees their own.

## Notes
- Seeded `placed` orders will auto-cancel 2 minutes after the server starts (that's the rule working). Create new ones to demo accept / auto-assign.
- Deploying: set `DATABASE_URL` and `JWT_SECRET` on the backend host, and `VITE_API_URL=https://<backend-url>/api` when building the frontend.
- Socket.IO is not used; polling is enough for this size.

## 🎥 Project Demo

Watch the demonstration of BERAM Dispatch:

[▶ Watch Demo Video](https://drive.google.com/file/d/1-57yf7CZGaZUBMHSWBiCvI-dwvKgkclD/view?usp=sharing)

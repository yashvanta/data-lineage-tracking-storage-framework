# Data Lineage Tracking Framework — Implementation Guide

## Prerequisites
- Node.js 18+
- PostgreSQL 14+
- npm

## Quick Start (Manual)

### Step 1 — Create Database
```bash
psql -U postgres -c "CREATE DATABASE lineage_db;"
```

### Step 2 — Run Schema
```bash
psql -U postgres -d lineage_db -f database/schema.sql
```

### Step 3 — Load Seed Data
```bash
psql -U postgres -d lineage_db -f database/seed/seed_data.sql
```

### Step 4 — Start API
```bash
cd backend
npm install
npm start        # production
# or
npm run dev      # development with nodemon
```

### Step 5 — Open Frontend
```bash
cd frontend
npx serve . -p 3000
# Visit http://localhost:3000
```

## Quick Start (Docker)
```bash
docker compose up -d
# API  → http://localhost:3001
# App  → http://localhost:3000
```

## API Reference

| Method | Endpoint                          | Description                    |
|--------|-----------------------------------|--------------------------------|
| GET    | /health                           | Health check                   |
| GET    | /api/stats                        | Dashboard metrics              |
| GET    | /api/assets                       | List assets (search/filter)    |
| POST   | /api/assets                       | Create asset                   |
| GET    | /api/assets/:id                   | Get asset                      |
| PUT    | /api/assets/:id                   | Update asset                   |
| DELETE | /api/assets/:id                   | Soft-delete asset              |
| GET    | /api/sources                      | List sources                   |
| POST   | /api/sources                      | Create source                  |
| GET    | /api/transformations              | List transformations           |
| POST   | /api/transformations              | Create transformation          |
| GET    | /api/transformations/:id          | Get with run history           |
| GET    | /api/lineage/graph                | D3 nodes + links               |
| GET    | /api/lineage/upstream/:id         | Recursive upstream traversal   |
| GET    | /api/lineage/downstream/:id       | Recursive downstream traversal |
| GET    | /api/lineage/impact/:id           | Impact analysis                |
| POST   | /api/lineage                      | Create lineage edge            |
| DELETE | /api/lineage/:id                  | Remove edge                    |
| GET    | /api/runs                         | Run history                    |
| POST   | /api/runs                         | Start a run                    |
| PUT    | /api/runs/:id/complete            | Mark run finished              |
| GET    | /api/quality                      | Quality checks                 |
| POST   | /api/quality                      | Create check                   |
| PUT    | /api/quality/:id/result           | Update check result            |
| GET    | /api/audit                        | Audit log                      |
| GET    | /api/search?q=term                | Global search                  |

## Environment Variables (backend/.env)
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=lineage_db
DB_USER=postgres
DB_PASSWORD=postgres
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```
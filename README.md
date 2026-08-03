# 🔗 LineageIQ — Data Lineage Tracking & Storage Framework

A full-stack web application for tracking and visualizing **data lineage** — the complete lifecycle of data as it moves through sources, transformations, and pipeline runs across an organization.

## 📖 Project Overview

Modern organizations pull data from many sources (databases, APIs, files, cloud systems) and put it through multiple transformation stages before it's used for analytics or reporting. As pipelines grow more complex, tracing *where data came from* and *how it changed* becomes difficult.

**LineageIQ** solves this by acting as a centralized metadata store that tracks:
- **Data Sources** — origin systems feeding data into the pipeline
- **Data Assets** — datasets/tables tracked through their lifecycle
- **Transformations** — how data is changed at each stage
- **Pipeline Runs** — execution history of data pipelines
- **Data Quality Checks** — validation results across the pipeline
- **Audit Logs** — a full audit trail for governance and compliance

This gives teams a clear, interactive view of how data flows from origin to end use, improving transparency, debugging, and compliance.

## 🖼️ Screenshots

**Dashboard**

![Dashboard](screenshots/dashboard.png)

**Lineage Graph**

![Lineage Graph](screenshots/lineage-graph.png)

**Data Sources**

![Data Sources](screenshots/data-sources.png)

**Data Assets**

![Data Assets](screenshots/data-assets.png)

**Data Quality**

![Data Quality](screenshots/data-quality.png)

**Transformations**

![Transformations](screenshots/transformations.png)

## 🛠️ Tech Stack
- **Backend:** Node.js, Express, MySQL (via `mysql2`)
- **Frontend:** Vanilla JavaScript, HTML, CSS
- **Database:** MySQL with structured migrations
- **Containerization:** Docker Compose

## 🚀 Running Locally

### 1. Set up the database
```bash
cd LineageIQ/backend
npm run db:setup
```
This creates the `lineage_db` database, applies the schema, and seeds sample data.

### 2. Configure environment variables
Copy `.env.example` to `.env` in the `backend/` folder and fill in your own MySQL credentials:
```bash
cp .env.example .env
```

### 3. Start the backend
```bash
cd LineageIQ/backend
npm install
npm start
```
You should see:
```
🔗  Data Lineage API
    http://localhost:3001
✅  MySQL connected
```

### 4. Start the frontend
In a separate terminal:
```bash
cd LineageIQ/frontend
npx serve . -p 3000
```

### 5. Open in browser
```
http://localhost:3000
```

## 📁 Repository Structure

```
LineageIQ/
├── backend/
│   ├── server.js            # Express app entry point
│   ├── routes/               # API routes (sources, assets, transformations, runs, quality, audit, search)
│   ├── middleware/            # Audit logging & error handling
│   ├── db/                    # Database connection pool
│   ├── .env.example           # Environment variable template
│   └── Dockerfile
├── frontend/
│   ├── index.html
│   ├── js/                    # App logic, pages, components, graph visualization
│   └── css/
├── database/
│   ├── schema.sql              # Full database schema
│   ├── migrations/             # Incremental schema migrations
│   └── seed/                   # Sample seed data
├── docs/
│   └── IMPLEMENTATION.md       # Implementation notes
└── docker-compose.yml
docs/
└── project-report.pdf          # Full academic project report
screenshots/                    # App screenshots
```

## 🔒 Security Note
The `backend/.env` file (containing real database credentials) is **excluded from this repository** via `.gitignore`. Use `backend/.env.example` as a template and fill in your own local credentials.

## 👤 Author
**V Y Yashvanta**

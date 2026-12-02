# Vehicle Rental System — PERN Stack with Automated CI/CD

A full-stack **PostgreSQL, Express, React, and Node.js (PERN)** Vehicle Rental System equipped with an end-to-end **GitHub Actions CI/CD pipeline**, automated testing (unit, PostgreSQL integration, and Playwright E2E), **SonarCloud** static code analysis, multi-stage **Docker** containerization with **Nginx** reverse proxying, **Docker Hub** versioned image publishing, and automated **AWS EC2** deployment with health checks and automatic rollback.

---

## Architecture Overview

- **Frontend (`frontend/`):** React 19 + Tailwind CSS SPA, built into static assets (`REACT_APP_API_URL=/api`) and served via `nginx:1.27-alpine` on port `80`. Nginx reverse-proxies `/api/*` internally to `http://backend:3060/`.
- **Backend (`backend/`):** Node 20 Alpine + Express `4.21.2` + `pg` connection pool (`GET /health` checks PostgreSQL connectivity).
- **Database (`database/`):** `postgres:16-alpine` deterministically initialized on first boot (`01-createAllTables.sql` → `02-create_vehicle_availability_trigger.sql` → `03-update_maintenance_status.sql` → `04-insertSampleData.sql`) with persistent storage in the `postgres_data` Docker volume.
- **CI/CD ([`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml)):**
  - **CI:** `backend-ci`, `backend-integration-ci`, `frontend-ci`, `e2e-functional-ci` (Playwright), `security-audit`, and `sonarcloud`.
  - **CD:** `docker-build-push` (builds `linux/amd64` images, runs a full-stack `docker compose` smoke & restart persistence test, and pushes `:<short-sha>` + `:latest` to Docker Hub on `main`) and `deploy-ec2` (SCP + SSH atomic rollout on AWS EC2 with 60s health polling and automatic rollback).

---

## Quick Start with Docker Compose (Recommended)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Build and start PostgreSQL, Backend, and Frontend (Nginx on port `80`):
   ```bash
   docker compose up -d --build
   docker compose ps
   ```
3. Verify the running application:
   - Open `http://localhost/` in your browser
   - Health check: `curl -fsS http://localhost/api/health`
   - Seeded vehicles: `curl -fsS http://localhost/api/search`
4. Stop containers (preserving database data in `postgres_data`):
   ```bash
   docker compose down
   ```

> **Demo Accounts (from `database/insertSampleData.sql`):**
> - Customer: `alice@example.com` / `hashed_pw_1`
> - Admin: `admin1@example.com` / `hashed_pw_3`

---

## Local Non-Docker Development & Testing

### 1. Database Setup
Run the SQL scripts in order against a local PostgreSQL 16 database (`Vehicle_Rental_System`):
1. `database/createAllTables.sql`
2. `database/create_vehicle_availability_trigger.sql`
3. `database/update_maintenance_status.sql`
4. `database/insertSampleData.sql` (seed data)

### 2. Backend (`backend/`)
```bash
cd backend
npm install
npm run validate    # Syntax check
npm run test:ci     # Jest + Supertest unit tests & coverage
npm run dev         # Start Express API on http://localhost:3060
```

### 3. Frontend (`frontend/`)
```bash
cd frontend
npm install --legacy-peer-deps
npm run test:ci     # Jest + React Testing Library tests & coverage
npm start           # Start React dev server on http://localhost:3000
```

### 4. End-to-End Tests (`e2e/`)
```bash
cd e2e
npm install
npx playwright install chromium
npm run test:ci
```

---

## Cloud Deployment (Docker Hub + AWS EC2)

See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for complete setup instructions, required GitHub Secrets, AWS EC2 provisioning (`scripts/ec2-setup.sh`), Security Group rules, backup/restore commands, and manual rollback steps.

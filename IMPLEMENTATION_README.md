# CI/CD Pipeline Implementation Plan — Vehicle Rental System

This document is the complete, implementation-ready engineering plan for integrating an automated **Continuous Integration and Continuous Deployment (CI/CD)** pipeline into the **Vehicle Rental System** project, based on a line-by-line audit of [Vehicle_Rental_System_DevOps_Project_Proposal.md](./Vehicle_Rental_System_DevOps_Project_Proposal.md) and the existing codebase inside `Vehicle_Rental_System_v2/`.

The plan is divided into two distinct operational areas:
- **Area 1 — Continuous Integration (CI):** Repository hygiene, secret remediation, backend/frontend refactoring for automation, unit/API/UI test suites with coverage, SonarCloud static analysis, and automated GitHub Actions verification on every push and pull request.
- **Area 2 — Continuous Deployment (CD):** Multi-stage Docker containerization, Nginx reverse-proxying, PostgreSQL deterministic initialization & persistence, Docker Hub versioned image publishing, AWS EC2 provisioning, automated SSH deployment, health verification, and automatic rollback.

---

## Table of Contents

- [0. Project Context, Proposal Alignment & Existing Codebase Audit](#0-project-context-proposal-alignment--existing-codebase-audit)
  - [0.1 Workspace & Repository Layout](#01-workspace--repository-layout)
  - [0.2 Audit of Existing Project State](#02-audit-of-existing-project-state)
  - [0.3 End-to-End CI/CD Architecture (Area 1 vs. Area 2)](#03-end-to-end-cicd-architecture-area-1-vs-area-2)
- [1. Area 1 — Continuous Integration (CI)](#1-area-1--continuous-integration-ci)
  - [1.1 Repository Hygiene & Secret Remediation](#11-repository-hygiene--secret-remediation)
  - [1.2 Backend CI Readiness & Code Refactoring](#12-backend-ci-readiness--code-refactoring)
  - [1.3 Backend Automated Testing (Jest + Supertest)](#13-backend-automated-testing-jest--supertest)
  - [1.4 Frontend CI Readiness, API Centralization & Build Fixes](#14-frontend-ci-readiness-api-centralization--build-fixes)
  - [1.5 Frontend Automated Testing (Jest + React Testing Library)](#15-frontend-automated-testing-jest--react-testing-library)
  - [1.6 Static Code Analysis (SonarCloud)](#16-static-code-analysis-sonarcloud)
  - [1.7 GitHub Actions CI Jobs (Part 1 of `.github/workflows/ci-cd.yml`)](#17-github-actions-ci-jobs-part-1-of-githubworkflowsci-cdyml)
  - [1.8 CI Edge-Case Summary & Local Verification Commands](#18-ci-edge-case-summary--local-verification-commands)
- [2. Area 2 — Continuous Deployment (CD)](#2-area-2--continuous-deployment-cd)
  - [2.1 Backend Containerization](#21-backend-containerization)
  - [2.2 Frontend Containerization & Nginx Reverse Proxy](#22-frontend-containerization--nginx-reverse-proxy)
  - [2.3 PostgreSQL Containerization, Deterministic Init & Persistence](#23-postgresql-containerization-deterministic-init--persistence)
  - [2.4 Multi-Container Orchestration (Local vs. Production Compose)](#24-multi-container-orchestration-local-vs-production-compose)
  - [2.5 Docker Hub Registry & Versioned Image Tagging (Part 2 of `.github/workflows/ci-cd.yml`)](#25-docker-hub-registry--versioned-image-tagging-part-2-of-githubworkflowsci-cdyml)
  - [2.6 AWS EC2 Provisioning & Cloud Security](#26-aws-ec2-provisioning--cloud-security)
  - [2.7 Automated EC2 Deployment, Health Verification & Auto-Rollback](#27-automated-ec2-deployment-health-verification--auto-rollback)
  - [2.8 CD Edge-Case Summary, Proposal Evaluation Matrix & Operational Commands](#28-cd-edge-case-summary-proposal-evaluation-matrix--operational-commands)
- [3. Confirmed Decisions, Required GitHub Secrets & Activation Guide](#3-confirmed-decisions-required-github-secrets--activation-guide)

---

## 0. Project Context, Proposal Alignment & Existing Codebase Audit

**Proposal Title:** *Design and Implementation of an Automated CI/CD Pipeline for a Vehicle Rental System Using GitHub Actions, Docker, and AWS*  
**Proposal Aim:** Automate testing, static code quality checks (SonarCloud), Docker containerization, Docker Hub publishing, and AWS EC2 deployment for the existing PERN-stack Vehicle Rental System (active working repository: `https://github.com/JahanzaibMirza7z/Vehicle_Rental_System_v2` at commit `e78af7e`; original upstream repository cited in the proposal: `https://github.com/umer212dot/Vehicle_Rental_System`).

### 0.1 Workspace & Repository Layout

```text
DEV-OPS-PROJECT/                                  <-- Workspace root (non-Git parent folder)
├── Vehicle_Rental_System_DevOps_Project_Proposal.md
├── IMPLEMENTATION_README.md                      <-- This CI/CD Implementation Plan
└── Vehicle_Rental_System_v2/                     <-- Git repository root (origin: JahanzaibMirza7z/Vehicle_Rental_System_v2, branch: main)
    ├── .vscode/mcp.json                          <-- Tracked file containing hardcoded DB password ("fast")
    ├── backend/                                  <-- Express 4.21.2 + pg 8.14.1 API (port 3060)
    │   ├── node_modules/                         <-- PROBLEM: 1,056 files tracked in Git!
    │   ├── database.js                           <-- PROBLEM: Hardcoded password ("guccigamer22")
    │   ├── nodemon.json
    │   ├── package.json
    │   ├── package-lock.json
    │   └── server.js                             <-- 1,991-line monolith
    ├── database/                                 <-- Raw PostgreSQL SQL scripts
    │   ├── createAllTables.sql
    │   ├── create_vehicle_availability_trigger.sql
    │   ├── insertSampleData.sql
    │   └── update_maintenance_status.sql
    ├── frontend/                                 <-- CRA React 19 + Tailwind CSS 3.4.17 app
    │   ├── .gitignore                            <-- Only gitignore in the entire repo
    │   ├── public/images/vehicles/               <-- Contains civic.JPG (uppercase extension)
    │   ├── src/components/                       <-- 24 JSX files; 14 hardcode http://localhost:3060 (47 calls)
    │   ├── package.json
    │   └── package-lock.json
    ├── other/                                    <-- Diagrams & DOCX requirements
    ├── package-lock.json                         <-- PROBLEM: Empty 106-byte orphan lockfile at repo root
    ├── Project Video.mkv                         <-- 41.3 MB binary media file at repo root
    └── README.md                                 <-- 9-line manual local setup note
```

### 0.2 Audit of Existing Project State

| Layer | What Currently Exists | Critical Gaps Blocking CI/CD |
| :--- | :--- | :--- |
| **Git & Repo Hygiene** | Clean working tree on `main`; single remote branch `origin/main` (cloned at commit `e78af7e` from upstream `umer212dot/Vehicle_Rental_System`). Only `frontend/.gitignore` exists. | No root `.gitignore`. **`backend/node_modules/` is tracked in Git** (1,056 files including Windows `.cmd`/`.ps1` shims). Empty root `package-lock.json` (`106` bytes) and `41.3 MB` `Project Video.mkv` pollute repo root and build contexts. |
| **Secrets & Security** | `backend/database.js` hardcodes `password: 'guccigamer22'`. `.vscode/mcp.json` hardcodes `postgresql://postgres:fast@localhost:5432/Vehicle_Management_System`. | Credentials are exposed in public Git history (violates Proposal §10 & §14) and cannot be overridden via environment variables in CI, Docker, or AWS EC2. |
| **Backend (`backend/`)** | Express `4.21.2` + `pg 8.14.1` in `backend/server.js` (1,991 lines). | `"start": "nodemon"` crashes production Docker (`nodemon` is a `devDependency`); `"test"` exits with code `1`; no `GET /health` endpoint; `app.listen(3060)` (line 79) and `scheduleMaintenanceStatusUpdates()` `setInterval` (line 1752) run unconditionally on module import (breaks Supertest); CORS allows only `localhost`; `GET /models/:brand` (line 87) lacks `try/catch`; dead `/test` routes (lines 40–73); duplicate `GET /reviews/check` (line 868); shadowed `GET /vehicles/maintenance` (line 958 vs 1478) & `GET /vehicles/:vehicle_id/maintenance` (line 1020 vs 1360); hardcoded test date `new Date(2026, 3, 27)` (line 1331). |
| **Frontend (`frontend/`)** | Create React App (`react-scripts 5.0.1`), React `19.0.0`, `react-router-dom 7.5.0`, Tailwind CSS `3.4.17`. | **47 hardcoded `http://localhost:3060` fetch calls across 14 components**; `"proxy": "http://localhost:3000"` points to itself; zero `*.test.js` files; ESLint warnings (unused `debugInfo` in `Login.jsx`, hook deps in `Dashboard.jsx`, etc.) fail `npm run build` when `CI=true`; `react-scripts 5.0.1` has peer-dep conflicts with React 19 and ships Jest 27/jsdom 16 (lacks `TextEncoder` for `react-router-dom@7`); `civic.JPG` uses uppercase extension (case-sensitive Linux/Nginx hazard). |
| **Database (`database/`)** | 4 SQL scripts: `createAllTables.sql`, `create_vehicle_availability_trigger.sql`, `update_maintenance_status.sql`, `insertSampleData.sql`. | No numeric ordering prefixes for `/docker-entrypoint-initdb.d/`; hardcoded `OWNER to postgres;` fails if `POSTGRES_USER` is customized; uses `pgcrypto` extension (`gen_salt`, `crypt`). |
| **CI/CD & Containers** | None. | No `.github/workflows/`, no `Dockerfile`s, no `.dockerignore`s, no `docker-compose.yml` / `docker-compose.prod.yml`, no `sonar-project.properties`, no `.env.example`, no EC2 setup script. |

### 0.3 End-to-End CI/CD Architecture (Area 1 vs. Area 2)

```mermaid
flowchart TD
    subgraph AREA1["Area 1: Continuous Integration (Every Push & Pull Request)"]
        A["Developer Git Commit & Push / PR"] --> B["GitHub Actions Trigger"]
        B --> C["Backend CI: Node 20, npm ci, Syntax Check, Jest + Supertest, LCOV"]
        B --> D["Frontend CI: Node 20, npm ci --legacy-peer-deps, Jest + RTL, LCOV, CI=true Build"]
        C --> E["SonarCloud Scan + Quality Gate Enforcement"]
        D --> E
        E --> F{"CI & Quality Gate Pass?"}
        F -- "No" --> G["Fail Workflow & Block Merge / Deployment"]
        F -- "Yes (PR)" --> H["Docker Build Dry-Run (push: false)"]
    end

    subgraph AREA2["Area 2: Continuous Deployment (Push to main Only)"]
        F -- "Yes (main)" --> I["Build Versioned Docker Images (:short-sha & :latest)"]
        I --> J["Push Images to Docker Hub Registry"]
        J --> K["SCP docker-compose.prod.yml & SQL to AWS EC2"]
        K --> L["SSH Deploy: Pull New SHA Tag & docker compose up -d"]
        L --> M["Health Verification: /api/health & / (60s Poll)"]
        M -- "Unhealthy" --> N["Auto-Rollback to Previous SHA Tag & Fail Job"]
        M -- "Healthy" --> O["Prune Dangling Images — App Live on EC2 Port 80"]
    end
```

---

## 1. Area 1 — Continuous Integration (CI)

**Objective:** Ensure every commit and Pull Request targeting `main` is automatically verified for clean repository hygiene, reproducible dependency installation, syntax/build validity, automated backend and frontend test coverage, static code quality (SonarCloud Quality Gate), and Docker buildability—before any image is published or deployed.

All file paths below are relative to `Vehicle_Rental_System_v2/`.

---

### 1.1 Repository Hygiene & Secret Remediation

#### `[NEW]` `.gitignore` (Repository Root)
- **Context:** Currently only `frontend/.gitignore` exists. The repository root has no `.gitignore`, which allowed `backend/node_modules/` and `.vscode/mcp.json` to be committed.
- **Exact Change:** Create `Vehicle_Rental_System_v2/.gitignore`:
  ```gitignore
  # Dependencies
  node_modules/
  backend/node_modules/
  frontend/node_modules/

  # Environment & Secrets
  .env
  .env.local
  .env.*.local
  !.env.example

  # Build & Test Coverage
  frontend/build/
  coverage/
  backend/coverage/
  frontend/coverage/

  # IDE & OS
  .vscode/
  .DS_Store
  Thumbs.db

  # Logs
  *.log
  npm-debug.log*
  yarn-debug.log*
  yarn-error.log*
  ```
- **Why It Is Required:** Prevents future commits of `node_modules`, `.env` secrets, Jest `coverage/` reports, and CRA `build/` folders. Satisfies Proposal §10 (*"credentials will not be committed to Git"*).
- **Edge Cases Handled:** Prevents `.env.example` from being ignored (`!.env.example`) while blocking all real `.env` files across root, `backend/`, and `frontend/`.

#### `[NEW]` `.env.example`
- **Context:** No environment template exists; developers must manually edit `backend/database.js` per `Vehicle_Rental_System_v2/README.md`.
- **Exact Change:** Create `Vehicle_Rental_System_v2/.env.example`:
  ```dotenv
  # PostgreSQL Configuration
  POSTGRES_USER=postgres
  POSTGRES_PASSWORD=change_me_strong_password
  POSTGRES_DB=Vehicle_Rental_System
  POSTGRES_PORT=5432

  # Backend Configuration
  PORT=3060
  NODE_ENV=production
  DB_HOST=db
  DB_PORT=5432
  DB_USER=postgres
  DB_PASSWORD=change_me_strong_password
  DB_NAME=Vehicle_Rental_System
  CORS_ORIGIN=http://localhost:3000,http://localhost:80

  # Frontend Configuration (build-time for Docker / local override)
  REACT_APP_API_URL=/api

  # Docker Hub Deployment (used on EC2 with docker-compose.prod.yml)
  DOCKERHUB_USERNAME=your_dockerhub_username
  IMAGE_TAG=latest
  ```
- **Why It Is Required:** Documents every variable required by local dev, Docker Compose, and EC2 without storing real secrets in Git.
- **Edge Cases Handled:** Eliminates misconfigured DB connection strings (`DB_HOST=localhost` vs `DB_HOST=db` inside Docker).

#### `[DELETE / UNTRACK]` `package-lock.json` (root), `backend/node_modules/`, `.vscode/mcp.json`
- **Context:** Root `Vehicle_Rental_System_v2/package-lock.json` is an empty 106-byte lockfile; `backend/node_modules/` is tracked in Git (containing Windows `.cmd`/`.ps1` binaries); `.vscode/mcp.json` exposes `postgresql://postgres:fast@localhost:5432/Vehicle_Management_System`.
- **Exact Change:**
  - Delete root `Vehicle_Rental_System_v2/package-lock.json`.
  - Run `git rm -r --cached backend/node_modules` and `git rm --cached .vscode/mcp.json` (keeps local working files intact while removing them from Git tracking).
- **Why It Is Required:**
  1. Prevents Windows-compiled `node_modules` from polluting Linux GitHub Actions runners and Docker images.
  2. Stops SonarCloud from scanning third-party `node_modules` files.
  3. Removes tracked plaintext DB credentials (`fast`).
- **Edge Cases Handled:**
  - **Security Edge Case:** Because `guccigamer22` (`backend/database.js`) and `fast` (`.vscode/mcp.json`) are already in public Git history, **you must rotate those passwords** if reused anywhere else and never reuse them on EC2.

---

### 1.2 Backend CI Readiness & Code Refactoring

#### `[MODIFY]` `backend/database.js`
- **Context:** Currently lines 1–11 hardcode `{ user: 'postgres', password: 'guccigamer22', host: 'localhost', port: 5432, database: 'Vehicle_Rental_System' }`.
- **Exact Change:** Replace with `dotenv` + environment variable configuration (supporting both `DATABASE_URL` and `DB_*` vars):
  ```javascript
  const { Pool } = require('pg');
  require('dotenv').config();

  const pool = process.env.DATABASE_URL
    ? new Pool({ connectionString: process.env.DATABASE_URL })
    : new Pool({
        user: process.env.DB_USER || 'postgres',
        password: process.env.DB_PASSWORD || 'postgres',
        host: process.env.DB_HOST || 'localhost',
        port: Number(process.env.DB_PORT) || 5432,
        database: process.env.DB_NAME || 'Vehicle_Rental_System',
      });

  module.exports = pool;
  ```
- **Why It Is Required:** Enables the exact same backend code to connect to local Postgres (`localhost`), Docker Compose Postgres (`host: 'db'`), or CI test databases without code edits, and removes hardcoded secrets.
- **Edge Cases Handled:** Converts `DB_PORT` with `Number(...)` because environment variables are always strings.

#### `[MODIFY]` `backend/package.json`
- **Context:** Currently `"start": "nodemon"` (line 8), `"test": "echo \"Error: no test specified\" && exit 1"` (line 7), and only `cors`, `express`, `pg` are installed.
- **Exact Change:**
  - Add `"dotenv": "^16.4.7"` to `dependencies`.
  - Add `"jest": "^29.7.0"` and `"supertest": "^7.0.0"` to `devDependencies`.
  - Update `scripts`:
    ```json
    "scripts": {
      "start": "node server.js",
      "dev": "nodemon server.js",
      "validate": "node --check server.js && node --check database.js",
      "test": "jest --runInBand --coverage",
      "test:ci": "jest --ci --runInBand --coverage"
    }
    ```
  - Regenerate `backend/package-lock.json` via `npm install` so `npm ci` in CI stays synchronized.
- **Why It Is Required:**
  - `"start": "node server.js"` is mandatory for production Docker containers where `devDependencies` (`nodemon`) are omitted (`npm ci --omit=dev`).
  - `"validate"` provides a fast syntax check stage in CI.
  - `"test:ci"` gives GitHub Actions a non-interactive, deterministic test + LCOV coverage command.
- **Edge Cases Handled:** Prevents `sh: nodemon: not found` crash in production containers; `--runInBand` avoids port/mock race conditions in CI.

#### `[MODIFY]` `backend/server.js`
- **Context:** 1,991-line Express file with hardcoded port `3060` (line 5), hardcoded `localhost` CORS (lines 8–13), no healthcheck, unconditional `app.listen` (lines 79–81) & 24-hour `setInterval` (line 1752), unhandled promise rejection in `/models/:brand` (line 87), dead `/test` routes (lines 40–73), duplicate `/reviews/check` (line 868), shadowed `/vehicles/maintenance` (line 958 vs 1478) & `/vehicles/:vehicle_id/maintenance` (line 1020 vs 1360), and hardcoded test date `new Date(2026, 3, 27)` (line 1331).
- **Exact Changes:**
  1. **Dynamic Port & Configurable CORS:**
     ```javascript
     const port = process.env.PORT || 3060;
     const allowedOrigins = (
       process.env.CORS_ORIGIN ||
       'http://localhost:3060,http://localhost:3001,http://localhost:3000'
     )
       .split(',')
       .map((origin) => origin.trim())
       .filter(Boolean);
     ```
  2. **Add `GET /health` Endpoint:**
     ```javascript
     app.get('/health', async (req, res) => {
       try {
         await pool.query('SELECT 1');
         res.status(200).json({
           status: 'ok',
           database: 'connected',
           timestamp: new Date().toISOString(),
         });
       } catch (error) {
         res.status(503).json({
           status: 'error',
           database: 'disconnected',
           error: error.message,
         });
       }
     });
     ```
  3. **Add `try/catch` to `GET /models/:brand` (line 87):** Prevents Express 4 from crashing on unhandled async DB rejection.
  4. **Remove Dead & Shadowed Routes + Fix Hardcoded Date:**
     - Remove unused `/test` CRUD routes (lines 40–73; no `test` table exists in `createAllTables.sql`).
     - Remove duplicate `GET /reviews/check` (lines 868–890; identical copy already exists at lines 603–625).
     - Reconcile shadowed `GET /vehicles/maintenance` (lines 958–1016 shadows lines 1478–1578, which breaks `maintenanceStatus` filtering in `VehicleMaintenanceTracker.jsx`) and `GET /vehicles/:vehicle_id/maintenance` (lines 1020–1050 shadows lines 1360–1400).
     - Replace `const currentDate = new Date(2026, 3, 27);` (line 1331) with `const currentDate = new Date();`.
  5. **Testable Export & Graceful Shutdown:**
     - Wrap `app.listen(port, ...)` and `scheduleMaintenanceStatusUpdates()` inside `if (require.main === module) { ... }`.
     - Capture the `setInterval` ID and handle `SIGTERM`/`SIGINT` (`clearInterval`, `server.close()`, `pool.end()`).
     - Export `{ app, adminAuthMiddleware, updateMaintenanceStatusBasedOnDate }`.
- **Why It Is Required:**
  - Importing `server.js` inside Jest/Supertest would otherwise bind port `3060`, immediately call `pool.query('CALL update_maintenance_status()')` against a non-existent DB in CI, and leave a 24h `setInterval` open causing Jest to hang forever.
  - Cleaning duplicate routes eliminates SonarCloud "Bug" / "Code Smell" flags and fixes broken `maintenanceStatus` filtering.
  - `GET /health` is required by Docker `HEALTHCHECK` and EC2 post-deploy verification.
- **Edge Cases Handled:** `EADDRINUSE` during tests, Jest "open handles" hang, Express 4 unhandled rejection crash, SonarCloud dead-code failures, and graceful container stop on `docker compose down/restart`.

---

### 1.3 Backend Automated Testing (Jest + Supertest)

#### `[NEW]` `backend/jest.config.js`
- **Context:** No Jest configuration exists in `backend/`.
- **Exact Change:** Create `backend/jest.config.js`:
  ```javascript
  module.exports = {
    testEnvironment: 'node',
    testMatch: ['**/__tests__/**/*.test.js'],
    collectCoverageFrom: ['server.js', 'database.js'],
    coverageDirectory: 'coverage',
    coverageReporters: ['text', 'lcov', 'clover'],
    clearMocks: true,
  };
  ```
- **Why It Is Required:** Produces `backend/coverage/lcov.info` required by SonarCloud and isolates test discovery to `__tests__/`.

#### `[NEW]` `backend/__tests__/api.test.js`
- **Context:** Zero backend tests exist today (`npm test` fails immediately).
- **Exact Change:** Create `backend/__tests__/api.test.js` mocking `../database` (`pool.query` and `pool.connect`) and exercising real Express routing, middleware, status codes, and SQL transaction logic via `supertest`:
  - `GET /` → `200 Hello World`
  - `GET /health` → `200` when `SELECT 1` succeeds; `503` when DB throws
  - `GET /search` → dynamic query construction with `brand`, `minPrice`, `maxPrice`, `availability`; `500` on DB error
  - `GET /models/:brand` → returns models and handles DB error with `500`
  - `POST /register` → `400` missing fields, `400` duplicate email, `201` on `BEGIN` → user insert → customer insert → `COMMIT`, `500` + `ROLLBACK` on error
  - `POST /login` → `400` missing credentials, `401` user not found / invalid password, `200` Customer & Admin payloads
  - `POST /rentals` → `400` missing fields, `409` scheduled maintenance conflict, `201` created booking
  - `POST /reviews` → `400` missing fields or rating outside `1..5`, `201` valid review
  - `POST /vehicles` & `PUT /vehicles/:vehicle_id` → `adminAuthMiddleware` enforces `401` without `Bearer Admin`, succeeds (`201`/`200`) with `Bearer Admin`
  - `PUT /maintenance/:maintenanceId/status` → `400` for non-`Cancelled`, `403` for `Ongoing`/`Completed`, `200` cancelling `Scheduled`
- **Why It Is Required:** Fulfills Proposal Stage 3 (*"Automated tests will validate selected application functionality... run consistently in the CI environment"*) and provides real line coverage for SonarCloud without needing a live Postgres daemon during unit CI.
- **Edge Cases Handled:** Deterministic execution in CI with zero external state flakiness, plus transaction rollback and auth middleware boundary verification.

---

### 1.4 Frontend CI Readiness, API Centralization & Build Fixes

#### `[NEW]` `frontend/src/config/api.js`
- **Context:** Frontend components currently hardcode `'http://localhost:3060'` in 47 `fetch()` calls.
- **Exact Change:** Create `frontend/src/config/api.js`:
  ```javascript
  const API_BASE_URL =
    process.env.REACT_APP_API_URL !== undefined
      ? process.env.REACT_APP_API_URL
      : 'http://localhost:3060';

  export default API_BASE_URL;
  ```
- **Why It Is Required:**
  - When running locally with `npm start`, `REACT_APP_API_URL` is unset → resolves to `http://localhost:3060` (preserves current developer workflow).
  - When built in Docker/CI with `REACT_APP_API_URL=/api`, all requests target `/api/...` on the same origin, routed by Nginx to the `backend` container.
- **Edge Cases Handled:**
  - **CRA Static Env Baking & Dynamic EC2 IP Edge Case:** Because Create React App bakes `REACT_APP_*` into static JS at build time, baking a hardcoded EC2 IP (`http://3.x.x.x:3060`) would break if EC2 restarts with a new IP or moves behind HTTPS. Relative `/api` makes the built Docker image **100% environment-agnostic**.

#### `[MODIFY]` 14 Frontend Component Files
- **Context:** 47 hardcoded `http://localhost:3060` references exist across:
  - `AddVehicle.jsx` (1), `AdminVehicles.jsx` (3), `BookingModal.jsx` (2), `Bookings.jsx` (8), `CarDetailsCard.jsx` (2), `Dashboard.jsx` (5), `Login.jsx` (1), `MaintenanceScheduler.jsx` (8), `Payment.jsx` (1), `Register.jsx` (1), `SearchPage.jsx` (3), `UpdateVehicle.jsx` (3), `VehicleMaintenanceTracker.jsx` (7), `VehicleReviews.jsx` (2).
- **Exact Change:**
  1. Import `API_BASE_URL` from `'../config/api'` and replace every `'http://localhost:3060...'` with `` `${API_BASE_URL}...` ``.
  2. Fix all ESLint warnings reported during `CI=true npm run build` (e.g., unused `debugInfo` state/setter in `Login.jsx`, `useEffect` dependency warnings in `Dashboard.jsx` and other components).
  3. Audit image paths for Linux case-sensitivity (`frontend/public/images/vehicles/civic.JPG` vs lowercase `.jpg`).
- **Why It Is Required:**
  - Without replacing `localhost:3060`, visitors accessing the EC2-hosted site would send API calls to their own machine's `localhost:3060` and fail to log in or fetch vehicles.
  - GitHub Actions runs with `CI=true`, where `react-scripts build` promotes **every ESLint warning into a fatal build error**.
- **Edge Cases Handled:** EC2 browser-to-localhost failure, `CI=true` ESLint build failure, and Linux case-sensitive static asset 404s.

#### `[MODIFY]` `frontend/package.json` & `[NEW]` `frontend/.npmrc`
- **Context:** `frontend/package.json` has `"proxy": "http://localhost:3000"` (self-referential bug), no `test:ci` script, and mixes `react@^19.0.0` with `react-scripts@^5.0.1` (whose peer dependencies specify React `^17 || ^18`).
- **Exact Changes:**
  1. In `frontend/package.json`:
     - Update `"proxy": "http://localhost:3060"`.
     - Add `"test:ci": "CI=true react-scripts test --watchAll=false --coverage"`.
  2. Create `frontend/.npmrc`:
     ```ini
     legacy-peer-deps=true
     ```
- **Why It Is Required:** Guarantees `npm ci` succeeds deterministically in GitHub Actions and Docker without `ERESOLVE` peer dependency errors.
- **Edge Cases Handled:** React 19 + CRA 5 `ERESOLVE` failure on fresh installs; prevents Jest from hanging in interactive watch mode in CI.

---

### 1.5 Frontend Automated Testing (Jest + React Testing Library)

#### `[NEW]` `frontend/src/setupTests.js`
- **Context:** No `setupTests.js` exists, and `react-router-dom@7.5.0` requires `TextEncoder`/`TextDecoder` globals that CRA 5's older jsdom 16 environment does not provide natively.
- **Exact Change:** Create `frontend/src/setupTests.js`:
  ```javascript
  import '@testing-library/jest-dom';
  import { TextEncoder, TextDecoder } from 'util';

  if (typeof global.TextEncoder === 'undefined') {
    global.TextEncoder = TextEncoder;
  }
  if (typeof global.TextDecoder === 'undefined') {
    global.TextDecoder = TextDecoder;
  }
  ```
- **Why It Is Required:** Without this polyfill, importing `App.js` (which imports `react-router-dom`) inside Jest crashes immediately with `ReferenceError: TextEncoder is not defined`.
- **Edge Cases Handled:** CRA 5 (Jest 27 / jsdom 16) + `react-router-dom@7` incompatibility.

#### `[NEW]` `frontend/src/__tests__/App.test.js` & `frontend/src/__tests__/Login.test.js`
- **Context:** Currently zero frontend tests exist.
- **Exact Change:**
  - `App.test.js`: Verifies `App` renders cleanly and redirects unauthenticated visitors on `/` to the Login screen.
  - `Login.test.js`: Mocks `global.fetch`, renders `<Login />` inside `MemoryRouter`, verifies email/password input, asserts `fetch` targets `${API_BASE_URL}/login`, verifies `localStorage` keys (`isAuthenticated`, `userRole`, `customerId`) on `200`, and asserts error banner rendering on `401` / network failure.
- **Why It Is Required:** Satisfies Proposal Stage 3 (*"Frontend tests will use the testing setup supported by the React project"*) and generates `frontend/coverage/lcov.info` for SonarCloud.
- **Edge Cases Handled:** Ensures `localStorage` is cleared in `beforeEach`/`afterEach` so tests remain order-independent.

---

### 1.6 Static Code Analysis (SonarCloud)

#### `[NEW]` `sonar-project.properties`
- **Context:** Proposal §4 & §9 Stage 4 require SonarQube or SonarCloud integration with Quality Gate enforcement.
- **Exact Change:** Create `Vehicle_Rental_System_v2/sonar-project.properties`:
  ```properties
  # Update with your SonarCloud Project Key and Organization Key (e.g. JahanzaibMirza7z_Vehicle_Rental_System_v2 / jahanzaibmirza7z)
  sonar.projectKey=YOUR_SONARCLOUD_PROJECT_KEY
  sonar.organization=YOUR_SONARCLOUD_ORG

  sonar.sources=backend,frontend/src
  sonar.tests=backend/__tests__,frontend/src/__tests__
  sonar.exclusions=**/node_modules/**,**/coverage/**,frontend/build/**,other/**,database/**,**/*.mkv,**/*.jpg,**/*.JPG,**/*.png
  sonar.test.inclusions=**/*.test.js,**/*.test.jsx,**/*.spec.js

  sonar.javascript.lcov.reportPaths=backend/coverage/lcov.info,frontend/coverage/lcov.info
  sonar.sourceEncoding=UTF-8
  ```
- **Why SonarCloud over Self-Hosted SonarQube:**
  - SonarCloud is free for public GitHub repositories, requires zero server maintenance, and avoids running a memory-heavy JVM + Elasticsearch SonarQube container on a small AWS EC2 instance (`t2.micro`/`t3.micro` only has 1 GB RAM).
- **Critical Setup & Edge Cases Handled:**
  1. **Automatic Analysis Conflict:** In SonarCloud Project Settings → *Analysis Method*, **Automatic Analysis MUST be turned OFF**; otherwise GitHub Actions `sonarqube-scan-action` fails with a conflict error.
  2. **Shallow Clone Warning:** CI checkout must use `fetch-depth: 0` so SonarCloud has Git blame history for accurate "New Code" detection.
  3. **Quality Gate Enforcement:** Passing `sonar.qualitygate.wait=true` blocks Docker publishing and EC2 deployment whenever the Quality Gate fails.
  4. **Placeholder / Secret-Gated Activation:** If `SONAR_TOKEN` is not yet configured in GitHub Secrets, the `sonarcloud` job skips the scan cleanly with an informative notice instead of failing CI, and activates automatically as soon as `SONAR_TOKEN` is added (and `sonar-project.properties` placeholders are updated).

---

### 1.7 GitHub Actions CI Jobs (Part 1 of `.github/workflows/ci-cd.yml`)

- **Context:** No `.github/workflows/` directory exists today.
- **Exact Change:** Create `.github/workflows/ci-cd.yml` triggered on `push` (`main`), `pull_request` (`main`), and `workflow_dispatch`. Area 1 defines the first 3 jobs + PR dry-run:
  1. **`backend-ci`**:
     - `runs-on: ubuntu-latest`
     - `actions/checkout@v4`
     - `actions/setup-node@v4` (`node-version: '20'`, `cache: 'npm'`, `cache-dependency-path: backend/package-lock.json`)
     - `npm ci` → `npm run validate` → `npm run test:ci` (in `backend/`)
     - `actions/upload-artifact@v4` uploads `backend/coverage/lcov.info` (`backend-coverage`)
  2. **`frontend-ci`** *(runs in parallel with `backend-ci`)*:
     - `actions/checkout@v4`
     - `actions/setup-node@v4` (`node-version: '20'`, `cache: 'npm'`, `cache-dependency-path: frontend/package-lock.json`)
     - `npm ci --legacy-peer-deps` → `npm run test:ci` → `REACT_APP_API_URL=/api CI=true npm run build` (in `frontend/`)
     - `actions/upload-artifact@v4` uploads `frontend/coverage/lcov.info` (`frontend-coverage`)
  3. **`sonarcloud`** *(`needs: [backend-ci, frontend-ci]`)*:
     - `actions/checkout@v4` with `fetch-depth: 0`
     - `actions/download-artifact@v4` for `backend-coverage` and `frontend-coverage`
     - Uses a step-level secret guard (`env: SONAR_TOKEN: ${{ secrets.SONAR_TOKEN }}` + `if: env.SONAR_TOKEN != ''`) rather than referencing `secrets.*` directly in a job-level `if:` (which GitHub Actions rejects as invalid workflow syntax).
     - Runs `SonarSource/sonarqube-scan-action@v5` with `-Dsonar.qualitygate.wait=true` when `SONAR_TOKEN` is configured; otherwise logs a clear setup notice and skips cleanly so core CI still passes.
  4. **Pull Request Docker Build Dry-Run** *(inside `docker-build-push` when `github.event_name == 'pull_request'`)*:
     - Builds both `backend` and `frontend` Docker images with `push: false` to catch broken Dockerfiles before merge without accessing Docker Hub secrets or pushing unreviewed images.
- **Edge Cases Handled:**
  - Node 20 LTS pinned to avoid Node 24/CRA 5 native module incompatibilities.
  - Fork PRs cannot access repository secrets (`DOCKERHUB_TOKEN`, `EC2_SSH_KEY`), so CD push/deploy steps are strictly skipped on PRs.
  - Step-level `env` secret checks prevent GitHub Actions workflow validation errors (`Unrecognized named-value: 'secrets'` in job-level `if:`) and let CI succeed cleanly before external accounts are connected.

---

### 1.8 CI Edge-Case Summary & Local Verification Commands

| CI Edge Case | Root Cause | Solution Implemented |
| :--- | :--- | :--- |
| `CI=true` fails React build | CRA treats ESLint warnings as fatal errors in CI | Fix all ESLint warnings; verify `CI=true npm run build` locally |
| React 19 + CRA 5 `ERESOLVE` | `react-scripts 5.0.1` expects React 17/18 | `frontend/.npmrc` (`legacy-peer-deps=true`) + Node 20 LTS |
| `TextEncoder is not defined` in Jest | `react-router-dom@7` + CRA Jest 27/jsdom 16 | Polyfill `TextEncoder`/`TextDecoder` in `frontend/src/setupTests.js` |
| Backend tests hang / `EADDRINUSE` | Top-level `app.listen()` & 24h `setInterval` | Guard with `if (require.main === module)` + export `app` |
| Unhandled async crash in Express 4 | `GET /models/:brand` has no `try/catch` | Wrap in `try/catch` returning HTTP `500` |
| Tracked `backend/node_modules` & secrets | Missing root `.gitignore` | Add `.gitignore`, untrack `node_modules` & `.vscode/mcp.json`, rotate passwords |
| SonarCloud shallow clone / auto-scan error | Default `fetch-depth: 1`; Automatic Analysis enabled | `fetch-depth: 0` + disable Automatic Analysis in SonarCloud UI |
| GitHub Actions `secrets.*` in job-level `if:` & missing secrets | Job-level `if:` forbids `secrets` context; missing tokens fail unguarded steps | Use step-level `env` secret guards (`if: env.SECRET != ''`) for safe placeholder activation |
| Local Windows `npm.ps1` execution policy | Windows PowerShell blocks `npm.ps1` (`UnauthorizedAccess`) | Use `npm.cmd` locally (Linux CI runners unaffected) |

**Local CI Verification Commands (Windows PowerShell):**
```powershell
# 1. Backend CI verification
cd Vehicle_Rental_System_v2\backend
npm.cmd ci
npm.cmd run validate
npm.cmd run test:ci

# 2. Frontend CI verification
cd ..\frontend
npm.cmd ci --legacy-peer-deps
npm.cmd run test:ci
$env:CI="true"; $env:REACT_APP_API_URL="/api"; npm.cmd run build
```

---

## 2. Area 2 — Continuous Deployment (CD)

**Objective:** Package the CI-verified backend, frontend, and PostgreSQL database into secure, reproducible Docker containers, publish immutable versioned images to Docker Hub on every merge/push to `main`, automatically deploy them to AWS EC2 Ubuntu via SSH, verify live container & database health, and automatically roll back to the previous working version if health checks fail.

---

### 2.1 Backend Containerization

#### `[NEW]` `backend/.dockerignore`
- **Context:** Without `.dockerignore`, `COPY . .` copies local Windows `node_modules/`, `.env` secrets, and `coverage/` into the Docker build context.
- **Exact Change:**
  ```dockerignore
  node_modules
  coverage
  .env
  .env.*
  *.log
  .git
  ```
- **Why It Is Required:** Keeps build context minimal and guarantees Linux-native dependencies are installed cleanly inside the image.

#### `[NEW]` `backend/Dockerfile`
- **Context:** No backend Dockerfile exists; `backend/package.json` previously ran `nodemon`.
- **Exact Change:**
  ```dockerfile
  FROM node:20-alpine

  WORKDIR /app

  COPY package*.json ./
  RUN npm ci --omit=dev && npm cache clean --force

  COPY server.js database.js ./

  RUN chown -R node:node /app
  USER node

  EXPOSE 3060

  HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD wget -qO- http://127.0.0.1:3060/health || exit 1

  CMD ["node", "server.js"]
  ```
- **Why It Is Required:**
  - Uses lightweight `node:20-alpine` with production-only packages (`--omit=dev`).
  - Runs as non-root `USER node` (container security best practice, Proposal §10).
  - Uses `node server.js` instead of `nodemon`, avoiding devDependency crashes.
  - Built-in `HEALTHCHECK` lets Docker Compose and deployment scripts verify DB connectivity via `/health`.
- **Edge Cases Handled:** Prevents `nodemon: not found` crash, prevents root-privileged container execution, and excludes test files from the runtime image.

---

### 2.2 Frontend Containerization & Nginx Reverse Proxy

#### `[NEW]` `frontend/.dockerignore`
- **Exact Change:**
  ```dockerignore
  node_modules
  build
  coverage
  .env
  .env.*
  *.log
  .git
  ```

#### `[NEW]` `frontend/nginx.conf`
- **Context:** Running `react-scripts start` (dev server) in production is slow, insecure, and leaves backend port `3060` exposed directly to the internet with CORS headaches.
- **Exact Change:**
  ```nginx
  server {
      listen 80;
      server_name _;

      root /usr/share/nginx/html;
      index index.html;

      gzip on;
      gzip_types text/plain text/css application/json application/javascript text/xml application/xml text/javascript image/svg+xml;

      # Container healthcheck endpoint
      location = /nginx-health {
          access_log off;
          return 200 "healthy\n";
          add_header Content-Type text/plain;
      }

      # Reverse proxy /api/* -> backend:3060/* (trailing slash strips /api prefix)
      location /api/ {
          proxy_pass http://backend:3060/;
          proxy_http_version 1.1;
          proxy_set_header Host $host;
          proxy_set_header X-Real-IP $remote_addr;
          proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
          proxy_set_header X-Forwarded-Proto $scheme;
      }

      # Cache immutable hashed React assets
      location /static/ {
          expires 1y;
          add_header Cache-Control "public, immutable";
      }

      # SPA fallback (safe for both HashRouter & future BrowserRouter)
      location / {
          try_files $uri $uri/ /index.html;
      }
  }
  ```
- **Why It Is Required:**
  1. Serves static React assets cleanly at high speed with gzip compression.
  2. Reverse-proxies `/api/` to the private `backend` Docker service so port `3060` never needs to be exposed on EC2's public firewall.
  3. Eliminates browser CORS errors on EC2 because frontend and API share the same origin (`http://<EC2_IP>`).
- **Edge Cases Handled:** Trailing slash in `proxy_pass http://backend:3060/;` strips `/api` so existing Express routes (`/login`, `/search`, `/rentals`) work unchanged.

#### `[NEW]` `frontend/Dockerfile`
- **Context:** No frontend Dockerfile exists.
- **Exact Change (Multi-Stage Build):**
  ```dockerfile
  # Stage 1: Build React production bundle
  FROM node:20-alpine AS builder

  WORKDIR /app
  COPY package*.json .npmrc ./
  RUN npm ci --legacy-peer-deps

  COPY public ./public
  COPY src ./src
  COPY tailwind.config.js postcss.config.js ./

  ARG REACT_APP_API_URL=/api
  ENV REACT_APP_API_URL=${REACT_APP_API_URL}
  ENV CI=true

  RUN npm run build

  # Stage 2: Serve via lightweight Nginx
  FROM nginx:1.27-alpine

  COPY --from=builder /app/build /usr/share/nginx/html
  COPY nginx.conf /etc/nginx/conf.d/default.conf

  EXPOSE 80

  HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1/nginx-health || exit 1

  CMD ["nginx", "-g", "daemon off;"]
  ```
- **Why It Is Required:** Keeps final image small (~45 MB Nginx vs ~1 GB+ Node build tools) and enforces `CI=true` during Docker build.
- **Edge Cases Handled:** Copies `.npmrc` so `npm ci --legacy-peer-deps` works reliably; excludes dev/Node artifacts from runtime container.

---

### 2.3 PostgreSQL Containerization, Deterministic Init & Persistence

- **Context:** `database/` holds 4 SQL files (`createAllTables.sql`, `create_vehicle_availability_trigger.sql`, `update_maintenance_status.sql`, `insertSampleData.sql`) with no numeric ordering prefixes. `createAllTables.sql` runs `CREATE EXTENSION IF NOT EXISTS pgcrypto;` and sets `OWNER to postgres;`.
- **Exact Design (configured inside Compose files below):**
  - Use official `postgres:16-alpine` (includes `pgcrypto`).
  - Bind-mount all 4 SQL files read-only into `/docker-entrypoint-initdb.d/` with explicit numeric prefixes:
    - `01-createAllTables.sql`
    - `02-create_vehicle_availability_trigger.sql`
    - `03-update_maintenance_status.sql`
    - `04-insertSampleData.sql`
  - Configure named persistent volume `postgres_data:/var/lib/postgresql/data`.
  - Configure healthcheck: `pg_isready -U ${POSTGRES_USER:-postgres} -d ${POSTGRES_DB:-Vehicle_Rental_System}`.
- **Why It Is Required:** Automates Proposal §4 Objective 7 & §10 (*"Database storage will use a persistent Docker volume"*) with zero manual pgAdmin/psql steps on a fresh EC2 instance.
- **Edge Cases Handled:**
  1. **Alphabetical Ordering Hazard:** Without `01-`..`04-` prefixes, `createAllTables.sql` (`c...`) vs `create_vehicle_availability_trigger.sql` (`c..._v`) could execute out of order depending on locale (`_` vs `A`). Numeric prefixes guarantee exact execution order: tables → triggers → stored procedures → seed data.
  2. **Startup Race Condition:** Backend waits for `db` (`condition: service_healthy`) before starting, preventing `ECONNREFUSED` when `scheduleMaintenanceStatusUpdates()` runs `CALL update_maintenance_status()` on boot.
  3. **Hardcoded `OWNER to postgres`:** Document keeping `POSTGRES_USER=postgres` in `.env` so `ALTER TABLE ... OWNER to postgres` never fails.
  4. **First-Boot Credential Immutability:** Postgres only creates the database, runs `/docker-entrypoint-initdb.d/`, and sets `POSTGRES_PASSWORD` when `postgres_data` is empty. Changing `POSTGRES_PASSWORD` later in `.env` without `ALTER USER` will break auth—documented in operational guide; CD **never** runs `docker compose down -v` so user data persists across every redeploy and container restart.

---

### 2.4 Multi-Container Orchestration (Local vs. Production Compose)

#### `[NEW]` `docker-compose.yml` (Local Build & End-to-End Test Stack)
- **Context:** No `docker-compose.yml` exists.
- **Exact Change:** Defines `db`, `backend` (`build: ./backend`), and `frontend` (`build: ./frontend`, `ports: ["80:80"]`) connected on an isolated `vrs-network` bridge, with `db` healthcheck gating `backend`, and `backend` healthcheck gating `frontend`. Optionally binds `127.0.0.1:5432:5432` for local debugging only.
- **Why It Is Required:** Allows full-stack local validation (`docker compose up -d --build`) matching the exact topology that runs in production.

#### `[NEW]` `docker-compose.prod.yml` (AWS EC2 Production Deployment Stack)
- **Context:** Production EC2 should pull pre-built, scanned, versioned images from Docker Hub—never compile React/Node source code on a small `t2.micro`/`t3.micro` instance (which would run out of RAM during `react-scripts build`).
- **Exact Change:** Same `db`, `backend`, `frontend` topology, except:
  - `backend` uses `image: ${DOCKERHUB_USERNAME}/vehicle-rental-backend:${IMAGE_TAG:-latest}` (no `build:` section).
  - `frontend` uses `image: ${DOCKERHUB_USERNAME}/vehicle-rental-frontend:${IMAGE_TAG:-latest}` (no `build:` section).
  - `db` exposes **no host port** (`5432` is strictly internal to `vrs-network`).
  - All services use `restart: unless-stopped` and read config from EC2's persistent `/opt/vehicle-rental/.env`.
- **Why It Is Required:** Eliminates EC2 out-of-memory build crashes, enables instant rollback via `IMAGE_TAG`, and enforces strict network isolation.

---

### 2.5 Docker Hub Registry & Versioned Image Tagging (Part 2 of `.github/workflows/ci-cd.yml`)

- **Context:** Proposal §9 Stage 6 requires versioned Docker images stored in Docker Hub so any previous version can be restored on rollback.
- **Exact Change (`docker-build-push` job in `.github/workflows/ci-cd.yml`):**
  - Runs `needs: [sonarcloud]`.
  - Sets up `docker/setup-buildx-action@v3` with GitHub Actions layer caching (`cache-from: type=gha`, `cache-to: type=gha,mode=max`).
  - Computes short SHA tag: `SHORT_SHA=${GITHUB_SHA::7}`.
  - Checks via step-level `env` guard whether `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secrets are present on `push` to `main`:
    - **When secrets are configured (`push` to `main`):** Logs into Docker Hub (`docker/login-action@v3`) and builds + pushes (`push: true`):
      - `${DOCKERHUB_USERNAME}/vehicle-rental-backend:${SHORT_SHA}` and `:latest`
      - `${DOCKERHUB_USERNAME}/vehicle-rental-frontend:${SHORT_SHA}` and `:latest`
    - **Before secrets are configured (or on Pull Requests):** Runs full multi-stage Docker build validation with `push: false` and logs an activation notice so Dockerfiles remain continuously verified without failing on missing registry credentials.
  - Exports `outputs.image_tag=${SHORT_SHA}` and `outputs.images_pushed` to the deployment job.
- **Why It Is Required:**
  - Mutable `:latest` alone makes reliable rollbacks impossible. Immutable `:<short-sha>` tags tie every running EC2 container directly to an exact Git commit.
- **Edge Cases Handled:**
  - **Architecture Mismatch:** `ubuntu-latest` builds `linux/amd64` images by default, matching `t2.micro`/`t3.micro` x86_64 EC2 instances (warn against picking ARM64 `t4g` without multi-arch `platforms: linux/amd64,linux/arm64`).

---

### 2.6 AWS EC2 Provisioning & Cloud Security

#### `[NEW]` `scripts/ec2-setup.sh`
- **Context:** Proposal §9 Stage 7 & §10 require an AWS EC2 Ubuntu instance configured with Docker, Docker Compose, key-based SSH, and secure firewall rules.
- **Exact Change:** Idempotent setup script for Ubuntu 22.04/24.04 EC2:
  - Installs Docker Engine & `docker-compose-plugin` from official Docker APT repo.
  - Adds `ubuntu` user to the `docker` group (`usermod -aG docker ubuntu`).
  - Creates `/opt/vehicle-rental` owned by `ubuntu`.
  - Generates `/opt/vehicle-rental/.env` with a strong random `openssl rand` DB password if `.env` does not already exist (never overwrites an existing `.env`).
- **AWS Security Group & Networking Rules:**
  - **Inbound Open:** `TCP 80` (`0.0.0.0/0` — Nginx frontend + `/api` proxy), `TCP 443` (optional HTTPS), `TCP 22` (SSH — restrict to your IP or GitHub runner access as appropriate).
  - **Inbound Closed:** `TCP 3060` (Express) and `TCP 5432` (PostgreSQL) remain closed to the public internet.
  - **Elastic IP:** Allocate and attach an AWS Elastic IP so stopping/starting EC2 does not change its public IP and break the `EC2_HOST` secret.

#### `[NEW]` `docs/DEPLOYMENT_GUIDE.md` & `[MODIFY]` `Vehicle_Rental_System_v2/README.md`
- **Context:** `Vehicle_Rental_System_v2/README.md` is currently 9 lines describing manual local DB edits.
- **Exact Change:**
  - Create `docs/DEPLOYMENT_GUIDE.md` with step-by-step setup for GitHub Secrets, SonarCloud (turning OFF Automatic Analysis), Docker Hub PAT, AWS EC2 (`ec2-setup.sh`), PostgreSQL backup/restore (`pg_dump`/`psql`), and manual rollback instructions.
  - Update `Vehicle_Rental_System_v2/README.md` with architecture overview, local Docker quickstart, local non-Docker dev commands, and link to `docs/DEPLOYMENT_GUIDE.md`.

---

### 2.7 Automated EC2 Deployment, Health Verification & Auto-Rollback

- **Context:** Proposal §9 Stages 7–8 require automated deployment to EC2 and post-deployment verification.
- **Exact Change (`deploy-ec2` job in `.github/workflows/ci-cd.yml`):**
  - **Strict Gate:** `needs: [docker-build-push]` and `if: github.event_name == 'push' && github.ref == 'refs/heads/main'`.
  - **Placeholder / Secret-Gated Activation:** Uses a step-level `env` guard to check that `EC2_HOST`, `EC2_USER`, `EC2_SSH_KEY`, and `DOCKERHUB_USERNAME` secrets are configured (and `needs.docker-build-push.outputs.images_pushed == 'true'`). Until those GitHub Secrets are added, it logs a clear activation notice and skips SCP/SSH cleanly; once added, deployment activates automatically on the very next push to `main`.
  - **Concurrency Lock:** `concurrency: { group: deploy-production, cancel-in-progress: false }` prevents two rapid merges from running simultaneous SSH deployments.
  - **Step 1 — Sync Compose & SQL (`appleboy/scp-action`):** Copies `docker-compose.prod.yml` and `database/*.sql` to `/opt/vehicle-rental/` on EC2 without overwriting EC2's `.env`.
  - **Step 2 — Atomic Deploy, Health Poll & Auto-Rollback (`appleboy/ssh-action`):**
    1. Records `PREVIOUS_TAG` from `/opt/vehicle-rental/.env`.
    2. Updates `IMAGE_TAG=${NEW_SHA}` and `DOCKERHUB_USERNAME` in `/opt/vehicle-rental/.env`.
    3. Logs into Docker Hub (safe for both public and private repos) and runs `docker compose -f docker-compose.prod.yml pull`.
    4. Runs `docker compose -f docker-compose.prod.yml up -d --remove-orphans` (preserves `postgres_data` volume).
    5. **Health Poll Loop (up to 60s = 12 retries × 5s):** Checks both `curl -fsS http://127.0.0.1/api/health` and `curl -fsS -o /dev/null http://127.0.0.1/`.
    6. **Auto-Rollback on Failure:** If either check fails after 60s, logs `docker compose logs`, restores `IMAGE_TAG=${PREVIOUS_TAG}` in `.env`, re-runs `docker compose -f docker-compose.prod.yml up -d`, and exits `1` so GitHub Actions alerts the team.
    7. **Disk Cleanup on Success:** Runs `docker image prune -f` so old layers do not exhaust an 8–20 GB EC2 EBS volume.

---

### 2.8 CD Edge-Case Summary, Proposal Evaluation Matrix & Operational Commands

#### CD Edge-Case Summary

| CD Edge Case | Root Cause | Solution Implemented |
| :--- | :--- | :--- |
| Frontend calls `localhost:3060` on EC2 | 47 hardcoded URLs + CRA env baking | `API_BASE_URL=/api` + Nginx `/api/` proxy to `backend:3060` |
| Backend crashes in prod (`nodemon`) | `package.json` `"start": "nodemon"` | `"start": "node server.js"` + `npm ci --omit=dev` |
| Backend starts before Postgres ready | No startup dependency check | `pg_isready` healthcheck + `service_healthy` condition |
| SQL init runs out of order | No numeric filename prefixes | Mount as `01-`..`04-` in `/docker-entrypoint-initdb.d/` |
| Data lost / password desync on deploy | Running `down -v` or overwriting `.env` | Persistent `postgres_data` volume; SCP never overwrites `.env` |
| Concurrent merges collide on EC2 | Unserialized SSH deploy jobs | `concurrency: { group: deploy-production, cancel-in-progress: false }` |
| Broken deploy leaves site down | No post-deploy verification or rollback | 60s `/api/health` poll + automatic rollback to `PREVIOUS_TAG` |
| EC2 EBS disk fills up over time | Accumulated tagged Docker images | `docker image prune -f` after healthy deployment |
| EC2 `t2.micro` OOM during React build | Building frontend inside EC2 | Build images in GitHub Actions; EC2 only pulls pre-built images |
| Pipeline pushed before Docker Hub / EC2 secrets exist | Unconditioned push/SSH steps fail immediately | Step-level `env` secret guards run Docker build dry-run and auto-activate push/deploy once secrets are added |

#### Mapping to Proposal §11 Testing and Evaluation Plan

| Proposal §11 Check | How It Is Verified in This Plan | Expected Result |
| :--- | :--- | :--- |
| 1. Push a valid code change | Push commit to PR / `main` | GitHub Actions triggers `ci-cd.yml` automatically |
| 2. Install dependencies & build | `backend-ci` (`npm run validate`) & `frontend-ci` (`CI=true npm run build`) | Both jobs install via `npm ci` and build with 0 errors/warnings |
| 3. Run automated tests | `backend-ci` (`npm run test:ci`) & `frontend-ci` (`npm run test:ci`) | Jest + Supertest & Jest + RTL pass; coverage reports uploaded |
| 4. Introduce a controlled test failure | Break 1 assertion on a test branch/PR | `backend-ci` or `frontend-ci` fails; `sonarcloud`, `docker-build-push`, & `deploy-ec2` are blocked |
| 5. Run code analysis | `sonarcloud` job (`sonarqube-scan-action@v5`) | Analysis report + LCOV coverage appear on SonarCloud; Quality Gate evaluated |
| 6. Build Docker images | `docker-build-push` job (and local `docker compose build`) | Multi-stage `frontend` & `backend` images build cleanly |
| 7. Push images to Docker Hub | `docker-build-push` on `main` | `:<short-sha>` and `:latest` tags appear in Docker Hub |
| 8. Deploy to AWS EC2 | `deploy-ec2` job via SCP + SSH | EC2 pulls new SHA images and recreates containers via `docker compose up -d` |
| 9. Verify deployed application | Automated `/api/health` + `/` curl check & browser test | Frontend loads on `http://<EC2_IP>/`; `/api/search` returns seeded vehicles |
| 10. Restart application containers | `docker compose -f docker-compose.prod.yml restart` | All 3 containers recover healthy; newly registered users/bookings persist in `postgres_data` |

#### Local End-to-End Docker Verification & Operational Commands

```powershell
# Local full-stack Docker Compose test (after Area 1 & Area 2 files are implemented)
cd Vehicle_Rental_System_v2
Copy-Item .env.example .env
docker compose up -d --build
docker compose ps

# Verify backend health & seeded Postgres data through Nginx proxy
curl.exe -fsS http://localhost/api/health
curl.exe -fsS http://localhost/api/search

# Verify persistence across container restarts (never use -v when keeping data!)
docker compose restart
docker compose ps
```

```bash
# Manual Rollback on EC2 (if ever needed outside automated rollback)
cd /opt/vehicle-rental
sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=<previous-short-sha>/' .env
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d

# PostgreSQL Backup & Restore on EC2
docker compose -f /opt/vehicle-rental/docker-compose.prod.yml exec -T db \
  pg_dump -U postgres Vehicle_Rental_System > backup_$(date +%F).sql

cat backup_YYYY-MM-DD.sql | docker compose -f /opt/vehicle-rental/docker-compose.prod.yml exec -T db \
  psql -U postgres -d Vehicle_Rental_System
```

---

## 3. Confirmed Decisions, Required GitHub Secrets & Activation Guide

### Confirmed Implementation Decisions (Approved)

All architectural choices are finalized as follows:
1. **Static Analysis — SonarCloud (Confirmed):** Use SonarCloud (free for public GitHub repositories, zero EC2 RAM overhead) with `sonar-project.properties` placeholders ready to configure.
2. **Backend Cleanup (`backend/server.js`) (Confirmed):** Remove dead `/test` endpoints, deduplicate shadowed `/reviews/check` & `/vehicles/maintenance` routes, and replace hardcoded `new Date(2026, 3, 27)` with `new Date()`.
3. **Git Tracking Cleanup & Password Rotation (Confirmed):** Delete empty root `package-lock.json`, untrack `backend/node_modules/` & `.vscode/mcp.json` via `git rm --cached`, and rotate previously exposed dev passwords (`guccigamer22`, `fast`).
4. **Placeholder-Ready Workflow Activation (Confirmed):** `.github/workflows/ci-cd.yml` runs `backend-ci`, `frontend-ci`, and Docker build validation immediately on every push/PR; `sonarcloud`, Docker Hub image publishing, and AWS EC2 deployment auto-activate as soon as the corresponding GitHub Secrets (and `sonar-project.properties` org/project key) are added.

### Required GitHub Repository Secrets

Configure these secrets under **GitHub Repository → `Settings` → `Secrets and variables` → `Actions`**:

| Secret Name | Area | Purpose | Notes |
| :--- | :--- | :--- | :--- |
| `SONAR_TOKEN` | Area 1 (CI) | Authenticates GitHub Actions with SonarCloud | Generated in SonarCloud → *My Account → Security*; turn **OFF** Automatic Analysis in SonarCloud project settings |
| `DOCKERHUB_USERNAME` | Area 2 (CD) | Docker Hub account username | Used to tag/push images and pull on EC2 |
| `DOCKERHUB_TOKEN` | Area 2 (CD) | Docker Hub Personal Access Token | Read & Write scope (never use your account password) |
| `EC2_HOST` | Area 2 (CD) | Public IP / Elastic IP of AWS EC2 | Use an Elastic IP so stops/starts don't change the address |
| `EC2_USER` | Area 2 (CD) | SSH username on EC2 | `ubuntu` for standard Ubuntu 22.04/24.04 AMIs |
| `EC2_SSH_KEY` | Area 2 (CD) | Private SSH `.pem` key contents | Full multi-line key including `BEGIN` and `END` headers |
| `EC2_PORT` *(optional)* | Area 2 (CD) | SSH port | Defaults to `22` |

### Activation Flow (Placeholder → Live)

1. **Right after code implementation (before external accounts/secrets are added):**
   - `backend-ci` (syntax validation + Jest/Supertest + coverage) and `frontend-ci` (Jest/RTL + coverage + `CI=true` build) run and pass on GitHub Actions.
   - `docker-build-push` builds both `backend` and `frontend` Docker images (`push: false`) to verify container builds.
   - `sonarcloud` and `deploy-ec2` log clear activation notices and skip cleanly instead of failing.
2. **To activate SonarCloud:** Create project on SonarCloud, disable **Automatic Analysis**, update `sonar.projectKey` & `sonar.organization` in `sonar-project.properties`, and add `SONAR_TOKEN` to GitHub Secrets.
3. **To activate Docker Hub + AWS EC2 Deployment:** Provision an Ubuntu EC2 instance, run `scripts/ec2-setup.sh`, add `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`, `EC2_HOST`, `EC2_USER`, and `EC2_SSH_KEY` to GitHub Secrets, and push to `main`.

# Vehicle Rental System — CI/CD & Cloud Deployment Guide

This guide explains how the automated **GitHub Actions + SonarCloud + Docker Hub + AWS EC2** pipeline works and how to configure external credentials, provision EC2, verify deployments, and perform backups or rollbacks.

---

## 1. Pipeline Architecture Overview

Workflow file: [`.github/workflows/ci-cd.yml`](../.github/workflows/ci-cd.yml)

1. **Continuous Integration (Area 1 — every push to `main`, `feature/ci-pipeline`, `feature/cd-pipeline`, and PRs to `main`)**
   - `backend-ci`: Node 20, `npm ci`, `npm run validate`, Jest + Supertest unit tests with LCOV coverage.
   - `backend-integration-ci`: Real PostgreSQL 16 service seeded with `database/*.sql`, running `npm run test:integration`.
   - `frontend-ci`: Node 20, `npm ci --legacy-peer-deps`, Jest + React Testing Library coverage, `REACT_APP_API_URL=/api CI=true npm run build`.
   - `e2e-functional-ci`: Spins up PostgreSQL 16 + backend + built frontend and runs the Playwright Chromium E2E suite.
   - `security-audit`: Runs `npm audit --omit=dev --audit-level=high` on backend and frontend.
   - `sonarcloud`: Runs SonarCloud scan and enforces the Quality Gate (`-Dsonar.qualitygate.wait=true`) when `SONAR_TOKEN` is configured.
2. **Continuous Deployment (Area 2)**
   - `docker-build-push`: Runs after `sonarcloud`, `backend-integration-ci`, and `e2e-functional-ci` pass.
     - Builds `linux/amd64` Docker images for `backend/Dockerfile` and `frontend/Dockerfile` (`REACT_APP_API_URL=/api`).
     - Runs an automated full-stack `docker compose` smoke test (`/nginx-health`, `/api/health`, `/api/search` seeded vehicles, `/`) plus a `docker compose restart` persistence check.
     - On `push` or `workflow_dispatch` to `main` (when `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` are set), pushes `:<short-sha>` and `:latest` tags to Docker Hub. Otherwise runs in safe dry-run mode (`push: false`).
   - `deploy-ec2`: Runs strictly on `main` after images are pushed (when EC2 secrets are configured), serialized with `concurrency: deploy-production`.
     - Copies `docker-compose.prod.yml` and `database/*.sql` to `/opt/vehicle-rental/` on EC2 via SCP (never overwriting `/opt/vehicle-rental/.env`).
     - Updates `IMAGE_TAG` in `/opt/vehicle-rental/.env`, pulls the new SHA images, runs `docker compose -f docker-compose.prod.yml up -d --remove-orphans`, and polls `/api/health`, `/`, and `/api/search` for 60s.
     - Automatically rolls back to `PREVIOUS_TAG` if health verification fails, and prunes dangling images on success.

---

## 2. Required GitHub Repository Secrets

Configure these under **GitHub Repository → `Settings` → `Secrets and variables` → `Actions`**:

| Secret Name | Stage | Required Value |
| :--- | :--- | :--- |
| `SONAR_TOKEN` | Area 1 (SonarCloud) | Token from SonarCloud → *My Account → Security* |
| `DOCKERHUB_USERNAME` | Area 2 (Docker Hub & EC2) | Your Docker Hub username |
| `DOCKERHUB_TOKEN` | Area 2 (Docker Hub & EC2) | Docker Hub Personal Access Token (**Read & Write** scope) |
| `EC2_HOST` | Area 2 (EC2 Deploy) | AWS EC2 Public IP / Elastic IP (or DNS name) |
| `EC2_USER` | Area 2 (EC2 Deploy) | SSH username (e.g., `ubuntu` on Ubuntu AMIs) |
| `EC2_SSH_KEY` | Area 2 (EC2 Deploy) | Full contents of your `.pem` private key (`-----BEGIN ...-----` to `-----END ...-----`) |
| `EC2_PORT` *(optional)* | Area 2 (EC2 Deploy) | SSH port (defaults to `22` if unset) |

### SonarCloud Setup Notes
1. Update `sonar.projectKey` and `sonar.organization` in [`sonar-project.properties`](../sonar-project.properties) to match your SonarCloud project.
2. In SonarCloud **Project Settings → Analysis Method**, turn **OFF** *Automatic Analysis* so `sonarqube-scan-action` in GitHub Actions does not conflict.

### Docker Hub Token Setup
1. Sign in to Docker Hub → **Account Settings → Personal access tokens → Generate new token**.
2. Grant **Read & Write** permissions and save it as `DOCKERHUB_TOKEN`.

---

## 3. AWS EC2 Provisioning & Security

### Recommended Instance Spec
- **OS:** Ubuntu Server 22.04 LTS or 24.04 LTS (**x86_64 / amd64**).
  - *Important:* Use x86_64 (`t2.micro` or `t3.micro`) rather than ARM64 (`t4g`), because GitHub Actions builds `linux/amd64` images.
- **Storage:** At least `15–20 GB` gp3 EBS volume.
- **Networking:** Allocate and attach an **Elastic IP** so stopping/starting the instance does not change `EC2_HOST`.

### AWS Security Group Rules
| Type | Port | Source | Purpose |
| :--- | :--- | :--- | :--- |
| HTTP | `80` | `0.0.0.0/0` | Public Nginx frontend + `/api/` reverse proxy |
| SSH | `22` | Your IP / GitHub Actions access | Automated SSH deployment & administration |
| Custom TCP | `3060` | **CLOSED** (do not expose) | Backend stays private inside `vrs-network` |
| PostgreSQL | `5432` | **CLOSED** (do not expose) | Database stays private inside `vrs-network` |

### Bootstrap EC2 Instance
SSH into your new Ubuntu EC2 instance and run [`scripts/ec2-setup.sh`](../scripts/ec2-setup.sh):

```bash
curl -fsSLO https://raw.githubusercontent.com/<YOUR_GITHUB_USER>/<YOUR_REPO>/main/scripts/ec2-setup.sh
sudo bash ec2-setup.sh
```

Or copy `scripts/ec2-setup.sh` from your local repo and run `sudo bash ec2-setup.sh`.

The script idempotently:
- Installs Docker Engine and `docker-compose-plugin`.
- Adds `ubuntu` to the `docker` group.
- Adds a 2 GB swapfile on low-memory instances (`< 2 GB` RAM).
- Creates `/opt/vehicle-rental` and `/opt/vehicle-rental/database`.
- Generates `/opt/vehicle-rental/.env` with `POSTGRES_USER=postgres` and a strong random 48-character password (never overwrites an existing `.env`).

---

## 4. Day-2 Operations (EC2)

### Check Container Status & Logs
```bash
cd /opt/vehicle-rental
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f --tail=100
```

### Verify Health & Persistence
```bash
curl -fsS http://127.0.0.1/nginx-health
curl -fsS http://127.0.0.1/api/health
curl -fsS http://127.0.0.1/api/search

# Restart services without deleting postgres_data volume (NEVER use -v in production)
docker compose -f docker-compose.prod.yml restart
```

### Manual Rollback to a Previous Git SHA
```bash
cd /opt/vehicle-rental
sed -i 's/^IMAGE_TAG=.*/IMAGE_TAG=<previous-7-char-sha>/' .env
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d --remove-orphans
```

### Blue-Green Deployment & Instant Slot Rollback
Production runs a zero-downtime Blue-Green architecture via `edge-proxy` (port `80`) routing to either `frontend-blue` → `backend-blue` or `frontend-green` → `backend-green`, sharing PostgreSQL (`db`).

Check the currently active slot:
```bash
curl -fsSI http://<EC2_IP>/ | grep -i X-Deployment-Color
# or on EC2:
cat /opt/vehicle-rental/.active_color
```

Instant manual rollback (example: switching traffic back from `green` to `blue` in ~2 seconds):
```bash
cd /opt/vehicle-rental
docker compose -f docker-compose.prod.yml up -d --no-deps backend-blue frontend-blue
cp nginx/upstream-blue.inc nginx/active.inc
docker compose -f docker-compose.prod.yml exec -T edge-proxy nginx -t
docker compose -f docker-compose.prod.yml exec -T edge-proxy nginx -s reload
echo "blue" > .active_color
```

### PostgreSQL Backup & Restore
```bash
# Backup
docker compose -f /opt/vehicle-rental/docker-compose.prod.yml exec -T db \
  pg_dump -U postgres Vehicle_Rental_System > backup_$(date +%F).sql

# Restore
cat backup_YYYY-MM-DD.sql | docker compose -f /opt/vehicle-rental/docker-compose.prod.yml exec -T db \
  psql -U postgres -d Vehicle_Rental_System
```

> **Important Note on PostgreSQL Credentials:** PostgreSQL only initializes `POSTGRES_PASSWORD` and runs `/docker-entrypoint-initdb.d/*.sql` on first boot when the `postgres_data` volume is empty. If you ever change `POSTGRES_PASSWORD` in `/opt/vehicle-rental/.env` later, also update the database role password inside PostgreSQL via `ALTER USER postgres WITH PASSWORD '...';`.

#!/usr/bin/env bash
set -euo pipefail

# Idempotent AWS EC2 Ubuntu 22.04 / 24.04 provisioning script
# for the Vehicle Rental System production Docker Compose stack.
# Usage: sudo bash scripts/ec2-setup.sh

if [ "${EUID}" -ne 0 ]; then
  echo "Please run this script with sudo: sudo bash $0" >&2
  exit 1
fi

TARGET_USER="${SUDO_USER:-ubuntu}"
if ! id "${TARGET_USER}" >/dev/null 2>&1; then
  TARGET_USER="root"
fi

APP_DIR="/opt/vehicle-rental"

echo "[1/5] Updating apt packages and installing prerequisites..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y ca-certificates curl gnupg openssl

if ! command -v docker >/dev/null 2>&1; then
  echo "[2/5] Installing Docker Engine and Docker Compose plugin..."
  install -m 0755 -d /etc/apt/keyrings
  . /etc/os-release
  curl -fsSL "https://download.docker.com/linux/${ID}/gpg" | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg

  echo \
    "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/${ID} \
    ${VERSION_CODENAME} stable" > /etc/apt/sources.list.d/docker.list

  apt-get update -y
  apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
else
  echo "[2/5] Docker is already installed ($(docker --version))."
fi

systemctl enable --now docker

if [ "${TARGET_USER}" != "root" ]; then
  usermod -aG docker "${TARGET_USER}"
fi

echo "[3/5] Checking memory and configuring swap for small instances if needed..."
TOTAL_MEM_KB=$(awk '/MemTotal/ {print $2}' /proc/meminfo)
if [ "${TOTAL_MEM_KB}" -lt 2000000 ] && [ ! -f /swapfile ] && ! swapon --show | grep -q '/swapfile'; then
  fallocate -l 2G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=2048
  chmod 600 /swapfile
  mkswap /swapfile
  swapon /swapfile
  if ! grep -q '^/swapfile ' /etc/fstab; then
    echo '/swapfile none swap sw 0 0' >> /etc/fstab
  fi
  echo "Created 2G swapfile to protect low-memory EC2 instance."
else
  echo "Swap or sufficient RAM already present; skipping swap creation."
fi

echo "[4/5] Preparing ${APP_DIR}..."
mkdir -p "${APP_DIR}/database" "${APP_DIR}/nginx"
chown -R "${TARGET_USER}:${TARGET_USER}" "${APP_DIR}"

ENV_FILE="${APP_DIR}/.env"
if [ ! -f "${ENV_FILE}" ]; then
  echo "[5/5] Generating initial ${ENV_FILE} with a strong random DB password..."
  DB_PASS=$(openssl rand -hex 24)
  EC2_PUBLIC_IP=$(curl -fsS --max-time 3 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)

  CORS_VALUE="http://localhost"
  if [ -n "${EC2_PUBLIC_IP}" ]; then
    CORS_VALUE="http://${EC2_PUBLIC_IP},http://localhost"
  fi

  cat > "${ENV_FILE}" <<EOF
# PostgreSQL Configuration (keep POSTGRES_USER=postgres to match SQL OWNER statements)
POSTGRES_USER=postgres
POSTGRES_PASSWORD=${DB_PASS}
POSTGRES_DB=Vehicle_Rental_System

# Backend Configuration
PORT=3060
NODE_ENV=production
DB_HOST=db
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=${DB_PASS}
DB_NAME=Vehicle_Rental_System
CORS_ORIGIN=${CORS_VALUE}

# Docker Hub Deployment (updated automatically on deploy)
DOCKERHUB_USERNAME=replace_with_dockerhub_username
IMAGE_TAG=latest
BLUE_IMAGE_TAG=latest
GREEN_IMAGE_TAG=latest
EOF

  chown "${TARGET_USER}:${TARGET_USER}" "${ENV_FILE}"
  chmod 600 "${ENV_FILE}"
else
  echo "[5/5] Existing ${ENV_FILE} detected; preserving existing credentials."
fi

echo ""
echo "=================================================================="
echo "EC2 setup complete!"
echo "Next steps:"
echo "  1. Re-login (or run 'newgrp docker') if using user '${TARGET_USER}' interactively."
echo "  2. Verify AWS Security Group inbound rules:"
echo "       - Allow TCP 80  from 0.0.0.0/0 (Nginx frontend + /api proxy)"
echo "       - Allow TCP 22  from your trusted IP / GitHub Actions runner access"
echo "       - Keep TCP 3060 and TCP 5432 CLOSED to the public internet"
echo "  3. Add GitHub Repository Secrets: DOCKERHUB_USERNAME, DOCKERHUB_TOKEN,"
echo "     EC2_HOST, EC2_USER, EC2_SSH_KEY (and optional EC2_PORT)."
echo "  4. Push or merge to 'main' to trigger automated deployment."
echo "=================================================================="

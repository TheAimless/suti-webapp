#!/usr/bin/env bash
set -euo pipefail

echo "=== SuTi Education Web App — Linux Localhost Setup ==="

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js is not installed. Please install Node.js 24 LTS (or 22+ LTS) from https://nodejs.org/"
  exit 1
fi

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker is not installed. Please install Docker Engine & Compose first."
  exit 1
fi

if [ ! -f .env ]; then
  cp .env.example .env
  echo "Created .env from .env.example"
  echo "Action needed: set SQL_PASSWORD and SQL_ADMIN_PASSWORD in .env before starting Docker."
fi

if grep -Eq '^SQL_PASSWORD=$' .env; then
  echo "Error: SQL_PASSWORD in .env is empty. Please set a local database password in .env and re-run."
  exit 1
fi

mkdir -p uploads

echo "Installing Node.js dependencies..."
npm install

echo "Starting PostgreSQL database container..."
docker compose up -d

echo "Waiting 5 seconds for PostgreSQL to initialize..."
sleep 5

echo "Building frontend bundle..."
npm run build

echo "Starting SuTi Education Web App on http://localhost:3000 ..."
NODE_ENV=production npm start

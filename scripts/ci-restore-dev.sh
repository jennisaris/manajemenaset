#!/usr/bin/env bash
set -e

APP_DIR="/home/app01-garuda/sekjen-smartdikti"
cd "$APP_DIR"

echo "=== Membaca env.notes ==="
if [ ! -f "env.notes" ]; then
  echo "Error: env.notes tidak ditemukan di $APP_DIR" >&2
  exit 1
fi

# Load variables from env.notes
export $(grep -E '^[A-Za-z_]+=' env.notes | xargs)

if [ -z "${DATABASE_URL:-}" ]; then
  echo "Error: DATABASE_URL kosong di env.notes" >&2
  exit 1
fi

echo "DATABASE_URL terdeteksi. Memulai restore ke PostgreSQL development..."

if [ -f "backup.sql" ]; then
  echo "Menjalankan psql restore dari backup.sql..."
  docker run --rm --network host -e DATABASE_URL="$DATABASE_URL" -v "$APP_DIR/backup.sql:/backup.sql" postgres:16-alpine psql "$DATABASE_URL" -f /backup.sql
  
  echo "Verifikasi jumlah data hasil restore:"
  docker run --rm --network host -e DATABASE_URL="$DATABASE_URL" postgres:16-alpine psql "$DATABASE_URL" -c "SELECT count(*) as total_issues FROM asset_issues; SELECT count(*) as total_assets FROM assets;"
  
  rm -f "$APP_DIR/backup.sql"
  echo "Backup.sql sementara berhasil dibersihkan."
else
  echo "Peringatan: backup.sql tidak ditemukan di $APP_DIR, melewati tahap restore."
fi

echo "=== Selesai Restore Database ==="

# Laporan Knowledge Graph Graphify: Sistem Manajemen Aset Kemdiktisaintek (SMART-DIKTI)

**Waktu Analisis:** 29 Oktober 2026  
**Versi Graf:** v2.6.0  
**Direktori Proyek:** `c:\xampp\htdocs\manajemenaset`  
**Statistik AST:** **117 Node** | **314 Relasi (Edges)** | **7 Komunitas Arsitektur** | **7 God Nodes**  
**Teknologi Utama:** Next.js 16.2.6 (App Router) + React 19 + TypeScript 5 + PostgreSQL 16 (`pg.Pool`) + Leaflet GIS + Recharts + TailwindCSS v4 + GitLab CI/CD Docker Compose  

---

## 1. Ringkasan Arsitektur Eksekutif

**SMART-DIKTI** (*Sistem Manajemen Aset Real-Time Kemdiktisaintek*) mengimplementasikan arsitektur **Clean Modular Full-Stack Next.js** yang terbagi ke dalam **7 komunitas terisolasi**:

1. **Frontend Shell, Navigation & Analytics (`ui_shell_analytics`)**: Kontainer aplikasi utama (`app-shell.tsx`), orkestrator dasbor (`dashboard.tsx`), analitik portofolio 580+ permasalahan BMN lintas jenis Satker (`bmn-issue-inventory-dashboard.tsx`), grafik universitas (`admin-university-charts.tsx`), dan ekspor laporan.
2. **Feature Modules & GIS Spasial (`ui_features_gis`)**: Modul inventaris tanah & bangunan, 3 kategori BMN (Alat Angkutan, Khusus TIK, Non-TIK), peta interaktif Leaflet layar penuh & per-unit, *bulk asset uploader*, pusat verifikasi berjenjang, serta manajer tiket permasalahan 6 tahap (`issue-manager.tsx`).
3. **API Routes & Endpoints (`api_controllers`)**: 16 endpoint REST App Router (`/api/mvp-data`, `/api/assets`, `/api/assets/bulk-upload`, `/api/bmn/[category]`, `/api/issues`, `/api/issues/progress`, `/api/satker`, `/api/uploads`, `/api/auth/*`, `/api/admin/users`, dll.).
4. **Server Security, Middleware & Infra (`server_security_infra`)**: Pengelolaan sesi JWT terenkripsi HTTP-only (`session.ts`), proteksi *Double-Submit CSRF Guard* (`csrf-guard.ts`), pembatas laju *Sliding Window* (`rate-limiter.ts`), kebijakan kata sandi (`password-policy.ts`), validasi input, TTL *in-memory cache*, dan *structured logger*.
5. **Domain Services & Repositories (`server_domain_repo`)**: Facade penyatu `local-repository.ts`, 6 *domain services*, 7 *data access repositories* berisolasi multi-tenant Satker, serta pool koneksi PostgreSQL terkelola (`db.ts`).
6. **Shared Types, Utilities & Database (`shared_core`)**: Pusat kontrak tipe (`types.ts`), standar pembobotan 6 tahap penyelesaian masalah BMN (`issue-stages.ts`), matriks kategori isu (`issue-category.ts`), kalkulasi poligon GeoJSON (`geo.ts`), RBAC (`auth.ts`, `role-utils.ts`), dan skema basis data (`db/schema.sql`, `db/indexes.sql`, `db/backup.sql`).
7. **DevOps, CI/CD & Data Sync Pipeline (`devops_cicd_data`)**: Pipeline otomasi GitLab CI (`.gitlab-ci.yml`) ke `registry-pd.dikti.go.id`, orkestrasi kontainer (`app-compose.yml`, `Dockerfile`), pemulihan otomatis basis data server *development* (`scripts/ci-restore-dev.sh`), serta skrip ETL impor Excel permasalahan & DIM BMN.

---

## 2. Peta Topologi 7 Komunitas Subsistem

```
+---------------------------------------------------------------------------------------------------------------+
|                                   KOMUNITAS 1: FRONTEND SHELL & ANALYTICS                                     |
|  layout.tsx -> page.tsx -> app-shell-wrapper.tsx -> app-shell.tsx (Sidebar / BottomNav)                       |
|  dashboard.tsx -> bmn-issue-inventory-dashboard.tsx | executive-analytics.tsx | admin-university-charts.tsx   |
+------------------------------------------------------+--------------------------------------------------------+
                                                       |
                                                       v
+---------------------------------------------------------------------------------------------------------------+
|                                 KOMUNITAS 2: FEATURE MODULES & GIS SPASIAL                                    |
|  - Tanah & Gedung : asset-list.tsx, bulk-asset-uploader.tsx, asset-table.tsx, asset-form-drawer.tsx           |
|  - BMN 3 Kategori : bmn-manager.tsx, bmn-table.tsx, bmn-form-drawer.tsx, bmn-detail-modal.tsx                 |
|  - Spasial GIS    : full-page-map.tsx, asset-map.tsx, location-picker.tsx, single-asset-map.tsx               |
|  - Alur Kerja     : issue-manager.tsx (6 Tahap), verification-center.tsx, user-role-manager.tsx               |
+------------------------------------------------------+--------------------------------------------------------+
                                                       | HTTP Fetch + Header x-csrf-token (api-client.ts)
                                                       v
+---------------------------------------------------------------------------------------------------------------+
|                              KOMUNITAS 3: API ROUTES & ENDPOINTS (16 Routes)                                  |
|  /api/mvp-data | /api/assets | /api/assets/bulk-upload | /api/bmn/[category] | /api/issues                    |
|  /api/issues/progress | /api/satker | /api/uploads | /api/admin/users | /api/auth/{login,logout,session,...}  |
+------------------------------------------------------+--------------------------------------------------------+
                                                       |
                                                       v
+---------------------------------------------------------------------------------------------------------------+
|                        KOMUNITAS 4: SERVER SECURITY, MIDDLEWARE & INFRASTRUCTURE                              |
|  session.ts (JWT Cookie) | csrf-guard.ts & csrf.ts | rate-limiter.ts | password-policy.ts | validation.ts     |
|  cache.ts (TTL Cache)    | logger.ts               | bootstrap.ts                                             |
+------------------------------------------------------+--------------------------------------------------------+
                                                       |
                                                       v
+---------------------------------------------------------------------------------------------------------------+
|                           KOMUNITAS 5: DOMAIN SERVICES & REPOSITORIES (PostgreSQL)                            |
|  Facade Barrel : local-repository.ts                                                                          |
|  Services      : dashboard-service, asset-service, issue-service, user-service, email-service, utilization    |
|  Repositories  : asset, bmn, issue, satker, user, disposal, utilization  --->  db.ts (pg.Pool)                |
+------------------------------------------------------+--------------------------------------------------------+
                                                       |
                         +-----------------------------+-----------------------------+
                         v                                                           v
+--------------------------------------------------+       +----------------------------------------------------+
|   KOMUNITAS 6: SHARED CORE & DATABASE SCHEMA     |       |   KOMUNITAS 7: DEVOPS, CI/CD & DATA PIPELINE       |
| - types.ts (67 Inbound Imports)                  |       | - .gitlab-ci.yml -> Dockerfile & app-compose.yml   |
| - issue-stages.ts (Bobot 6 Tahap BMN: 5%-100%)   |       | - scripts/ci-restore-dev.sh & export-backup-sql    |
| - issue-category.ts, auth.ts, satker-utils.ts    |       | - scripts/import-database-permasalahan.mjs (580+)  |
| - db/schema.sql, db/indexes.sql, db/backup.sql   |       | - scripts/import-dim-bmn.mjs & postbuild.mjs       |
+--------------------------------------------------+       +----------------------------------------------------+
```

---

## 3. Analisis "God Nodes" & Hub Kritis Hasil Ekstraksi AST

| Node / Berkas | Komunitas | Skor Sentralitas | Derajat AST (In / Out) | Peran Kritis & Mitigasi Perubahan |
|---|---|:---:|:---:|---|
| `src/lib/types.ts` | Shared Core | **0.99** | 67 Masuk / 0 Keluar | Kontrak tipe tunggal seluruh aplikasi. Setiap perubahan wajib diverifikasi dengan `npx tsc --noEmit`. |
| `db/schema.sql` | Shared Core | **0.96** | Fondasi DDL | Sumber kebenaran tabel relasional PostgreSQL, *foreign keys*, dan *soft-delete*. Sinkronkan selalu dengan `db/indexes.sql`. |
| `src/lib/server/local-repository.ts` | Server Domain & Repo | **0.94** | 12 Masuk / 7 Repo | *Facade barrel* yang menyatukan seluruh akses repositori bagi route API dan *services*. |
| `src/lib/server/db.ts` | Server Domain & Repo | **0.93** | 16 Masuk / 2 Keluar | Manajer pool koneksi `pg.Pool`. Seluruh query wajib menggunakan parameter `$1, $2` untuk mencegah SQL Injection. |
| `src/components/dashboard.tsx` | Frontend Shell & Analytics | **0.92** | 1 Masuk / 18 Keluar | Hub orkestrasi utama antara metrik eksekutif, analitik permasalahan BMN, peta, dan sub-modul manajemen aset. |
| `src/lib/server/session.ts` | Server Security & Infra | **0.91** | 15 Masuk / 4 Keluar | Penjaga sesi JWT terenkripsi yang dipanggil oleh hampir seluruh endpoint API terproteksi. |
| `src/components/app-shell.tsx` | Frontend Shell & Analytics | **0.89** | 1 Masuk / 10 Keluar | Kerangka utama navigasi responsif (Sidebar desktop & BottomNav mobile) serta manajemen konteks autentikasi. |

---

## 4. Alur Pembobotan 6 Tahap Penyelesaian Permasalahan BMN (Baru pada v2.6.0)

Diimplementasikan melalui `src/lib/issue-stages.ts`, `src/components/issue-manager.tsx`, dan divisualisasikan secara agregat pada `src/components/bmn-issue-inventory-dashboard.tsx` sesuai standar Kemdiktisaintek:

```mermaid
flowchart LR
    T1["Tahap 1: Dokumen SIMAN\nBobot +5% (Akumulatif 5%)"] --> T2["Tahap 2: Kronologi & Pengolahan\nBobot +10% (Akumulatif 15%)"]
    T2 --> T3["Tahap 3: KPB & Biro Keuangan\nBobot +20% (Akumulatif 35%)"]
    T3 --> T4["Tahap 4: Internal PB & Instansi Lain\nBobot +25% (Akumulatif 60%)"]
    T4 --> T5["Tahap 5: PB & Pengelola Barang\nBobot +35% (Akumulatif 95%)"]
    T5 --> T6["Tahap 6: Selesai\nBobot +5% (Akumulatif 100%)"]
```

Setiap Satker diklasifikasikan secara otomatis ke dalam 5 kelompok institusi (**PTNBH**, **BLU**, **PNBP**, **LLDIKTI**, dan **SATKER PUSAT**) dan 4 kategori permasalahan (**Administrasi**, **Perkara Hukum**, **Sengketa**, serta **Sengketa Non Litigasi**).

---

## 5. Alur Pipeline CI/CD & Sinkronisasi Database Development (Baru pada v2.6.0)

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer (Branch: development)
    participant GitLab as GitLab CI (.gitlab-ci.yml)
    participant Reg as registry-pd.dikti.go.id
    participant SSH as Server Dev (sekjen-smartdikti)
    participant PG as PostgreSQL Container

    Dev->>GitLab: git push origin development
    GitLab->>GitLab: Stage build (Dockerfile + scripts/postbuild.mjs)
    GitLab->>Reg: Push image dev-v1.0.$CI_PIPELINE_IID & dev-latest
    GitLab->>SSH: Tulis env.notes (chmod 600) & app-compose.yml
    GitLab->>SSH: Unggah db/backup.sql
    GitLab->>PG: Eksekusi scripts/ci-restore-dev.sh (Restore skema & 580+ data isu)
    GitLab->>SSH: Jalankan deploy-sekjen-smartdikti.sh (Restart Container)
```

---

## 6. Rekomendasi Pemeliharaan Arsitektur

1. **Modularisasi Bertahap `dashboard.tsx`**:
   - Dengan 18 ketergantungan keluar, pertahankan pemisahan komponen analitik berat ke sub-komponen terdedikasi seperti `bmn-issue-inventory-dashboard.tsx` dan `admin-university-charts.tsx`.
2. **Konsistensi Jalur Data Server**:
   - Gunakan `local-repository.ts` atau *domain services* (`asset-service.ts`, `issue-service.ts`, `dashboard-service.ts`) secara konsisten di dalam route API agar aturan isolasi `satker_code` tetap terpusat.
3. **Keamanan Pipeline Restore Database**:
   - Pastikan skrip otomatis `scripts/ci-restore-dev.sh` pada `.gitlab-ci.yml` tetap dibatasi ketat hanya untuk *branch* `development` sebelum merancang *pipeline* menuju lingkungan *production*.

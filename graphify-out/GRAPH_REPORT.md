# Laporan Knowledge Graph Graphify: Sistem Manajemen Aset Universitas (SMART-DIKTI)

**Waktu Analisis:** 26 Oktober 2026  
**Versi Sistem:** v2.5.0  
**Direktori Proyek:** `c:\xampp\htdocs\manajemenaset`  
**Teknologi Utama:** Next.js 16 (App Router) + PostgreSQL 16 (`pg.Pool`) + Leaflet GIS + TailwindCSS + Double-Submit CSRF Guard + Sliding Window Rate Limiting  

---

## 1. Ringkasan Arsitektur Eksekutif

**SMART-DIKTI** (*Sistem Management & Asset Real-Time Kemdiktisaintek*) dirancang dengan arsitektur **Clean Modular Full-Stack Next.js** yang memisahkan secara tegas:
- **Lapisan Presentasi Frontend**: App Shell responsif, router tab dinamis, peta interaktif GIS Leaflet, dan dashboard analitik eksekutif.
- **Lapisan REST API & Kontroler**: Handler App Router (`route.ts`) dengan validasi payload skema terstruktur.
- **Lapisan Keamanan & Middleware**: Verifikasi token JWT, proteksi Double-Submit CSRF Guard, pembatas laju request (*Sliding Window Rate Limiter*), dan structured audit logger.
- **Lapisan Bisnis & Repositori Data**: Domain services dan repositori terisolasi per entitas bisnis (Asset, BMN, Tiket Masalah, Penghapusan Aset, dan Utilisasi).
- **Lapisan Persistensi Relasional**: Pool koneksi PostgreSQL 16 lokal (`pg`), skema multi-tenant terindeks Satker, trigger audit log, dan soft-delete.

Aplikasi ini mencakup seluruh siklus hidup aset perguruan tinggi:
1. **Inventarisasi Aset Fisik**: Pencatatan tanah, gedung/bangunan, dan BMN (peralatan, mesin TIK/non-TIK, dan kendaraan).
2. **Pemetaan Spasial GIS Terintegrasi**: Titik koordinat, polygon boundary lahan kampus, visualisasi marker clustering, dan modal peta fullscreen pada setiap sub-menu BMN.
3. **Alur Verifikasi Bertingkat**: Operator Satker $\to$ Admin Aset Kampus $\to$ Pimpinan/Rektorat.
4. **Pemanfaatan & Pendapatan PNBP**: Perjanjian Kerja Sama (PKS), monitoring jangka waktu kontrak sewa, dan realisasi penerimaan kas negara.
5. **Pemeliharaan & Tiket Masalah Multi-Tahap**: Pelaporan aduan kerusakan, klasifikasi urgensi via `issue-category.ts`, riwayat progres bertahap (*investigasi*, *pengerjaan*, *selesai*), bukti foto, dan notifikasi email SMTP.
6. **Penghapusan Aset (BMN Disposal)**: Pengusulan pemusnahan, hibah, atau lelang aset BMN dengan dokumentasi persetujuan resmi KPKNL.

---

## 2. Peta Topologi & Komunitas Subsistem (6 Lapisan)

```
+-----------------------------------------------------------------------------------------------------------+
|                                      LAPISAN PRESENTASI (FRONTEND)                                        |
|  src/app/layout.tsx  |  src/app/page.tsx  |  src/app/map/page.tsx                                         |
|  src/components/app-shell.tsx  <--->  src/components/sidebar.tsx                                          |
+------------------------------------+---------------------------------------------+------------------------+
                                     |                                             |
    +--------------------------------+                                             +-------------------+
    |                                                                                                  |
+---v-------------------------------------------------------+             +----------------------------v----+
| KOMUNITAS 1: FRONTEND SHELL & ANALYTICS                   |             | KOMUNITAS 2: FEATURE MODULES & GIS |
| - dashboard.tsx                                           |             | - asset-list.tsx                   |
| - executive-analytics.tsx                                 |             |   * asset-table.tsx                |
| - admin-university-charts.tsx (New)                       |             |   * asset-form-drawer.tsx          |
| - reports-manager.tsx                                     |             |   * asset-detail-modal.tsx         |
| - auth-panel.tsx                                          |             |   * asset-location-modal.tsx       |
+-------------------+---------------------------------------+             |   * single-asset-map.tsx           |
                    |                                                     | - bmn/bmn-manager.tsx              |
                    |                                                     |   * bmn-table.tsx                  |
                    |                                                     |   * bmn-form-drawer.tsx            |
                    |                                                     |   * bmn-map-modal.tsx (GIS)        |
                    |                                                     |   * bmn-single-map.tsx             |
                    |                                                     | - bmn-disposal-manager.tsx         |
                    |                                                     | - verification-center.tsx          |
                    |                                                     | - utilization-manager.tsx          |
                    |                                                     | - issue-manager.tsx (Multi-Stage)  |
                    |                                                     | - full-page-map.tsx (GIS Hub)      |
                    |                                                     | - user-role-manager.tsx            |
                    |                                                     +--------------+---------------------+
                    |                                                                    |
                    +------------------------------+-------------------------------------+
                                                   | HTTP API Requests (dengan CSRF Header)
+--------------------------------------------------v--------------------------------------------------------+
| KOMUNITAS 3: REST API & KONTROLER (src/app/api/)                                                          |
| /api/auth | /api/assets | /api/bmn | /api/disposals | /api/issues | /api/issues/progress | /api/uploads   |
| /api/bmn/[category] | /api/utilizations | /api/satker | /api/admin/users                                  |
+--------------------------------------------------+--------------------------------------------------------+
                                                   |
+--------------------------------------------------v--------------------------------------------------------+
| KOMUNITAS 4: KEAMANAN SERVER & MIDDLEWARE INFRA (src/lib/server/)                                         |
| - Session Guard: session.ts (JWT Cookie Encrypted)        - Security Guard: csrf-guard.ts & csrf.ts       |
| - Rate Limiter: rate-limiter.ts (Sliding Window)          - Validation: validation.ts (Sanitize Input)    |
| - Infrastructure: cache.ts (In-Memory TTL Cache)          - Structured Logging: logger.ts                 |
+--------------------------------------------------+--------------------------------------------------------+
                                                   |
+--------------------------------------------------v--------------------------------------------------------+
| KOMUNITAS 5: DOMAIN SERVICES & REPOSITORIS (src/lib/server/)                                              |
| - Services: dashboard-service.ts, email-service.ts, user-service.ts, issue-service.ts                     |
| - Repositories: asset-repository.ts, bmn-repository.ts, issue-repository.ts, disposal-repository.ts,     |
|   user-repository.ts, satker-repository.ts, utilization-repository.ts                                     |
| - Database Engine: db.ts (PostgreSQL Managed Pool)                                                        |
+--------------------------------------------------+--------------------------------------------------------+
                                                   |
+--------------------------------------------------v--------------------------------------------------------+
| KOMUNITAS 6: DATABASE & SHARED CORE                                                                       |
| - Skema Relasional: db/schema.sql (12+ Tabel Relasional, Audit Triggers, Soft Delete, Multi-Tenant Satker) |
| - Shared Core Contracts: src/lib/types.ts (God Node), role-utils.ts, geo.ts, issue-category.ts,           |
|   excel-export.ts, api-client.ts, csrf-client.ts                                                          |
+-----------------------------------------------------------------------------------------------------------+
```

---

## 3. Analisis "God Nodes" & Hub Kritis Arsitektur

| Node / Berkas | Tipe / Komunitas | Skor Sentralitas | Ketergantungan Masuk/Keluar | Analisis Risiko & Strategi Mitigasi |
|---|---|---|---|---|
| `src/lib/types.ts` | Pusat Kontrak Tipe (God Node) | **0.98 (Kritis)** | Diimpor oleh 35+ modul | Kontrak domain tunggal seluruh aplikasi. Setiap perubahan interface wajib diverifikasi dengan `npx tsc --noEmit` untuk mencegah type break. |
| `src/lib/server/repositories/asset-repository.ts` | Data Access Layer (God Node) | **0.91 (Tinggi)** | 8 API & Services memanggil | Seluruh operasi inventaris tanah dan gedung berpusat di sini. Menggunakan isolasi multi-tenant query berbasis `satker_code`. Wajib audit SQL Injection secara kontinu. |
| `src/components/app-shell.tsx` | Master UI Shell (God Node) | **0.94 (Tinggi)** | Menampung seluruh tab & modal | Mengorkestrasi sesi autentikasi, status tab aktif, toast, dan pembatasan menu RBAC. Hindari akumulasi state lokal yang tidak esensial. |
| `src/components/dashboard.tsx` | Dashboard Eksekutif (God Node) | **0.89 (Tinggi)** | Mengonsumsi 4 service data | Titik temu ringkasan data universitas. Telah dioptimasi dengan query kompresi payload dan visualisasi non-blocking. |
| `src/lib/server/db.ts` | PostgreSQL Connection Pool | **0.92 (Kritis)** | Digunakan oleh seluruh repositori | Menjaga stabilitas pool koneksi database. Menggunakan parameter pooling terukur untuk mencegah kehabisan koneksi pada traffic tinggi. |
| `db/schema.sql` | Skema Basis Data Relasional | **0.95 (Kritis)** | Fondasi seluruh sistem | Sumber kebenaran skema data (DDL, Foreign Keys, Triggers, Indexes). Migrasi skema harus selalu terdokumentasi dan *backward-compatible*. |

---

## 4. Alur Autentikasi, Keamanan CSRF, & Hak Akses (RBAC)

```mermaid
sequenceDiagram
    autonumber
    actor Pengguna as Pengguna / Operator
    participant UI as AuthPanel / AppShell
    participant Client as api-client.ts
    participant API as /api/auth
    participant Guard as rate-limiter & csrf-guard
    participant Session as session.ts
    participant Repo as user-repository.ts
    participant DB as PostgreSQL (profiles)

    Pengguna->>UI: Masukkan Email & Kata Sandi
    UI->>Client: submitLogin(credentials)
    Client->>Guard: Lolos pemeriksaan Rate Limiter
    Guard->>API: POST /api/auth
    API->>Repo: getUserByEmail(email)
    Repo->>DB: SELECT * FROM profiles WHERE email = $1
    DB-->>Repo: Record Pengguna & Password Hash (bcrypt)
    Repo-->>API: Profil Terverifikasi
    API->>Session: Generate Encrypted JWT Session & Set HTTP-Only Cookie
    API->>API: Generate CSRF Double-Submit Token Cookie
    API-->>Client: Respon Sukses (200 OK) + Profil Pengguna
    Client-->>UI: Set Local State & Role Claims
    UI->>UI: role-utils.ts mengevaluasi hak akses & memfilter menu sidebar
```

---

## 5. Alur Siklus Hidup & Verifikasi Aset Kampus

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Operator Satker menginput data aset baru
    DRAFT --> MENUNGGU_VERIFIKASI: Operator mengajukan verifikasi ke pimpinan
    MENUNGGU_VERIFIKASI --> TERVERIFIKASI: Admin Aset / Rektorat menyetujui
    MENUNGGU_VERIFIKASI --> REVISI: Verifikator meminta perbaikan berkas/koordinat
    REVISI --> MENUNGGU_VERIFIKASI: Operator memperbaiki data aset
    
    TERVERIFIKASI --> PEMANFAATAN_AKTIF: Disewakan kepada pihak ketiga (PKS / PNBP)
    PEMANFAATAN_AKTIF --> TERVERIFIKASI: Masa kontrak sewa berakhir
    
    TERVERIFIKASI --> TIKET_PEMELIHARAAN: Dilaporkan kerusakan / aduan fisik
    TIKET_PEMELIHARAAN --> TERVERIFIKASI: Perbaikan selesai dan diverifikasi
    
    TERVERIFIKASI --> USUL_PENGHAPUSAN: Aset rusak berat / tidak ekonomis diajukan disposal
    USUL_PENGHAPUSAN --> DIHAPUS: Disetujui lelang/hibah/pemusnahan (KPKNL)
    DIHAPUS --> [*]: Soft-delete & arsip audit
```

---

## 6. Alur Tiket Masalah & Pelaporan Progres Multi-Tahap (*Issue Workflow*)

```mermaid
sequenceDiagram
    autonumber
    actor Pelapor as Operator / Staf Kampus
    participant UI as issue-manager.tsx
    participant API_Issue as /api/issues
    participant API_Prog as /api/issues/progress
    participant Cat as issue-category.ts
    participant Repo as issue-repository.ts
    participant DB as PostgreSQL
    participant Email as email-service.ts

    Pelapor->>UI: Input Laporan Kerusakan + Foto Bukti
    UI->>API_Issue: POST /api/issues (Data Aduan)
    API_Issue->>Cat: Tentukan Urgensi & SLA Penanganan
    API_Issue->>Repo: createIssue(data)
    Repo->>DB: INSERT INTO asset_issues
    DB-->>Repo: Tiket ID Terbuat
    API_Issue->>Email: Kirim Notifikasi ke Teknisi / Koordinator Sarpras
    API_Issue-->>UI: Tiket Berstatus "DILAPORKAN"
    
    Note over Pelapor, DB: Tahap Penanganan oleh Teknisi
    Pelapor->>UI: Tambah Catatan Progres & Bukti Pengerjaan
    UI->>API_Prog: POST /api/issues/progress
    API_Prog->>Repo: recordProgress(ticketId, stage, notes, photo)
    Repo->>DB: INSERT INTO issue_progress_history
    Repo->>DB: UPDATE asset_issues SET status = 'SEDANG_DITANGANI'
    DB-->>Repo: Update Sukses
    API_Prog-->>UI: Progres Tersimpan & Timeline Ter-update
```

---

## 7. Rekomendasi Pemeliharaan & Skalabilitas Lanjutan

1. **Partisi & Indeks Spasial PostGIS**:
   - Untuk mendukung visualisasi ratusan ribu aset kampus dan poligon batas lahan secara cepat di Leaflet, pastikan kolom geometri berindeks spasial `GIST` di PostgreSQL.
2. **Penguatan Multi-Tenant Data Isolation**:
   - Pertahankan penegakan klausul `WHERE satker_code = $1` di seluruh repositori data access (`asset-repository.ts`, `bmn-repository.ts`, `issue-repository.ts`) untuk memastikan isolasi data antar-kampus tetap terjaga secara ketat.
3. **Penyelarasan Kontrak Tipe Data**:
   - Karena `src/lib/types.ts` merupakan God Node dengan skor sentralitas tertinggi (0.98), lakukan pengecekan tipe otomatis (`npm run type-check` atau `npx tsc --noEmit`) pada setiap *commit* atau pipeline CI/CD.
4. **Optimasi Cache Referensi Statis**:
   - Manfaatkan `src/lib/server/cache.ts` untuk mem-cache data referensi yang jarang berubah (seperti daftar master Satker, fakultas, dan kategori BMN) guna menghemat roundtrip query ke basis data.

# BUKU PANDUAN PENGOPERASIAN SISTEM SMART-DIKTI
## (Sistem Management & Asset Real-Time Diktisaintek)
### Petunjuk Teknis & Standar Operasional Prosedur Pengelolaan Barang Milik Negara

---

**KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI REPUBLIK INDONESIA**  
**Sekretariat Jenderal — Biro Keuangan dan Barang Milik Negara**  
*Gedung D Kemendiktisaintek, Jalan Jenderal Sudirman, Senayan, Jakarta Pusat 10270*  
**Dokumen Teknis:** MAN-SMART-DIKTI-2026-V1.1 | **Edisi:** Pembaruan November 2026  

---

## LEMBAR PENGESAHAN DOKUMEN

| Parameter Dokumen | Uraian Keterangan Resmi |
|---|---|
| **Judul Dokumen** | Buku Panduan Pengoperasian Sistem SMART-DIKTI (User Guide & SOP) |
| **Nomor Registrasi** | SOP/BMN/SMART-DIKTI/2026/001 |
| **Versi Dokumen** | 1.1 (Pembaruan Fitur & Data November 2026) |
| **Tanggal Ditetapkan** | 28 November 2026 |
| **Klasifikasi Keamanan** | Terbatas (Dokumen Kedinasan Internal Lingkungan Kemendiktisaintek) |
| **Dasar Hukum Acuan** | 1. UU No. 1 Tahun 2004 tentang Perbendaharaan Negara.<br>2. PP No. 27 Tahun 2014 jo. PP No. 28 Tahun 2020 tentang Pengelolaan Barang Milik Negara/Daerah.<br>3. PMK No. 181/PMK.06/2016 tentang Penatausahaan Barang Milik Negara.<br>4. Peraturan Menteri terkait Struktur Organisasi dan Tata Kerja Kemendiktisaintek. |

Dokumen panduan operasional ini telah melalui proses telaah teknis, verifikasi arsitektur fungsional, dan uji coba pengoperasian bersama perwakilan pengelola BMN satuan kerja, serta disahkan sebagai pedoman resmi operasional sistem SMART-DIKTI di lingkungan Kementerian Pendidikan Tinggi, Sains, dan Teknologi.

| Disusun Oleh | Ditelaah Oleh | Disahkan Oleh |
|:---:|:---:|:---:|
| **Tim Konsultan Analis Sistem TI**<br>SMART-DIKTI Project 2026<br><br><br>*( Tim Pengembang TI )* | **Koordinator Pengelolaan BMN**<br>Biro Keuangan dan BMN<br><br><br>*( Pejabat Penelaah Teknis )* | **Kepala Biro Keuangan dan BMN**<br>Sekretariat Jenderal<br><br><br>*( Pembina Penatausahaan BMN )* |

---

## KATA PENGANTAR

Puji dan syukur senantiasa kita panjatkan ke hadirat Tuhan Yang Maha Esa atas tersusunnya **Buku Panduan Pengoperasian Sistem SMART-DIKTI (Sistem Management & Asset Real-Time Diktisaintek) Edisi Tahun 2026**.

Penatausahaan Barang Milik Negara (BMN) pada sektor pendidikan tinggi, sains, dan teknologi mengemban kompleksitas tinggi. Dengan sebaran 153 satuan kerja di seluruh wilayah Negara Kesatuan Republik Indonesia—yang terdiri atas 27 Perguruan Tinggi Negeri Badan Hukum (PTNBH), 24 Perguruan Tinggi Negeri Badan Layanan Umum (PTN BLU), 81 Perguruan Tinggi Negeri Satuan Kerja (PTN Satker/PNBP termasuk LLDIKTI), serta 21 Satuan Kerja Kantor Pusat—kebutuhan akan rekonsiliasi data yang presisi, kepastian status hukum warkah kepemilikan, dan kejelasan batas fisik bidang lahan menjadi prioritas mendesak.

SMART-DIKTI dirancang dan diimplementasikan sebagai platform geospasial dan pangkalan data tunggal kementerian (*single source of truth*). Melalui sistem ini, seluruh siklus inventarisasi 4 kategori aset fisik, delineasi batas bidang lahan berbasis poligon spasial GeoJSON, migrasi data massal lembar sebar, pengawalan Daftar Inventarisasi Masalah (DIM BMN) melalui 6 tahapan terstandar dan 15 jenis pengelolaan BMN, hingga pratinjau alur kerja sama aset PTNBH dapat dikelola secara transparan dan akuntabel.

Buku panduan ini disusun secara sistematis dan aplikatif oleh tim konsultan teknologi informasi bersama tim pembina BMN kementerian, dilengkapi panduan seluruh operasi *Create, Read, Update, Delete* (CRUD), gambar tangkapan layar antarmuka sistem nyata terbaru, standar penamaan berkas digital, kamus validasi galat, serta contoh format naskah dinas penunjukan operator. Semoga buku panduan ini menjadi pegangan kerja yang efektif demi terwujudnya tata kelola BMN yang tertib hukum, tertib fisik, dan tertib administrasi.

Jakarta, November 2026  
**Kepala Biro Keuangan dan Barang Milik Negara**  
Sekretariat Jenderal Kemendiktisaintek RI  

---

## DAFTAR ISI

- [LEMBAR PENGESAHAN DOKUMEN](#lembar-pengesahan-dokumen)
- [KATA PENGANTAR](#kata-pengantar)
- [DAFTAR TABEL](#daftar-tabel)
- [DAFTAR GAMBAR](#daftar-gambar)
- [BAB I: PENDAHULUAN & KETENTUAN SISTEM](#bab-i-pendahuluan--ketentuan-sistem)
  - [1.1 Latar Belakang & Kerangka Kebijakan Tata Kelola BMN](#11-latar-belakang--kerangka-kebijakan-tata-kelola-bmn)
  - [1.2 Tujuan, Sasaran, & Indikator Kinerja Sistem (KPI)](#12-tujuan-sasaran--indikator-kinerja-sistem-kpi)
  - [1.3 Arsitektur Pengguna & Matriks Hak Akses (RBAC)](#13-arsitektur-pengguna--matriks-hak-akses-rbac)
  - [1.4 Persyaratan Lingkungan Klien (System Requirements)](#14-persyaratan-lingkungan-klien-system-requirements)
  - [1.5 Struktur Antarmuka & Penanda Navigasi URL Hash](#15-struktur-antarmuka--penanda-navigasi-url-hash)
- [BAB II: PANDUAN PENGOPERASIAN OPERATOR SATUAN KERJA (KAMPUS)](#bab-ii-panduan-pengoperasian-operator-satuan-kerja-kampus)
  - [2.1 Alur Registrasi Akun Mandiri Operator Baru](#21-alur-registrasi-akun-mandiri-operator-baru)
  - [2.2 Prosedur Otentikasi Masuk (Login) & Pengenalan Dashboard Satker](#22-prosedur-otentikasi-masuk-login--pengenalan-dashboard-satker)
  - [2.3 Panduan Operasional CRUD 4 Kategori Aset Fisik](#23-panduan-operasional-crud-4-kategori-aset-fisik)
    - [2.3.1 Kategori Bangunan / Tanah](#231-kategori-bangunan--tanah)
    - [2.3.2 Kategori Alat Angkut Bermotor](#232-kategori-alat-angkut-bermotor)
    - [2.3.3 Kategori Mesin Khusus TIK](#233-kategori-mesin-khusus-tik)
    - [2.3.4 Kategori Mesin Peralatan Non-TIK](#234-kategori-mesin-peralatan-non-tik)
  - [2.4 Pengoperasian Geospasial GIS & Delineasi Batas Lahan](#24-pengoperasian-geospasial-gis--delineasi-batas-lahan)
  - [2.5 Pengunggahan Inventaris Massal via Spreadsheet Excel](#25-pengunggahan-inventaris-massal-via-spreadsheet-excel)
  - [2.6 Pengelolaan Kendala BMN & Pembaruan 6 Tahapan DIM BMN](#26-pengelolaan-kendala-bmn--pembaruan-6-tahapan-dim-bmn)
  - [2.7 Ekspor Rekapitulasi Laporan Satuan Kerja](#27-ekspor-rekapitulasi-laporan-satuan-kerja)
  - [2.8 Penggantian Kata Sandi Akun Mandiri](#28-penggantian-kata-sandi-akun-mandiri)
  - [2.9 Pratinjau Alur Usulan Kerja Sama Aset PTNBH (Sisi Kampus/PTNBH)](#29-pratinjau-alur-usulan-kerja-sama-aset-ptnbh-sisi-kampusptnbh)
- [BAB III: PANDUAN PENGOPERASIAN SUPERADMIN (PENGELOLA PUSAT)](#bab-iii-panduan-pengoperasian-superadmin-pengelola-pusat)
  - [3.1 Otentikasi & Tinjauan Dashboard Eksekutif Nasional](#31-otentikasi--tinjauan-dashboard-eksekutif-nasional)
  - [3.2 Pusat Penelaahan & Otorisasi Akun Operator Satker](#32-pusat-penelaahan--otorisasi-akun-operator-satker)
  - [3.3 Manajemen Pengguna & Tata Kelola Hak Akses](#33-manajemen-pengguna--tata-kelola-hak-akses)
  - [3.4 Pusat Verifikasi Data Usulan Aset Baru](#34-pusat-verifikasi-data-usulan-aset-baru)
  - [3.5 Pengendalian & Monitoring DIM BMN Tingkat Nasional](#35-pengendalian--monitoring-dim-bmn-tingkat-nasional)
  - [3.6 Analitik Portofolio Satuan Kerja & Rincian 15 Jenis Pengelolaan BMN](#36-analitik-portofolio-satuan-kerja--rincian-15-jenis-pengelolaan-bmn)
  - [3.7 Ekspor Laporan Konsolidasi BMN Skala Nasional](#37-ekspor-laporan-konsolidasi-bmn-skala-nasional)
  - [3.8 Pratinjau Verifikasi & Persetujuan Kerja Sama Aset PTNBH (Sisi Admin Kementerian)](#38-pratinjau-verifikasi--persetujuan-kerja-sama-aset-ptnbh-sisi-admin-kementerian)
- [BAB IV: FITUR BERSAMA & PANDUAN PENANGANAN GANGGUAN](#bab-iv-fitur-bersama--panduan-penanganan-gangguan)
  - [4.1 Peta Geospasial GIS Interaktif Layar Penuh](#41-peta-geospasial-gis-interaktif-layar-penuh)
  - [4.2 Notifikasi Terpadu & Panel Pengingat Tugas Aktif](#42-notifikasi-terpadu--panel-pengingat-tugas-aktif)
  - [4.3 Panduan Diagnosa & Solusi Gangguan Teknis (Troubleshooting)](#43-panduan-diagnosa--solusi-gangguan-teknis-troubleshooting)
  - [4.4 Saluran Layanan Bantuan & Dukungan Teknis](#44-saluran-layanan-bantuan--dukungan-teknis)
- [LAMPIRAN KHUSUS OPERASIONAL KEDINASAN](#lampiran-khusus-operasional-kedinasan)
  - [Lampiran 1: Lembar Cepat SOP Operator Kampus (Quick Start Cheatsheet)](#lampiran-1-lembar-cepat-sop-operator-kampus-quick-start-cheatsheet)
  - [Lampiran 2: Standar Baku Tata Penamaan Berkas Digital](#lampiran-2-standar-baku-tata-penamaan-berkas-digital)
  - [Lampiran 3: Kamus Pesan Validasi & Notifikasi Sistem](#lampiran-3-kamus-pesan-validasi--notifikasi-sistem)
  - [Lampiran 4: Format Naskah Dinas SK Rektor Penunjukan Operator](#lampiran-4-format-naskah-dinas-sk-rektor-penunjukan-operator)
  - [Lampiran 5: Glosarium Istilah & Singkatan Resmi Pengelolaan BMN](#lampiran-5-glosarium-istilah--singkatan-resmi-pengelolaan-bmn)

---

## DAFTAR TABEL

- **Tabel 1.1:** Matriks Hak Akses Pengguna Sistem SMART-DIKTI Berdasarkan Peran Kedinasan
- **Tabel 1.2:** Struktur Menu Navigasi Bilah Sisi dan Penanda URL Hash Reaktif
- **Tabel 2.1:** Matriks Komparasi Antarmuka Superadmin Pusat vs Operator Satuan Kerja
- **Tabel 2.2:** Karakteristik dan Parameter Kunci Inventarisasi 4 Kategori Aset Fisik
- **Tabel 2.3:** Spesifikasi Format Kolom Template Spreadsheet Excel Pengunggahan Massal
- **Tabel 2.4:** Pembobotan Terstandar dan Tahapan Penyelesaian Kendala DIM BMN
- **Tabel 3.1:** Matriks Evaluasi Penelaahan Kelayakan Berkas Registrasi Operator Baru
- **Tabel 3.2:** Matriks Kriteria Pengujian Yuridis dan Spasial Usulan Aset Baru
- **Tabel 4.1:** Matriks Diagnosa Gangguan Teknis dan Tindakan Solusi Mandiri
- **Tabel L2.1:** Standar Tata Penamaan Berkas Digital Penatausahaan BMN
- **Tabel L3.1:** Katalog Pesan Validasi Sistem dan Penanganan Galat Formulir

---

## DAFTAR GAMBAR

- **Gambar 1.1:** Diagram Alur Sirkulasi Data & Ekosistem Pengguna Sistem SMART-DIKTI
- **Gambar 2.1:** Antarmuka Formulir Pendaftaran Mandiri Akun Operator & Area Unggah Surat Tugas
- **Gambar 2.2:** Antarmuka Halaman Masuk (*Login*) Portal Resmi SMART-DIKTI
- **Gambar 2.3:** Antarmuka Dashboard Satuan Kerja & Panel Indikator Penguncian Wilayah Kampus (Universitas Siliwangi)
- **Gambar 2.4:** Antarmuka Pengelolaan Inventaris Bangunan dan Tanah Terfilter Khusus Satuan Kerja
- **Gambar 2.4B:** Antarmuka Laci Formulir (*Drawer*) Entri & Pembaruan Data Aset Fisik Satuan Kerja
- **Gambar 2.5:** Antarmuka Pengelolaan Aset Khusus (Alat Angkut Bermotor & Mesin Peralatan)
- **Gambar 2.6:** Antarmuka Pengunggahan Inventaris Massal via Spreadsheet Excel (*Bulk Uploader*)
- **Gambar 2.7:** Diagram Standar Pembobotan Persentase Kumulatif 6 Tahapan DIM BMN
- **Gambar 2.8:** Antarmuka Pengelolaan Permasalahan BMN & Pembaruan Progres Tahapan Warkah (878 Kasus / 147 Satker)
- **Gambar 2.9:** Antarmuka Rekapitulasi Laporan, Kolom Skala Prioritas, & Ekspor Lembar Sebar Format Excel
- **Gambar 2.10:** Pratinjau Antarmuka Usulan Kerja Sama Aset PTNBH — Mode Tampilan PTNBH (`#ptnbh-kerjasama`)
- **Gambar 3.1:** Antarmuka Dashboard Eksekutif Nasional Superadmin (3 Kartu Ringkasan Data SIMAN & Peta Lebar Penuh)
- **Gambar 3.2:** Antarmuka Pusat Otorisasi Akun Pengguna & Manajemen Peran Kedinasan
- **Gambar 3.3:** Antarmuka Pusat Verifikasi Usulan Data Aset Baru Tingkat Nasional
- **Gambar 3.4:** Antarmuka Dashboard Analitik Eksekutif Data SIMAN, Kondisi/Kategori BMN, & Sebaran Kasus
- **Gambar 3.5:** Antarmuka Modal Pop-up Grafik Batang 15 Jenis Pengelolaan BMN
- **Gambar 3.6:** Pratinjau Antarmuka Verifikasi & Persetujuan Kerja Sama Aset PTNBH — Mode Tampilan Admin Kementerian
- **Gambar 4.1:** Antarmuka Modul Peta Geospasial GIS Interaktif Layar Penuh

---

# BAB I: PENDAHULUAN & KETENTUAN SISTEM

### 1.1 Latar Belakang & Kerangka Kebijakan Tata Kelola BMN

Sesuai amanat Undang-Undang Nomor 1 Tahun 2004 tentang Perbendaharaan Negara serta Peraturan Pemerintah Nomor 27 Tahun 2014 jo. Peraturan Pemerintah Nomor 28 Tahun 2020 tentang Pengelolaan Barang Milik Negara/Daerah, setiap kementerian/lembaga selaku Pengguna Barang (PB) berkewajiban menyelenggarakan penatausahaan BMN secara tertib, berkala, dan mutakhir.

Kementerian Pendidikan Tinggi, Sains, dan Teknologi mengampu amanah pengelolaan aset negara bernilai puluhan triliun rupiah yang tersebar pada 153 satuan kerja. Dinamika kelembagaan—termasuk pemekaran kementerian dan transisi status tata kelola perguruan tinggi menjadi Badan Layanan Umum (BLU) dan Badan Hukum (PTNBH)—menimbulkan tantangan signifikan berupa potensi selisih pencatatan antara Sistem Informasi Manajemen Aset Negara (SIMAN) Kementerian Keuangan dengan kondisi fisik aktual di lapangan, sengketa batas lahan kampus dengan masyarakat, serta keberadaan aset hibah masa lalu yang belum bersertifikat atas nama Pemerintah Republik Indonesia.

SMART-DIKTI (*Sistem Management & Asset Real-Time Diktisaintek*) dibangun sebagai respon teknologi informasi strategis untuk menjembatani kesenjangan tersebut. Sistem ini mengintegrasikan fungsi pangkalan data atribut BMN dengan pemetaan geospasial presisi tinggi guna memastikan seluruh siklus penatausahaan terdokumentasi dalam jejak audit digital (*digital audit trail*) yang sah.

![Gambar 1.1: Diagram Alur Sirkulasi Data & Ekosistem Pengguna Sistem SMART-DIKTI](images/gambar_1_1_alur_sistem.png)  
*Gambar 1.1: Diagram Alur Sirkulasi Data & Ekosistem Pengguna Sistem SMART-DIKTI*

### 1.2 Tujuan, Sasaran, & Indikator Kinerja Sistem (KPI)

Implementasi sistem SMART-DIKTI mengacu pada sasaran kinerja terukur:
1. **Ketertelusuran Spasial 100%:** Memetakan seluruh koordinat lahan dan bangunan milik 153 satuan kerja secara visual pada peta geospasial nasional.
2. **Percepatan Validasi Data:** Memangkas durasi verifikasi usulan aset dari satuan kerja ke kantor pusat dari semula hitungan minggu menjadi maksimal 2 hari kerja.
3. **Pengawalan Akuntabel DIM BMN:** Menyediakan instrumen pemantauan terhadap seluruh kendala hukum, sertifikasi, dan batas lahan melalui 6 tahapan terstandar berbobot persentase kumulatif pasti.
4. **Kesiapan Audit Eksternal:** Menyajikan laporan konsolidasi aset yang siap diuji kapan pun oleh Badan Pemeriksa Keuangan (BPK) maupun Inspektorat Jenderal.

### 1.3 Arsitektur Pengguna & Matriks Hak Akses (RBAC)

Sistem menerapkan pengamanan berbasis peran (*Role-Based Access Control*) yang memisahkan hak akses dan ruang lingkup data pengguna secara tegas:

**Tabel 1.1: Matriks Hak Akses Pengguna Sistem SMART-DIKTI Berdasarkan Peran Kedinasan**

| Fitur / Modul Operasional | Superadmin (Pengelola Pusat) | Operator Kampus (Satuan Kerja) | Pimpinan Dashboard (Eksekutif) |
|---|:---:|:---:|:---:|
| **Dashboard Nasional (Semua Satker)** | Penuh (Global) | Terkunci (Hanya Satkernya) | Penuh (Read-Only) |
| **Pencatatan Aset Tunggal (Create/Edit)** | Ya (Semua Satker) | Ya (Hanya Satkernya) | Tidak |
| **Pembatalan Usulan Aset (Delete)** | Ya (Otoritas Penuh) | Ya (Khusus Status Menunggu) | Tidak |
| **Impor Massal Spreadsheet Excel** | Ya (Global) | Ya (Khusus Satkernya) | Tidak |
| **Verifikasi Aset Baru (Approve/Revisi)** | Ya (Otoritas Penuh) | Tidak (Hanya Pengusul) | Tidak |
| **Pencatatan Masalah BMN (DIM BMN)** | Ya (Monitoring Nasional) | Ya (Input & Update Warkah) | Read-Only |
| **Menu Baru PTNBH (Pratinjau Alur 5 Tahap)** | Ya (Verifikasi, Persetujuan Kemenkeu, & Konfirmasi Akhir) | Ya (Pengajuan Usulan, Revisi, & Unggah BAST/Foto) | Read-Only |
| **Persetujuan Registrasi Akun Operator** | Ya (Otoritas Penuh) | Tidak | Tidak |
| **Manajemen Peran & Reset Sandi** | Ya (Otoritas Penuh) | Tidak | Tidak |
| **Ekspor Laporan Format Excel** | Ya (Konsolidasi Nasional) | Ya (Lingkup Kampus Sendiri) | Ya (Laporan Eksekutif) |

### 1.4 Persyaratan Lingkungan Klien (System Requirements)

Pengguna disyaratkan mengoperasikan perangkat kerja dengan konfigurasi standar berikut:
* **Perangkat Keras:** Komputer PC atau Laptop dengan prosesor minimal Intel Core i3 / AMD Ryzen 3 (2.0 GHz), RAM minimal 4 GB (disarankan 8 GB), dan resolusi layar monitor minimal 1366 x 768 piksel.
* **Perangkat Lunak Peramban:** Google Chrome versi 110+, Mozilla Firefox versi 110+, atau Microsoft Edge versi 110+ dengan akselerasi perangkat keras WebGL aktif untuk pemuatan ubin peta GIS.
* **Jaringan Komunikasi:** Akses internet stabil dengan kecepatan transfer minimal 5 Mbps.
* **Aplikasi Pendukung:** Penampil berkas PDF (Adobe Acrobat Reader atau bawaan peramban) dan pengolah lembar sebar (Microsoft Excel 2016 ke atas) berkemampuan membaca format `.xlsx`.

### 1.5 Struktur Antarmuka & Penanda Navigasi URL Hash

SMART-DIKTI menggunakan navigasi berkecepatan tinggi berbasis *URL hash routing* yang memungkinkan perpindahan modul kerja tanpa perlu memuat ulang seluruh halaman peramban:

**Tabel 1.2: Struktur Menu Navigasi Bilah Sisi dan Penanda URL Hash Reaktif**

| Nomor | Label Antarmuka | Penanda Hash URL | Kelompok Modul | Keterangan Hak Akses |
|:---:|---|---|---|---|
| 1 | Dashboard | `#dashboard` | Main Menu | Tampil untuk seluruh peran pengguna. |
| 2 | Bangunan / Tanah | `#asset-list` | Data Aset (Sub-Menu) | Pengelolaan inventaris gedung dan bidang lahan. |
| 3 | Alat Angkut Bermotor | `#asset-alat-angkutan` | Data Aset (Sub-Menu) | Pengelolaan kendaraan bermotor roda 4 dan roda 2. |
| 4 | Mesin Khusus TIK | `#asset-khusus-tik` | Data Aset (Sub-Menu) | Pengelolaan server, jaringan, dan perangkat komputasi. |
| 5 | Mesin Peralatan Non TIK | `#asset-non-tik` | Data Aset (Sub-Menu) | Pengelolaan generator, trafo, dan instrumen laboratorium. |
| 6 | Verifikasi | `#verification` | Main Menu | Khusus Superadmin (Verifikasi usulan aset baru). |
| 7 | Unggah Data | `#upload` | Main Menu | Fasilitas impor lembar sebar inventaris massal. |
| 8 | Analitik | `#analytics` | Main Menu | Grafik portofolio eksekutif 5 kelompok satker. |
| 9 | Permasalahan | `#issues` | Management | Pengawalan 6 tahapan penyelesaian kendala DIM BMN & 15 Jenis Pengelolaan BMN. |
| 10 | Menu Baru PTNBH | `#ptnbh-kerjasama` | Management | Pratinjau UI alur 5 tahap usulan kerja sama aset PTNBH (Proposal hingga BAST & Foto). |
| 11 | Laporan | `#reports` | Management | Penyaringan, kolom `Skala Prioritas` & `Jenis Permasalahan`, serta ekspor Excel. |
| 12 | User & Role | `#users` | Management | Khusus Superadmin (Otorisasi dan tata kelola akun). |
| 13 | Ubah Password | `#change-password` | Management | Penggantian kata sandi mandiri pengguna aktif. |

---

# BAB II: PANDUAN PENGOPERASIAN OPERATOR SATUAN KERJA (KAMPUS)

### 2.1 Alur Registrasi Akun Mandiri Operator Baru

Aparatur Sipil Negara (ASN) atau staf pengelola penatausahaan BMN pada perguruan tinggi yang baru ditugaskan wajib melakukan registrasi akun secara mandiri melalui alur operasional resmi:

1. Buka peramban web dan akses alamat portal resmi SMART-DIKTI.
2. Pada panel login sebelah kanan, klik tombol **"Daftar Akun Operator Baru"**. Jendela dialog formulir pendaftaran akan muncul di layar.

![Gambar 2.1: Antarmuka Formulir Pendaftaran Mandiri Akun Operator & Area Unggah Surat Tugas](images/gambar_2_1_registrasi.png)  
*Gambar 2.1: Antarmuka Formulir Pendaftaran Mandiri Akun Operator & Area Unggah Surat Tugas*

3. Lengkapi seluruh kolom isian identitas kedinasan:
   * **NIP (Nomor Induk Pegawai):** Ketikkan 9 hingga 18 digit angka NIP resmi tanpa spasi atau tanda hubung.
   * **Nama Lengkap:** Ketikkan nama pejabat/staf operator lengkap dengan gelar kedinasan sah.
   * **Satuan Kerja:** Ketikkan nama universitas, institut, politeknik, atau LLDIKTI penugasan Anda. Sistem menyajikan daftar saran pencarian otomatis (*autocomplete*) lengkap dengan 6 digit kode satker (contoh: `690558 - Universitas Brawijaya`). Pilih entitas satker yang tepat.
   * **Email Kedinasan:** Gunakan alamat surel resmi berakhiran domain institusi (contoh: `@ub.ac.id` atau `@kemdikbud.go.id`).
   * **Nomor Kontak WhatsApp:** Masukkan nomor aktif berawalan `08` atau `+62` guna keperluan koordinasi verifikasi cepat.
   * **Kata Sandi Akun:** Buat kata sandi akun dengan panjang minimal 6 karakter alfanumerik.
4. **Pengunggahan Surat Tugas Kedinasan:**
   * Klik kotak area penyeretan berkas bertanda panah awan.
   * Pilih berkas digital Surat Perintah Tugas / Surat Keputusan (SK) Rektor tentang Penunjukan Pengelola BMN.
   * **Ketentuan Validasi Berkas:** Format berkas wajib berakhiran `.pdf` (Portable Document Format) dengan ukuran berkas maksimal 5 Megabytes (5 MB). Sistem secara otomatis menolak berkas gambar JPG/PNG atau berkas berukuran melampaui 5 MB.
5. Klik tombol **"Kirim Pendaftaran"**.
6. Sistem memproses data dan memunculkan notifikasi berwarna hijau: *"Pendaftaran berhasil! Akun Anda sedang menunggu persetujuan Administrator Pusat."* Akun tercatat dengan status awal `menunggu_persetujuan`.

---

### 2.2 Prosedur Otentikasi Masuk (Login) & Pengenalan Dashboard Satker

Setelah akun disetujui dan diaktifkan oleh Superadmin Pusat, operator dapat masuk ke lingkungan kerja sistem:

![Gambar 2.2: Antarmuka Halaman Masuk (Login) Portal Resmi SMART-DIKTI](images/gambar_2_2_login.png)  
*Gambar 2.2: Antarmuka Halaman Masuk (Login) Portal Resmi SMART-DIKTI*

1. Masukkan alamat surel terdaftar pada kotak isian **Email Address**.
2. Masukkan kata sandi pada kotak isian **Password**. Gunakan tombol ikon mata untuk memeriksa kebenaran karakter sandi.
3. Klik tombol **"Sign In"**.
4. Sistem memverifikasi kredensial dan membuka antarmuka **Dashboard Satuan Kerja**.

![Gambar 2.3: Antarmuka Dashboard Satuan Kerja & Panel Indikator Penguncian Wilayah Kampus](images/gambar_2_3_dashboard.png)  
*Gambar 2.3: Antarmuka Dashboard Satuan Kerja & Panel Indikator Penguncian Wilayah Kampus (Contoh: Universitas Siliwangi)*

5. **Indikator Penguncian Wilayah Kampus (*Campus Scope Lock*):**  
   Perhatikan panel informasi wilayah pada bagian atas dashboard. Bagi peran Operator Kampus, kotak pemilihan kampus digantikan dengan lencana permanen bertanda gembok:  
   `🔒 Khusus Kampus Anda: [Nama Satuan Kerja Anda]` (seperti terlihat pada contoh nyata: `693374 - UNIVERSITAS SILIWANGI`).  
   Fitur ini mengamankan integritas pangkalan data, memastikan bahwa seluruh tabel inventaris, koordinat GIS, kasus permasalahan, dan rekapitulasi laporan yang tampil hanya mencakup data milik kampus Anda sendiri (terinventarisasi 83 unit bangunan terverifikasi).

**Tabel 2.1: Matriks Komparasi Antarmuka Superadmin Pusat vs Operator Satuan Kerja**

| Parameter Antarmuka | Versi Superadmin (Pengelola Pusat) | Versi Operator Satker (Kampus) |
|---|---|---|
| **Cakupan Wilayah Data** | Seluruh Perguruan Tinggi Nasional (153 Satker) | Khusus 1 Satker Terdaftar (`Campus Scope Lock`) |
| **Pemilih Kampus (*Filter*)** | Bebas beralih antar-satker secara global | Terkunci permanen bertanda gembok (`🔒`) |
| **Bilah Menu (*Sidebar*)** | Lengkap (termasuk Otorisasi Akun & Kelola Pengguna) | Disederhanakan (hanya menu operasional satker) |
| **Verifikasi Usulan Aset** | Menyetujui / Menolak usulan dari seluruh satker | Hanya melihat status verifikasi usulan kampus |
| **Pusat Masalah & Warkah** | Pengendalian DIM BMN konsolidasi nasional | Pengajuan & pembaruan tahapan warkah internal kampus |
| **Ekspor Laporan** | Laporan konsolidasi BMN skala kementerian | Rekapitulasi inventaris internal satuan kerja |

---

### 2.3 Panduan Operasional CRUD 4 Kategori Aset Fisik

Sistem memfasilitasi penatausahaan 4 kategori aset fisik BMN sesuai kekhususan parameter teknisnya:

**Tabel 2.2: Karakteristik dan Parameter Kunci Inventarisasi 4 Kategori Aset Fisik**

| Kategori Aset Fisik | Sub-Menu & URL Hash | Objek Aset yang Dicakup | Parameter Legalitas & Teknis Utama |
|---|---|---|---|
| **Bangunan / Tanah** | `#asset-list` | Bidang lahan kampus, gedung rektorat, fakultas, laboratorium, asrama, sarana olahraga. | Luas tanah/bangunan ($m^2$), nilai perolehan buku, nomor sertifikat Hak Pakai/Hak Milik, titik koordinat GIS, poligon GeoJSON, foto fisik bangunan. |
| **Alat Angkut Bermotor** | `#asset-alat-angkutan` | Mobil dinas pimpinan, bus operasional kampus, ambulans rumah sakit pendidikan, sepeda motor dinas. | Nomor polisi (plat dinas/hitam), nomor rangka (VIN), nomor mesin, nomor BPKB, masa berlaku STNK, kondisi fisik (Baik/Rusak). |
| **Mesin Khusus TIK** | `#asset-khusus-tik` | Server pangkalan data, core switch, storage array, router tulang punggung, workstation laboratorium komputer. | Nomor seri pabrikan (*serial number*), spesifikasi prosesor/RAM/penyimpanan, lisensi sistem, ruang penempatan server, kondisi operasional. |
| **Mesin Peralatan Non-TIK** | `#asset-non-tik` | Generator set (genset), transformator listrik, AC sentral chiller, spektrofotometer, instrumen riset lab sains. | Kapasitas/daya kerja (kVA/Watt), merek pabrikan, tahun perolehan, kelaikan operasi mesin, unit penanggung jawab lab. |

#### 2.3.1 Kategori Bangunan / Tanah
Modul ini digunakan untuk menatausahakan bidang tanah dan gedung bangunan satuan kerja:

![Gambar 2.4: Antarmuka Pengelolaan Inventaris Bangunan dan Tanah Terfilter Khusus Satuan Kerja](images/gambar_2_4_aset_tanah_bangunan.png)  
*Gambar 2.4: Antarmuka Pengelolaan Inventaris Bangunan dan Tanah Terfilter Khusus Satuan Kerja (Universitas Siliwangi)*

* **CREATE (Pencatatan Aset Baru):**
  1. Klik menu **"Data Aset"** $\rightarrow$ **"Bangunan / Tanah"** (`#asset-list`).
  2. Klik tombol biru **"+ Tambah Aset"** di sudut kanan atas tabel. Laci formulir entri usulan aset akan muncul di sisi kanan layar:

![Gambar 2.4B: Antarmuka Laci Formulir (Drawer) Entri & Pembaruan Data Aset Fisik Satuan Kerja](images/gambar_2_4b_drawer_satker.png)  
*Gambar 2.4B: Antarmuka Laci Formulir (Drawer) Entri & Pembaruan Data Aset Fisik Satuan Kerja*

  3. Lengkapi parameter formulir wajib:
     * *Nama / Merk Barang:* Nama gedung/bidang tanah (contoh: *Gedung Kuliah Bersama Smart Class*).
     * *Jenis Aset:* Pilih `Tanah` atau `Bangunan`.
     * *Kode Barang SIMAN:* 10 digit kode sub-sub kelompok barang resmi (contoh: `4010101001`).
     * *NUP:* Nomor Urut Pendaftaran 6 digit (contoh: `000001`).
     * *Luas ($m^2$):* Luas bidang tanah atau luas lantai gedung dalam satuan meter persegi.
     * *Nilai Perolehan (Rp):* Nilai buku rupiah murni tanpa titik atau tanda koma (contoh: `12500000000`).
     * *Tahun Perolehan:* 4 digit tahun pengadaan (contoh: `2023`).
     * *Status Dokumen Yuridis:* Pilih status hak kepemilikan yang sah (*Sertifikat Hak Pakai*, *Sertifikat Hak Milik*, atau *Belum Bersertifikat*).
     * *Nomor Sertifikat:* Nomor register warkah pertanahan resmi dari BPN.
  4. Lakukan penentuan titik koordinat GIS dan poligon batas bidang lahan pada peta interaktif (prosedur rinci diuraikan pada Subbab 2.4).
  5. Unggah berkas foto tampak fisik bangunan/lahan format JPG/PNG (maks. 5MB).
  6. Klik tombol **"Simpan Data Aset"**. Usulan aset tercatat dengan status awal `menunggu_verifikasi`.

* **READ (Penelusuran & Tinjauan Data):**
  1. Masukkan kata kunci nama aset, kode barang, atau NUP pada kotak pencarian (*Search*).
  2. Gunakan filter status verifikasi (*Semua Status*, *Menunggu Verifikasi*, *Terverifikasi*, *Perlu Revisi*) untuk menyaring baris data.
  3. Klik ikon mata (*Detail*) pada baris aset untuk membuka laci informasi rincian aset (*Detail Drawer*) yang menampilkan riwayat lengkap, foto fisik, dan peta lokasi.

* **UPDATE (Penyuntingan & Koreksi Data):**
  1. Pada baris aset yang hendak diperbarui, klik tombol ikon pensil (**"Edit"**).
  2. Formulir penyuntingan akan terbuka menampilkan seluruh data sebelumnya.
  3. Lakukan koreksi terhadap atribut yang keliru (misal: mengoreksi salah ketik nomor sertifikat, memperbarui nilai perolehan hasil audit, atau mengunggah foto fisik terbaru).
  4. Bila terdapat pemecahan bidang lahan, sesuaikan kembali posisi penanda pin GIS atau gambar ulang poligon bidang batas lahan.
  5. Klik tombol **"Simpan Perubahan"**. Sistem mencatat pembaruan dan memperbarui riwayat tanggal ubah pada log sistem.

* **DELETE (Pembatalan Rekaman Data Salah Input):**
  1. Pada baris aset yang hendak dibatalkan, klik tombol ikon tempat sampah (**"Hapus"**).
  2. Jendela dialog peringatan konfirmasi (*Confirmation Modal Alert*) akan muncul:  
     *"Apakah Anda yakin ingin menghapus data aset ini? Tindakan ini tidak dapat dibatalkan."*
  3. **Aturan Pembatasan Wewenang Hapus:**
     * Operator Kampus hanya diizinkan menghapus data aset yang berstatus `menunggu_verifikasi` atau `perlu_revisi` (data yang belum disahkan oleh pusat).
     * Data aset yang telah berstatus `terverifikasi` sah akan dikunci tombol hapusnya guna menjaga kepatuhan hukum penatausahaan BMN. Pelepasan aset terverifikasi wajib melalui prosedur disposisi resmi kementerian yang disetujui Superadmin.
  4. Klik tombol merah **"Konfirmasi Hapus"** untuk menuntaskan pembersihan data salah input dari basis data.

---

#### 2.3.2 Kategori Alat Angkut Bermotor, Mesin Khusus TIK, & Mesin Non-TIK
Tata kelola inventaris alat angkutan dan peralatan mesin dilakukan melalui sub-menu masing-masing:

![Gambar 2.5: Antarmuka Pengelolaan Aset Khusus (Alat Angkut Bermotor & Mesin Peralatan)](images/gambar_2_5_aset_bmn_kategori.png)  
*Gambar 2.5: Antarmuka Pengelolaan Aset Khusus (Alat Angkut Bermotor & Mesin Peralatan)*

* **Alat Angkut Bermotor (`#asset-alat-angkutan`):**
  * Klik **"+ Tambah Alat Angkutan"**.
  * Masukkan nomor polisi, nomor rangka (VIN), nomor mesin, nomor BPKB, tanggal kedaluwarsa STNK, tahun perolehan, serta pilih kondisi fisik (*Baik*, *Rusak Ringan*, *Rusak Berat*).
  * Simpan data kendaraan dinas. Prosedur Edit dan Hapus beroperasi serupa dengan mekanisme pada sub-menu Bangunan/Tanah.
* **Mesin Khusus TIK (`#asset-khusus-tik`):**
  * Klik **"+ Tambah Mesin TIK"**.
  * Input nama server/komputer, nomor seri pabrikan (*serial number*), spesifikasi prosesor/RAM/kapasitas penyimpanan, serta unit ruang penempatan laboratorium.
* **Mesin Peralatan Non-TIK (`#asset-non-tik`):**
  * Klik **"+ Tambah Peralatan"**.
  * Input nama instrumen genset/alat lab sains, kapasitas daya operasional, nomor dokumen pabrikan, dan kelaikan fungsi mesin.

---

### 2.4 Pengoperasian Geospasial GIS & Delineasi Batas Lahan

Pada formulir penambahan dan penyuntingan Bangunan / Tanah, modul peta geospasial Leaflet terintegrasi menyediakan dua moda input spasial:

```
+-------------------------------------------------------------------------+
| [ Mode Pin Marker ]    [ Mode Gambar Poligon ]    [ Hapus Gambar ]     |
| +---------------------------------------------------------------------+ |
| |                                   /\                                | |
| |       (x) Titik Tengah Pin       /  \    (Delineasi Batas Poligon)  | |
| |       Lat: -7.2823              /    \                              | |
| |       Lng: 112.7945            /______\                             | |
| +---------------------------------------------------------------------+ |
| Koordinat Terpilih: -7.282354, 112.794512                               |
| Estimasi Luas Bidang: 24.850 m² | Jumlah Sudut Poligon: 6 Titik Sudut   |
+-------------------------------------------------------------------------+
```

1. **Penetapan Koordinat Titik Tengah (*Pinpoint Marker*):**
   * Klik tombol **"Pin Marker"**.
   * Arahkan kursor dan klik tepat pada titik tengah tapak gedung atau gerbang utama lahan kampus.
   * Nilai derajat desimal pada kotak isian *Latitude* dan *Longitude* terisi otomatis dengan presisi 6 angka di belakang koma.
2. **Penggambaran Batas Bidang Lahan (*Delineasi Poligon GeoJSON*):**
   * Klik tombol **"Mode Gambar Poligon"**.
   * Klik pada setiap patok batas batas tanah secara berurutan mengelilingi perimeter bidang lahan.
   * Klik dua kali (*double click*) pada titik sudut terakhir untuk menutup bidang.
   * Sistem secara otomatis menghitung estimasi luas area permukaan ($m^2$) dan menyimpan geometri bidang ke dalam atribut `geometry_geojson`.
3. **Pembersihan Poligon Keliru:**  
   Bila terjadi kesalahan penarikan garis sudut patok batas, klik tombol **"Hapus Poligon"** untuk mengosongkan gambar bidang spasial dan mengulangi delineasi dari awal tanpa menghapus isian data teks pada formulir.

---

### 2.5 Pengunggahan Inventaris Massal via Spreadsheet Excel

Bagi satuan kerja yang memiliki data inventaris dalam jumlah puluhan hingga ribuan baris, modul **"Unggah Data"** (`#upload`) menyediakan sarana migrasi data secara kolektif:

![Gambar 2.6: Antarmuka Pengunggahan Inventaris Massal via Spreadsheet Excel (Bulk Uploader)](images/gambar_2_6_unggah_massal.png)  
*Gambar 2.6: Antarmuka Pengunggahan Inventaris Massal via Spreadsheet Excel (Bulk Uploader)*

1. Klik menu **"Unggah Data"** (`#upload`) pada bilah navigasi kiri.
2. Klik tombol **"Unduh Format Template Excel"**. Simpan berkas template resmi berformat `.xlsx` ke komputer Anda.
3. Buka berkas dengan aplikasi pengolah lembar sebar. Lengkapi baris data inventaris mengikuti spesifikasi format baku:

**Tabel 2.3: Spesifikasi Format Kolom Template Spreadsheet Excel Pengunggahan Massal**

| Kolom Header Template | Tipe Data | Status | Ketentuan Baku Format Isian |
|---|---|:---:|---|
| `Nama / Merk Barang` | Teks | Wajib | Nama jelas objek fisik (contoh: *Gedung Laboratorium Terpadu*). |
| `Jenis / Kategori Barang` | Teks | Wajib | Kategori: `Bangunan`, `Tanah`, `Alat Angkutan`, `Mesin TIK`, `Mesin Non TIK`. |
| `Kode Barang` | Angka 10 digit | Wajib | Kode akun barang SIMAN resmi (contoh: `4010101001`). |
| `NUP` | Angka 6 digit | Wajib | Nomor urut pendaftaran (contoh: `000001`). |
| `Kode Satker` | Angka 6 digit | Wajib | Wajib 6 digit kode satker kampus Anda (contoh: `690558`). |
| `Nama Satker` | Teks | Wajib | Nama resmi satuan kerja (contoh: *Universitas Brawijaya*). |
| `Luas / Ukuran` | Angka desimal | Opsional | Luas $m^2$ untuk tanah/gedung (hanya angka tanpa simbol satuan). |
| `Nilai Perolehan` | Angka bulat | Wajib | Nilai rupiah buku murni tanpa pemisah ribuan, tanda titik, atau Rp. |
| `Tahun Perolehan` | Angka 4 digit | Wajib | Format tahun perolehan aset (contoh: `2022`). |
| `Status Legalitas` | Teks | Opsional | Status hukum dokumen (contoh: *Sertifikat Hak Pakai*, *BPKB*). |
| `Latitude` & `Longitude` | Desimal | Opsional | Derajat desimal lokasi (contoh: `-7.2823` dan `112.7945`). |

4. Simpan berkas Excel yang telah dilengkapi data.
5. Seret berkas spreadsheet Anda ke kotak dropzone pada halaman `#upload` atau klik **"Pilih Berkas Excel (.xlsx)"**.
6. **Pemeriksaan & Validasi Staging Area:**
   * Sistem menganalisis seluruh baris berkas secara otomatis.
   * Sistem mengarahkan target baris data secara cerdas ke sub-menu yang relevan (*Bangunan/Tanah*, *Kendaraan*, *Mesin TIK*, atau *Mesin Non-TIK*).
   * Baris yang memenuhi syarat ditandai dengan ikon centang hijau (*Valid*).
   * Baris yang memiliki anomali (kolom wajib kosong, kode satker tidak cocok, atau karakter non-angka pada nilai perolehan) ditandai dengan ikon silang merah (*Galat*) beserta keterangan kekurangannya.
7. **Pembersihan Baris Anomali:** Klik tombol tempat sampah pada baris galat untuk mengeliminasinya dari antrean staging.
8. Klik tombol hijau **"Simpan Semua Baris Valid ke Basis Data"**. Sistem mengeksekusi migrasi batch dan mencatat seluruh data valid ke pangkalan data inventaris kampus Anda.

---

### 2.6 Pengelolaan Kendala BMN & Pembaruan 6 Tahapan DIM BMN

Daftar Inventarisasi Masalah BMN (DIM BMN) merupakan instrumen kendali resmi kementerian untuk mengawal penuntasan aset tanah, gedung, atau sarana yang menghadapi kendala sengketa hukum, klaim pihak ketiga, batas lahan belum jelas, sertifikat ganda, atau anomali yuridis lainnya.

Setiap kasus dikawal melalui alur kerja terstruktur **6 Tahapan Terstandar dengan Pembobotan Persentase Kumulatif**:

![Gambar 2.7: Diagram Standar Pembobotan Persentase Kumulatif 6 Tahapan DIM BMN](images/gambar_2_7_tahapan_bmn.png)  
*Gambar 2.7: Diagram Standar Pembobotan Persentase Kumulatif 6 Tahapan DIM BMN*

**Tabel 2.4: Pembobotan Terstandar dan Tahapan Penyelesaian Kendala DIM BMN**

| Tingkat Tahap | Kode Sistem (*Key*) | Uraian Resmi Tahapan Penyelesaian Kendala BMN | Bobot | Persentase Kumulatif |
|:---:|---|---|:---:|:---:|
| **Tahap 1** | `tahap_siman` | Pengumpulan Dokumen Pencatatan BMN Dari Aplikasi SIMAN | 5% | **5% Selesai** |
| **Tahap 2** | `tahap_kronologi` | Pengumpulan Informasi/Dokumen Kronologi/Peralatan/Pengolahan | 10% | **15% Selesai** |
| **Tahap 3** | `tahap_1_kpb_biro` | Penyelesaian Tahap 1 Dan Tindak Lanjut (Lingkup KPB Dan Biro Keuangan) | 20% | **35% Selesai** |
| **Tahap 4** | `tahap_2_internal` | Penyelesaian Tahap 2 Dan Tindak Lanjut (Lingkup Internal PB, Instansi Lainnya) | 25% | **60% Selesai** |
| **Tahap 5** | `tahap_3_pengelola` | Penyelesaian Tahap 3 Dan Tindak Lanjut (Lingkup PB dan Pengelola Barang DJKN) | 35% | **95% Selesai** |
| **Tahap 6** | `selesai` | Selesai Tuntas (Penerbitan Putusan Hukum Inkracht / Sertifikat Pengganti Sah) | 5% | **100% Selesai** |

Alur operasional pencatatan dan pembaruan kasus kendala BMN:

![Gambar 2.8: Antarmuka Pengelolaan Permasalahan BMN & Pembaruan Progres Tahapan Warkah (878 Kasus / 147 Satker)](images/gambar_2_8_permasalahan_bmn.png)  
*Gambar 2.8: Antarmuka Pengelolaan Permasalahan BMN & Pembaruan Progres Tahapan Warkah (878 Kasus / 147 Satker)*

1. **CREATE (Registrasi Kasus Permasalahan Baru):**
   * Buka menu **"Permasalahan"** (`#issues`).
   * Klik tombol **"+ Catat Permasalahan Baru"**.
   * Pada kolom pemilih aset, ketikkan nama aset atau kode barang. Sistem secara otomatis menyaring aset yang terdaftar pada satuan kerja Anda.
   * Tentukan **Kategori Kasus** baku (3 klasifikasi utama tanpa tumpang tindih: **Administrasi**, **Sengketa**, atau **Perkara Hukum**) beserta **Jenis Pengelolaan BMN** dari **15 jenis kanonik** terstandar.
   * Tentukan **Prioritas** penindakan yang otomatis terpetakan ke **`Skala Prioritas`** pada modul Laporan (**`I - Sukar`**, **`II - Proses`**, dan **`III - Potensial`**).
   * Ketikkan kronologi singkat sengketa atau latar belakang kendala pada kotak deskripsi.
   * Status awal secara baku dimulai pada `Tahap 1: Dokumen SIMAN (5%)`. Klik **"Simpan Permasalahan"**.
2. **UPDATE (Pembaruan Progres Tahapan & Unggah Warkah Bukti):**
   * Pada kartu kasus yang hendak ditindaklanjuti, klik tombol **"Kelola Progres / Detail"**.
   * Panel linimasa progres (*Progress Timeline*) akan terbuka menampilkan batang persentase capaian.
   * Klik tombol **"+ Tambah Progres Tahapan"**.
   * Pilih tahapan lanjutan yang telah berhasil dicapai (contoh: naik ke *Tahap 2 Kronologi (15%)* atau *Tahap 3 KPB & Biro Keuangan (35%)*).
   * Ketikkan catatan tindak lanjut hasil koordinasi resmi (contoh: *Telah dilaksanakan rapat koordinasi bersama Kantor Pertanahan dan diterbitkan Berita Acara pengukuran ulang batas lahan*).
   * **Unggah Berkas Warkah Bukti:** Klik area unggah untuk melampirkan berkas Berita Acara, surat rekomendasi, atau warkah bukti dalam format PDF (maks. 5MB).
   * Klik **"Simpan Progres"**. Batang indikator kemajuan kasus pada kartu masalah dan dashboard eksekutif langsung bertambah secara otomatis sesuai bobot persentase kumulatif resmi.
3. **DELETE (Pembatalan Catatan Kasus):**
   * Apabila terdapat entri kasus yang terdaftar ganda secara tidak sengaja, operator dapat mengklik tombol tempat sampah pada kartu kasus dan mengonfirmasi pembatalan entri.

---

### 2.7 Ekspor Rekapitulasi Laporan Satuan Kerja

Untuk kebutuhan kelengkapan Berita Acara Serah Terima (BAST), rekonsiliasi data Sistem Akuntansi Instansi (SAI), atau bahan rapat pimpinan perguruan tinggi:

![Gambar 2.9: Antarmuka Rekapitulasi Laporan, Kolom Skala Prioritas, & Ekspor Lembar Sebar Format Excel](images/gambar_2_9_laporan_excel.png)  
*Gambar 2.9: Antarmuka Rekapitulasi Laporan, Kolom Skala Prioritas, & Ekspor Lembar Sebar Format Excel*

1. Buka menu **"Laporan"** (`#reports`).
2. Saring baris rekapitulasi menggunakan kotak pencarian kata kunci, filter kategori kasus, atau filter status tahapan kendala.
3. Tinjau dua kolom klasifikasi penting pada tabel web (yang juga diekspor identik ke lembar Excel):
   * **`Skala Prioritas`:** Menunjukkan tingkat urgensi penyelesaian dalam 3 strata baku yaitu **`I - Sukar`** (penanganan hukum/kompleksitas tinggi), **`II - Proses`** (dalam tahapan tindak lanjut berjalan), dan **`III - Potensial`** (kendala administratif berpotensi tuntas cepat).
   * **`Jenis Permasalahan`:** Menampilkan klasifikasi kasus terstandar (**`Perkara Hukum`**, **`Sengketa`**, atau **`Administrasi`**).
4. Klik tombol hijau **"Export ke Excel (.xlsx)"** di kanan atas tabel.
5. Sistem menyusun dan mengunduh berkas spreadsheet terformat rapi berisi daftar inventaris aset maupun rekapitulasi DIM BMN lengkap dengan kolom **`Skala Prioritas`**, **`Jenis Permasalahan`**, bobot persentase 6 tahapan, serta detail warkah kampus Anda.

---

### 2.8 Penggantian Kata Sandi Akun Mandiri

Guna menjamin keamanan kredensial kedinasan, lakukan pembaruan kata sandi berkala:
1. Buka menu **"Ubah Password"** (`#change-password`).
2. Masukkan kata sandi saat ini pada kotak **Password Saat Ini**.
3. Masukkan kata sandi baru (minimal 8 karakter kombinasi alfanumerik) pada kotak **Password Baru**.
4. Masukkan ulang sandi baru pada kotak **Konfirmasi Password**.
5. Klik **"Simpan Password"**. Sistem memunculkan konfirmasi keberhasilan berwarna hijau.

---

### 2.9 Pratinjau Alur Usulan Kerja Sama Aset PTNBH (Sisi Kampus/PTNBH)

Menu baru PTNBH (`#ptnbh-kerjasama`) menyediakan antarmuka simulasi interaktif (*Mode Desain UI*) bagi operator kampus/PTNBH untuk meninjau alur pengajuan kerja sama aset BMN 5 tahap sebelum integrasi pangkalan data produksi diaktifkan:

![Gambar 2.10: Pratinjau Antarmuka Usulan Kerja Sama Aset PTNBH — Mode Tampilan PTNBH](images/gambar_2_10_menu_ptnbh.png)  
*Gambar 2.10: Pratinjau Antarmuka Usulan Kerja Sama Aset PTNBH — Mode Tampilan PTNBH (`#ptnbh-kerjasama`)*

1. **Memilih Mode Tampilan PTNBH:** Buka menu baru PTNBH (`#ptnbh-kerjasama`) pada kelompok *Management* di bilah navigasi kiri, lalu pastikan tombol pengalih peran berada pada **`Tampilan PTNBH`**.
2. **Tahap 1 — Pengajuan Usulan Baru:**
   * Klik tombol biru **"+ Ajukan Usulan PTNBH"**.
   * Lengkapi identitas PTNBH, judul objek BMN, Kode Barang/NUP, luas area ($m^2$), nama mitra, jangka waktu (tahun), estimasi nilai kontribusi, serta pilih **Skema Kerja Sama** (`Sewa`, `KSP`, `BGS`, `BSG`, atau `Lainnya`).
   * Lampirkan **3 berkas wajib** pengajuan: **Proposal Usulan**, **Data BMN**, dan **Dokumen Mitra**, lalu klik kirim usulan. Status awal tercatat sebagai *Menunggu Verifikasi Kementerian*.
3. **Menindaklanjuti Permintaan Revisi (Jika Dikembalikan):**
   * Apabila Admin Kementerian mengembalikan berkas dengan status *Perlu Revisi PTNBH*, klik **"Detail / Proses"** pada baris usulan, baca catatan revisi, perbarui dokumen yang diminta, lalu ajukan ulang.
4. **Tahap 4 — Unggah BAST & Foto Dokumentasi (Pasca Persetujuan Kemenkeu):**
   * Setelah Admin Kementerian menerbitkan dan mengunggah surat **Persetujuan Kemenkeu** (status berubah menjadi *Disetujui Kemenkeu — Menunggu BAST & Foto*), operator PTNBH mengunggah berkas **Berita Acara Serah Terima (BAST)** serta **Foto Dokumentasi** pelaksanaan kerja sama, kemudian mengirimkannya untuk **Tahap 5 (Konfirmasi Akhir Admin Kementerian)** hingga berstatus **Selesai**.

---

# BAB III: PANDUAN PENGOPERASIAN SUPERADMIN (PENGELOLA PUSAT)

### 3.1 Otentikasi & Tinjauan Dashboard Eksekutif Nasional

Peran **Superadmin** diperuntukkan bagi pejabat dan analis penatausahaan BMN pada Biro Keuangan dan BMN, Sekretariat Jenderal Kemendiktisaintek.

![Gambar 3.1: Antarmuka Dashboard Eksekutif Nasional Superadmin (3 Kartu Ringkasan Data SIMAN & Peta Lebar Penuh)](images/gambar_3_0_dashboard_nasional.png)  
*Gambar 3.1: Antarmuka Dashboard Eksekutif Nasional Superadmin (3 Kartu Ringkasan Data SIMAN & Peta Lebar Penuh)*

Setelah masuk ke sistem menggunakan akun Superadmin, sistem menyajikan Dashboard Eksekutif Nasional tanpa batasan sekat kampus dengan tata letak ringkas terbaru:
* **3 Kartu Ringkasan Eksekutif Simetris Data SIMAN:**
  1. **Total Satker (`153 Satker`):** Merangkum komposisi satuan kerja nasional berdasarkan kelompok **Pusat (`21`)**, **PTNBH (`27`)**, **BLU (`24`)**, dan **PNBP (`81`)**.
  2. **Total Aset BMN (`12.950 NUP` / `Rp40,40 T`):** Merangkum aset Tanah & Bangunan utama beserta kaki kartu ringkasan aset pendukung (**Alat Angkutan `4`**, **TIK `297`**, dan **Non-TIK `923`**).
  3. **Total Permasalahan BMN (`878 Kasus`):** Merangkum total kasus DIM BMN lintas **147 Satker** beserta status **Selesai (`568`)** dan **Proses (`310`)**.
* **Filter Satker Global:** Kontrol dropdown dinamis yang memungkinkan Superadmin memantau data secara agregat (*Semua Universitas / LLDIKTI Global*) maupun menyaring secara spesifik ke salah satu dari **153 satuan kerja** terdaftar.
* **Peta Sebaran BMN Nasional Lebar Penuh (*Full-Width Map*):** Visualisasi titik koordinat aset di seluruh Indonesia dengan pengelompokan penanda (*marker clustering*) dan kode warna kasus hukum (Merah: Perkara Hukum, Kuning: Sengketa, Hijau: Administrasi).

---

### 3.2 Pusat Penelaahan & Otorisasi Akun Operator Satker

Superadmin bertindak sebagai otoritas pengesahan akun guna menjamin bahwa setiap pendaftar adalah perwakilan resmi perguruan tinggi negeri atau satuan kerja terkait:

![Gambar 3.2: Antarmuka Pusat Otorisasi Akun Pengguna & Manajemen Peran Kedinasan](images/gambar_3_1_user_role.png)  
*Gambar 3.2: Antarmuka Pusat Otorisasi Akun Pengguna & Manajemen Peran Kedinasan*

1. Buka menu **"User & Role"** (`#users`), lalu klik tab **"Approval Registrasi Baru"**.
   * Jika terdapat permohonan akun baru yang masuk, tab ini memunculkan lencana angka merah menyala yang menandakan jumlah antrean verifikasi tertunda.
2. Lakukan evaluasi berkas permohonan berpedoman pada matriks kelayakan kedinasan:

**Tabel 3.1: Matriks Evaluasi Penelaahan Kelayakan Berkas Registrasi Operator Baru**

| Kriteria Penelaahan | Indikator Kelayakan Sah | Tindakan Jika Memenuhi Syarat | Tindakan Jika Tidak Memenuhi |
|---|---|---|---|
| **Format Berkas Surat** | Wajib berkas digital resmi PDF (`.pdf`), ukuran tidak melampaui 5 MB. | Lanjutkan ke pemeriksaan kop dan tanda tangan pimpinan. | Klik tombol `Tolak Pendaftaran` dengan catatan perbaikan format berkas. |
| **Kop & Legalitas Naskah** | Memuat kop surat resmi satker kampus, nomor surat kedinasan, dan cap/stempel resmi. | Lanjutkan ke validasi penandatangan surat. | Tolak permohonan dengan instruksi minta legalisir resmi pimpinan kampus. |
| **Otoritas Penandatangan** | Ditandatangani oleh Rektor, Wakil Rektor Bidang Keuangan/Umum, atau Kepala Biro BMN. | Lanjutkan ke pengecekan nama aparatur. | Tolak permohonan bila surat hanya ditandatangani oleh staf pelaksana. |
| **Identitas Pegawai** | Nama pemohon dan NIP pada formulir cocok 100% dengan identitas di surat tugas. | Klik tombol hijau `Setujui Akun`. | Tolak bila terdapat selisih nama atau NIP yang tidak berkesesuaian. |
| **Alamat Surel Kedinasan** | Menggunakan domain institusi resmi (akhiran `.ac.id` atau `.kemdikbud.go.id`). | Disetujui sebagai jalur komunikasi kedinasan. | Berikan catatan peringatan penggunaan surel resmi instansi. |

3. **Eksekusi Keputusan Otorisasi:**
   * **Jika Memenuhi Syarat:** Klik tombol hijau **"Setujui Akun"**. Sistem mengubah status akun menjadi `aktif` dengan peran `Operator Kampus`. Pengguna langsung menerima hak akses untuk masuk sistem.
   * **Jika Tidak Memenuhi Syarat:** Klik tombol merah **"Tolak Pendaftaran"**. Ketikkan alasan penolakan secara jelas pada kotak dialog (contoh: *Lampiran surat tugas belum ditandatangani Rektor/Wakil Rektor, mohon ajukan ulang dengan berkas SK resmi*). Permohonan diberi status `ditolak`.

---

### 3.3 Manajemen Pengguna & Tata Kelola Hak Akses

Melalui tab **"Semua Pengguna"** pada menu `#users`, Superadmin memiliki kendali penuh tata kelola akun:
* **CREATE (Pendaftaran Pengguna Manual):** Klik tombol **"+ Tambah User Baru"**, lengkapi identitas nama, surel, sandi awal, tentukan satuan kerja penugasan, dan pilih peran kedinasan (*Superadmin*, *Operator Kampus*, atau *Pimpinan Dashboard*).
* **READ (Monitoring Akun Aktif):** Menelusuri seluruh akun terdaftar, memeriksa status login terakhir, serta memantau sebaran operator per satuan kerja.
* **UPDATE (Mutasi & Perubahan Peran):** Klik ikon pensil pada baris pengguna untuk mengalihkan penugasan satker operator yang mengalami mutasi kerja atau menaikkan kewenangan operator menjadi Pimpinan Dashboard.
* **RESET SANDI:** Klik tombol **"Reset Password"** pada akun operator yang terkunci akibat lupa kata sandi. Sistem menetapkan kata sandi acak sementara yang aman untuk diberikan kepada pemohon.
* **DELETE (Penonaktifan Akses / Soft Delete):** Klik tombol **"Nonaktifkan"** pada pengguna yang telah purnatugas atau diberhentikan. Status akun berubah menjadi `nonaktif` sehingga kredensial diblokir dari sistem, namun riwayat seluruh data inventaris yang pernah dicatatnya di masa lalu tetap terjaga rapi pada basis data.

---

### 3.4 Pusat Verifikasi Data Usulan Aset Baru

Seluruh aset fisik baru yang diinputkan oleh operator kampus tidak otomatis disahkan ke dalam portofolio BMN resmi kementerian, melainkan masuk terlebih dahulu ke antrean **Pusat Verifikasi** (`#verification`):

![Gambar 3.3: Antarmuka Pusat Verifikasi Usulan Data Aset Baru Tingkat Nasional](images/gambar_3_2_pusat_verifikasi.png)  
*Gambar 3.3: Antarmuka Pusat Verifikasi Usulan Data Aset Baru Tingkat Nasional*

1. Buka menu **"Verifikasi"** (`#verification`).
2. Tabel secara otomatis menampilkan seluruh rekaman aset berstatus `menunggu_verifikasi`.
3. Klik tombol **"Tinjau Aset"** pada baris yang hendak diperiksa. Lakukan pengujian berpedoman pada matriks validasi:

**Tabel 3.2: Matriks Kriteria Pengujian Yuridis dan Spasial Usulan Aset Baru**

| Bidang Pengujian | Objek Pemeriksaan Teknis | Kriteria Kelayakan Sah | Putusan Verifikasi |
|---|---|---|---|
| **Legalitas Yuridis** | Nomor Register Sertifikat / BPKB | Nomor warkah sah terdaftar, subjek hak atas nama Pemerintah RI c.q. Kemendiktisaintek. | Sah bila warkah klop; Minta Revisi bila nama pemegang hak belum dialihkan. |
| **Kewajaran Nilai** | Nilai Perolehan Buku & Tahun | Nilai angka wajar dan cocok dengan dokumen perolehan DIPA/SIMAN. | Sah bila angka klop; Minta Revisi bila terindikasi kelebihan digit nol. |
| **Validasi Fisik** | Foto Wujud Bangunan/Lahan | Foto menampilkan kondisi fisik asli tampak depan dan batas tapak gedung. | Sah bila foto jelas; Minta Revisi bila foto buram atau tidak relevan. |
| **Validasi Spasial** | Titik Koordinat & Poligon GIS | Titik koordinat presisi di daratan wilayah Indonesia dan poligon membatasi area kampus. | Sah bila koordinat akurat; Minta Revisi bila titik berada di laut/keliru. |

4. **Eksekusi Putusan:**
   * Klik tombol hijau **"Setujui & Verifikasi Sah"**: Status aset berubah menjadi `terverifikasi` dan masuk ke rekapitulasi portofolio BMN nasional yang sah.
   * Klik tombol kuning **"Minta Perbaikan / Revisi"**: Masukkan catatan koreksi teknis secara rinci. Status aset berubah menjadi `perlu_revisi` dan dikembalikan ke antarmuka operator kampus terkait untuk diperbaiki.

---

### 3.5 Pengendalian & Monitoring DIM BMN Tingkat Nasional

Superadmin mengawal eskalasi sengketa dan permasalahan BMN skala nasional lintas kementerian dan lembaga (basis data terverifikasi terbaru mencakup **878 kasus** pada **147 satuan kerja**, terdiri atas **568 kasus Selesai** dan **310 kasus Proses**, dengan komposisi **810 Administrasi**, **52 Sengketa**, dan **16 Perkara Hukum** yang dipetakan tuntas ke **15 Jenis Pengelolaan BMN** tanpa tumpang tindih):
1. **Pemantauan Kasus Terintegrasi:** Memonitor sebaran 878 permasalahan BMN pada 147 satker melalui menu `#issues`, lengkap dengan filter kategori kasus, periode pelaporan (`2025`, `SMT I`, `SMT II`, `Proses`), dan pencarian satuan kerja.
2. **Eskalasi Tahap 4 (Internal Kementerian):** Menindaklanjuti kasus yang telah rampung di tingkat kampus (Tahap 3: 35%) melalui koordinasi bersama Biro Hukum kementerian dan instansi vertikal pemerintah daerah guna menerbitkan telaah hukum kedinasan (Tahap 4: 60%).
3. **Eskalasi Tahap 5 (Pengelola Barang DJKN Kemenkeu):** Menyusun surat permohonan penetapan disposisi resmi kepada Pengelola Barang cq. Direktorat Jenderal Kekayaan Negara (DJKN) / Kantor Pelayanan Kekayaan Negara dan Lelang (KPKNL) Kementerian Keuangan untuk pengesahan penyelesaian Tahap 5 (95%).
4. **Pengesahan Tuntas Tahap 6 (100%):** Setelah diterbitkannya sertifikat hak pakai baru pengganti oleh BPN atau terbitnya putusan pengadilan berkekuatan hukum tetap (*inkracht van gewijsde*) yang telah tuntas dieksekusi, Superadmin mengesahkan status kasus menjadi `Tahap 6: Selesai Tuntas (100%)`.

---

### 3.6 Analitik Portofolio Satuan Kerja & Rincian 15 Jenis Pengelolaan BMN

Menu **"Analitik"** (`#analytics`) menyajikan visualisasi data komprehensif berbasis **Data SIMAN** bagi jajaran pimpinan kementerian:

![Gambar 3.4: Antarmuka Dashboard Analitik Eksekutif Data SIMAN, Kondisi/Kategori BMN, & Sebaran Kasus](images/gambar_3_3_analitik.png)  
*Gambar 3.4: Antarmuka Dashboard Analitik Eksekutif Data SIMAN, Kondisi/Kategori BMN, & Sebaran Kasus*

Panel utama Analitik Eksekutif kini dilengkapi kartu indikator strategis baru:
* **Kondisi BMN & Kategori BMN:** Menyajikan proporsi aset kondisi *Baik*, *Rusak Ringan*, dan *Rusak Berat* serta komposisi 4 kategori utama (*Bangunan/Tanah*, *Alat Angkutan*, *Khusus TIK*, dan *Non-TIK*).
* **Luas Tanah & Luas Bangunan ($m^2$):** Menampilkan agregasi luasan fisik bidang lahan dan lantai gedung nasional sesuai filter satuan kerja aktif.
* **Ringkasan 878 Kasus / 147 Satker & Modal Pop-up 15 Jenis Pengelolaan BMN:** Klik tombol **`15 Jenis Pengelolaan`** pada panel analitik permasalahan untuk membuka jendela pop-up grafik batang horizontal interaktif dengan label lengkap tidak terpotong (*untruncated*) yang merangkum distribusi seluruh **878 kasus** ke dalam **15 Jenis Pengelolaan BMN** kanonik (`0` kasus tidak terpetakan).

![Gambar 3.5: Antarmuka Modal Pop-up Grafik Batang 15 Jenis Pengelolaan BMN](images/gambar_3_4_modal_15_jenis.png)  
*Gambar 3.5: Antarmuka Modal Pop-up Grafik Batang 15 Jenis Pengelolaan BMN*

Sistem juga mengelompokkan portofolio ke dalam kelompok satuan kerja utama:
1. **Kelompok PTNBH:** Analisis kemandirian pendayagunaan sarana dan produktivitas aset pada **27** perguruan tinggi berbadan hukum.
2. **Kelompok PTN BLU:** Pemantauan kepatuhan pencatatan inventaris dan optimalisasi aset pada **24** badan layanan umum.
3. **Kelompok PTN Satker / PNBP & LLDIKTI:** Akselerasi sertifikasi tanah negara dan penatausahaan aset pada **81** satuan kerja perguruan tinggi negeri satker serta lembaga layanan pendidikan tinggi wilayah (penulisan nama LLDIKTI diseragamkan dalam angka Romawi dan nama 3 UPN Veteran diseragamkan tanpa tanda kutip).
4. **Kelompok Satker Pusat:** Pengelolaan gedung kantor kementerian dan **21** unit pelaksana teknis pusat.

---

### 3.7 Ekspor Laporan Konsolidasi BMN Skala Nasional

Pada menu **"Laporan"** (`#reports`), Superadmin memilih filter *"Semua Universitas / LLDIKTI (Global)"* lalu mengklik **"Export ke Excel (.xlsx)"** untuk mengunduh seluruh konsolidasi inventaris BMN dan **878 catatan DIM BMN** nasional, lengkap dengan kolom **`Skala Prioritas`** (`I - Sukar`, `II - Proses`, `III - Potensial`) serta **`Jenis Permasalahan`** (`Perkara Hukum`, `Sengketa`, `Administrasi`). Lembar sebar yang dihasilkan menjadi bahan utama penyusunan Catatan atas Laporan Keuangan (CaLK), lampiran BAST pemekaran kementerian, serta bukti uji petik Badan Pemeriksa Keuangan (BPK).

---

### 3.8 Pratinjau Verifikasi & Persetujuan Kerja Sama Aset PTNBH (Sisi Admin Kementerian)

Melalui menu baru PTNBH (`#ptnbh-kerjasama`), Superadmin dapat mensimulasikan pengendalian persetujuan kerja sama aset PTNBH dari sisi kementerian (*Mode Desain UI*):

![Gambar 3.6: Pratinjau Antarmuka Verifikasi & Persetujuan Kerja Sama Aset PTNBH — Mode Tampilan Admin Kementerian](images/gambar_3_5_menu_ptnbh_admin.png)  
*Gambar 3.6: Pratinjau Antarmuka Verifikasi & Persetujuan Kerja Sama Aset PTNBH — Mode Tampilan Admin Kementerian*

1. **Aktifkan Mode Admin Kementerian:** Buka menu `#ptnbh-kerjasama` dan pilih tombol **`Tampilan Admin Kementerian`** di kanan atas panel tajuk untuk memantau kartu ringkasan status (*Total Usulan PTNBH*, *Verifikasi Kementerian / Kemenkeu*, *Tahap BAST & Dokumentasi*, dan *Selesai / Disetujui Akhir*).
2. **Tahap 2 — Verifikasi Kelengkapan Berkas Kementerian:**
   * Klik **"Detail / Proses"** pada usulan berstatus *Menunggu Verifikasi Kementerian* untuk memeriksa 3 dokumen wajib (*Proposal*, *Data BMN*, dan *Dokumen Mitra*).
   * Pilih salah satu putusan: **Teruskan ke Kemenkeu** (memasukkan nomor surat pengantar → status *Proses Verifikasi Kemenkeu*), **Kembalikan untuk Revisi** (disertai catatan koreksi → status *Perlu Revisi PTNBH*), atau **Tolak Usulan**.
3. **Tahap 3 — Pengunggahan Surat Persetujuan Kemenkeu:**
   * Pada usulan berstatus *Proses Verifikasi Kemenkeu*, setelah diterbitkannya surat persetujuan dari Kementerian Keuangan, masukkan nomor & tanggal **Persetujuan Kemenkeu** serta unggah berkas surat resminya. Status otomatis maju ke *Disetujui Kemenkeu — Menunggu BAST & Foto*.
4. **Tahap 5 — Konfirmasi Akhir BAST & Foto Dokumentasi:**
   * Setelah pihak PTNBH mengunggah berkas BAST dan Foto Dokumentasi (status *Menunggu Konfirmasi Akhir Admin*), Superadmin memeriksa kesesuaian dokumen lalu mengklik tombol konfirmasi akhir sehingga seluruh siklus tercatat tuntas dengan status **Selesai**.

---

# BAB IV: FITUR BERSAMA & PANDUAN PENANGANAN GANGGUAN

### 4.1 Peta Geospasial GIS Interaktif Layar Penuh

Modul Peta GIS Layar Penuh diakses melalui alamat URL `/map` atau tombol pintasan peta pada bilah navigasi:

![Gambar 4.1: Antarmuka Modul Peta Geospasial GIS Interaktif Layar Penuh](images/gambar_4_1_peta_penuh.png)  
*Gambar 4.1: Antarmuka Modul Peta Geospasial GIS Interaktif Layar Penuh*

Fitur-fitur utama peta geospasial:
* **Navigasi Spasial:** Gunakan roda gulir mouse (*scroll*) untuk memperbesar/memperkecil skala (*zoom*) dan seret kursor untuk menggeser wilayah tampilan (*pan*).
* **Pengalih Lapisan (*Basemap Switcher*):**
  * *Peta Jalan (OpenStreetMap):* Menampilkan batas administratif provinsi, kabupaten/kota, dan jaringan jalan raya.
  * *Citra Satelit (Esri World Imagery):* Menampilkan foto udara aktual permukaan bumi untuk memverifikasi bentuk fisik atap gedung dan hamparan tanah kampus.
* **Klaster Penanda Dinamis (*Marker Clustering*):** Titik-titik aset yang berdekatan otomatis dikelompokkan dalam bulatan klaster angka. Mengklik bulatan klaster akan memperbesar tampilan langsung ke lokasi aset tersebut.
* **Kartu Sembul (*Pop-up Card*):** Mengklik salah satu penanda aset membuka kartu informasi ringkas yang menyajikan foto fisik, nama satuan kerja pemilik, nilai perolehan buku, status sertifikasi, dan tautan langsung untuk membuka formulir detail lengkap.

---

### 4.2 Notifikasi Terpadu & Panel Pengingat Tugas Aktif

Ikon lonceng pada bilah navigasi atas berfungsi sebagai sistem pengingat pekerjaan aktif (*active task reminder*):
* Menampilkan lencana angka merah bila terdapat pendaftaran operator baru atau usulan perbaikan aset yang memerlukan tindakan segera.
* Mengklik ikon lonceng membuka panel dropdown yang menyajikan daftar ringkasan notifikasi beserta tautan aksi cepat ke modul terkait.

---

### 4.3 Panduan Diagnosa & Solusi Gangguan Teknis (Troubleshooting)

Dalam hal pengguna menemui kendala teknis saat pengoperasian sistem, lakukan tindakan penanganan mandiri berpedoman pada matriks diagnosa berikut:

**Tabel 4.1: Matriks Diagnosa Gangguan Teknis dan Tindakan Solusi Mandiri**

| No | Gejala Gangguan Teknis | Kemungkinan Akar Penyebab | Langkah Solusi Mandiri yang Disarankan |
|:---:|---|---|---|
| 1 | Muncul pesan: *"Pengecekan sesi terlalu lama"* atau gagal masuk sistem. | Koneksi jaringan terputus, sesi lokal kedaluwarsa, atau tombol *Caps Lock* aktif saat mengetikkan sandi. | 1. Muat ulang paksa peramban dengan menekan tombol `Ctrl + F5` (Windows) atau `Cmd + Shift + R` (Mac).<br>2. Gunakan fitur intip sandi untuk memastikan huruf besar/kecil benar.<br>3. Bersihkan *cache* dan *cookies* peramban. |
| 2 | Berkas Surat Penunjukan atau warkah ditolak saat diunggah. | Format berkas bukan dokumen PDF murni atau ukuran berkas melampaui batas maksimal 5 MB. | 1. Pastikan ekstensi berkas berakhiran `.pdf`.<br>2. Periksa properti berkas; bila ukuran melampaui 5 MB, lakukan kompresi dokumen PDF kedinasan melalui aplikasi kompresi berkas resmi. |
| 3 | Tampilan peta GIS tampak abu-abu polos atau ubin peta tidak muncul. | Akses ke domain *tile server* peta geospasial dibatasi oleh *firewall* atau proxy jaringan lokal kampus. | 1. Hubungi administrator jaringan kampus untuk membuka izin akses (*whitelist*) ke domain `openstreetmap.org` dan `arcgisonline.com`.<br>2. Coba beralih sementara ke jaringan seluler untuk memastikan fungsi peramban. |
| 4 | Galat validasi saat mengunggah lembar sebar Excel pada Bulk Uploader. | Nama kolom header diubah dari template asli, atau terdapat format teks pada kolom angka nilai perolehan. | 1. Unduh kembali berkas template Excel resmi dari sistem.<br>2. Salin data ke template baru tanpa mengubah susunan nama kolom baris pertama.<br>3. Pastikan kolom Kode Satker 6 digit angka murni dan Nilai Perolehan tidak menggunakan tanda titik atau simbol `Rp`. |
| 5 | Pembaruan data aset atau progres DIM BMN tidak langsung tampak di layar. | Peramban menyimpan tampilan statis lama pada memori penyinggah lokal (*browser cache*). | Klik tombol **"Refresh"** yang berada di samping judul halaman kerja, atau tekan tombol fungsi `F5` pada papan ketik Anda. |

---

### 4.4 Saluran Layanan Bantuan & Dukungan Teknis

Apabila kendala teknis belum terselesaikan melalui prosedur penanganan mandiri di atas, pengguna dapat menghubungi Tim Dukungan Teknis Penatausahaan BMN Kemendiktisaintek:
* **Unit Pembina:** Biro Keuangan dan Barang Milik Negara, Sekretariat Jenderal Kemendiktisaintek.
* **Alamat Kantor:** Gedung D Lantai 5 Kemendiktisaintek, Jalan Jenderal Sudirman, Senayan, Jakarta Pusat 10270.
* **Layanan Surel Resmi:** `bmn.diktisaintek@kemdikbud.go.id`
* **Layanan Bantuan Daring:** Tombol **"Hubungi Support"** pada bilah sisi kiri aplikasi.
* **Waktu Layanan Operasional:** Hari Kerja Senin sampai dengan Jumat, pukul 08.00 s.d. 16.00 WIB.

---

# LAMPIRAN KHUSUS OPERASIONAL KEDINASAN

### Lampiran 1: Lembar Cepat SOP Operator Kampus (Quick Start Cheatsheet)

Lembar ringkasan 1 halaman ini dapat dicetak dan ditempatkan pada meja kerja operator penatausahaan BMN:

```
========================================================================================
             SOP RINGKAS 5 LANGKAH CEPAT PENATAUSAHAAN ASET (SMART-DIKTI)
========================================================================================

[LANGKAH 1] REGISTRASI & SURAT PENUNJUKAN RESMI
* Akses portal SMART-DIKTI -> Klik "Daftar Akun Operator Baru".
* Isi NIP, Nama Lengkap, pilih Satuan Kerja (6 digit kode satker), surel dinas, & sandi.
* Unggah berkas Surat Keputusan (SK) Rektor format PDF (maks. 5 MB) -> Kirim Pendaftaran.
* Tunggu notifikasi persetujuan otorisasi dari Administrator Pusat Kemendiktisaintek.

[LANGKAH 2] OTENTIKASI MASUK & VERIFIKASI CAKUPAN WILAYAH
* Masuk menggunakan surel dan kata sandi yang telah disetujui.
* Pastikan indikator gembok bertuliskan "Khusus Kampus Anda" aktif di bagian atas beranda.

[LANGKAH 3] INVENTARISASI ASET & DELINEASI GEOSPASIAL GIS
* Buka menu "Data Aset" -> Pilih salah satu dari 4 sub-menu yang bersesuaian.
* Klik "+ Tambah Aset", isi kode barang SIMAN (10 digit), NUP (6 digit), luas m2, & nilai buku.
* Tentukan titik tengah lokasi dengan "Pin Marker" & gambar batas tanah dengan "Mode Gambar Poligon".
* Unggah foto fisik gedung/tanah tampak depan (JPG/PNG maks. 5 MB) -> Simpan Data Aset.
* (Catatan: Status awal aset adalah "Menunggu Verifikasi" tim verifikator pusat).

[LANGKAH 4] PENGAWALAN 6 TAHAPAN KENDALA BMN (DIM BMN)
* Buka menu "Permasalahan" -> Klik "+ Catat Permasalahan Baru" bila terdapat sengketa/kendala.
* Pilih aset terkait, kategori kendala, prioritas, & uraikan kronologi kasus.
* Untuk pembaruan tahapan: Klik "Kelola Progres", naikkan tahapan (Tahap 1 s.d. Tahap 6),
  wajib lampirkan warkah Berita Acara pendukung format PDF -> Simpan Progres.

[LANGKAH 5] REKONSILIASI, EKSPOR LAPORAN, & PRATINJAU MENU BARU PTNBH
* Buka menu "Laporan" -> Tinjau kolom "Skala Prioritas" (I - Sukar / II - Proses / III - Potensial)
  dan "Jenis Permasalahan" (Perkara Hukum / Sengketa / Administrasi).
* Klik "Export ke Excel (.xlsx)" untuk mengunduh lembar sebar resmi lampiran BAST kementerian.
* Khusus PTNBH: Tinjau simulasi alur 5 tahap pada menu "#ptnbh-kerjasama" (Usulan 3 Berkas ->
  Verifikasi Kementerian -> Persetujuan Kemenkeu -> Unggah BAST & Foto -> Konfirmasi Akhir).
========================================================================================
```

---

### Lampiran 2: Standar Baku Tata Penamaan Berkas Digital

Guna mewujudkan ketertiban tata kelola arsip digital dan memudahkan penelusuran bukti audit saat pemeriksaan BPK, seluruh satuan kerja diwajibkan menerapkan kaidah tata penamaan berkas digital (*Standard File Naming Convention*) sebagaimana tercantum pada Tabel L2.1:

**Tabel L2.1: Standar Tata Penamaan Berkas Digital Penatausahaan BMN**

| Jenis Dokumen Kedinasan | Ekstensi | Pola Standar Penamaan Berkas | Contoh Penamaan Berkas Riil |
|---|:---:|---|---|
| **Surat Penunjukan Operator** | `.pdf` | `SK_OPERATOR_[KODESATKER]_[NAMA].pdf` | `SK_OPERATOR_690558_BUDI_SANTOSO.pdf` |
| **Sertifikat Tanah / Warkah** | `.pdf` | `SERTIFIKAT_[KODESATKER]_[KODEBARANG]_[NUP].pdf` | `SERTIFIKAT_690558_4010101001_000001.pdf` |
| **Dokumen Kendaraan Bermotor** | `.pdf` | `BPKB_[KODESATKER]_[NOMOR_POLISI].pdf` | `BPKB_690558_B1234PQK.pdf` |
| **Foto Fisik Tampak Bangunan** | `.jpg` | `FOTO_[KODEBARANG]_[NUP]_[SUDUT].jpg` | `FOTO_4010101001_000001_DEPAN.jpg` |
| **Berita Acara Progres DIM BMN** | `.pdf` | `BA_PROGRES_TAHAP[X]_[IDKASUS]_[TANGGAL].pdf` | `BA_PROGRES_TAHAP3_ISSUE104_20261027.pdf` |
| **Spreadsheet Impor Massal** | `.xlsx` | `IMPORT_BMN_[KODESATKER]_[TAHUN].xlsx` | `IMPORT_BMN_690558_2026.xlsx` |

---

### Lampiran 3: Kamus Pesan Validasi & Notifikasi Sistem

Tabel L3.1 mendokumentasikan katalog pesan peringatan validasi sistem pada antarmuka formulir beserta tindakan koreksi yang harus dilakukan pengguna:

**Tabel L3.1: Katalog Pesan Validasi Sistem dan Penanganan Galat Formulir**

| Kode / Pesan yang Muncul di Layar | Jenis Notifikasi | Pemicu Validasi Sistem | Tindakan Penanganan Pengguna |
|---|:---:|---|---|
| *"NIP harus berupa angka antara 9 hingga 18 digit."* | Peringatan Merah | Kolom NIP memuat karakter huruf, tanda baca, atau panjang digit kurang dari 9. | Hapus karakter non-angka dan pastikan NIP sesuai dengan SK BKN/Kepegawaian. |
| *"Format email tidak valid. Gunakan format nama@domain.com atau nama@ac.id."* | Peringatan Merah | Alamat surel tidak memuat simbol `@` atau domain tidak memiliki ekstensi yang sah. | Masukkan surel dinas resmi berakhiran `.ac.id` atau `.kemdikbud.go.id`. |
| *"File Surat Penunjukan Operator harus berformat PDF (.pdf)."* | Peringatan Merah | Pengguna memilih berkas gambar (JPG, PNG) atau dokumen Word (DOCX). | Simpan dokumen surat tugas ke format PDF murni sebelum diunggah ke formulir. |
| *"Ukuran file Surat Penunjukan Operator melebihi batas maksimal 5MB."* | Peringatan Merah | Berkas dokumen hasil pemindaian berukuran lebih dari 5.242.880 bytes. | Kompresi resolusi dokumen PDF pemindaian menggunakan perangkat lunak resmi hingga di bawah 5 MB. |
| *"Semua kolom bertanda bintang (*) wajib diisi."* | Peringatan Kuning | Terdapat atribut utama yang masih kosong saat tombol simpan diklik. | Periksa formulir dan lengkapi seluruh isian wajib bertanda bintang merah. |
| *"Password minimal 6 karakter."* | Peringatan Kuning | Kata sandi yang dibuat pada form registrasi kurang dari 6 karakter alfanumerik. | Tambahkan kombinasi karakter alfanumerik minimal 6 karakter. |
| *"Password baru minimal 8 karakter."* | Peringatan Kuning | Kata sandi pada menu ubah sandi mandiri kurang dari 8 karakter. | Buat kata sandi baru minimal 8 karakter kombinasi huruf besar, kecil, dan angka. |
| *"Konfirmasi password tidak sama."* | Peringatan Merah | Isian sandi baru dan konfirmasi sandi baru tidak identik. | Ketik ulang konfirmasi sandi dengan memastikan setiap karakter persis sama. |

---

### Lampiran 4: Format Naskah Dinas SK Rektor Penunjukan Operator

Berikut adalah format standar naskah dinas kedinasan Surat Keputusan Kuasa Pengguna Barang (Rektor / Direktur) yang dapat dipedomani oleh perguruan tinggi di daerah:

```
                       KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI
                                 UNIVERSITAS / POLITEKNIK NEGERI [NAMA KAMPUS]
                         Jalan [Alamat Lengkap Kampus], Telepon: [Nomor Telepon]
                           Laman: www.[nama-kampus].ac.id, Surel: bmn@[nama-kampus].ac.id
==================================================================================================

                                   KEPUTUSAN REKTOR [NAMA KAMPUS]
                                      NOMOR: [NOMOR SURAT KEDINASAN]

                                                 TENTANG
                                PENUNJUKAN OPERATOR SISTEM INFORMASI
                   MANAGEMENT & ASSET REAL-TIME DIKTISAINTEK (SMART-DIKTI)
                                 PADA UNIVERSITAS [NAMA KAMPUS] TAHUN 2026

                                        REKTOR [NAMA KAMPUS],

Menimbang   : a. bahwa dalam rangka optimalisasi penatausahaan, akuntabilitas pembukuan,
                 dan pemetaan geospasial Barang Milik Negara (BMN) di lingkungan Universitas
                 [Nama Kampus];
              b. bahwa untuk menjamin kelancaran pengoperasian sistem SMART-DIKTI Kementerian
                 Pendidikan Tinggi, Sains, dan Teknologi, dipandang perlu menunjuk pejabat/staf
                 pengelola BMN yang memiliki kompetensi teknis;
              c. bahwa berdasarkan pertimbangan sebagaimana dimaksud pada huruf a dan huruf b,
                 perlu menetapkan Keputusan Rektor tentang Penunjukan Operator Sistem SMART-DIKTI;

Mengingat   : 1. Undang-Undang Nomor 1 Tahun 2004 tentang Perbendaharaan Negara;
              2. Peraturan Pemerintah Nomor 27 Tahun 2014 jo. Peraturan Pemerintah Nomor 28 Tahun
                 2020 tentang Pengelolaan Barang Milik Negara/Daerah;
              3. Peraturan Menteri Keuangan Nomor 181/PMK.06/2016 tentang Penatausahaan BMN;
              4. Peraturan Menteri terkait Statuta dan Tata Kerja Universitas [Nama Kampus];

                                              MEMUTUSKAN:

Menetapkan  : KEPUTUSAN REKTOR TENTANG PENUNJUKAN OPERATOR SISTEM INFORMASI MANAGEMENT & ASSET
              REAL-TIME DIKTISAINTEK (SMART-DIKTI) TAHUN ANGGARAN 2026.

KESATU      : Menunjuk Saudara yang namanya tercantum di bawah ini:
              Nama Lengkap          : [Nama Lengkap Aparatur Beserta Gelar]
              NIP                   : [Nomor Induk Pegawai 9-18 Digit]
              Pangkat / Golongan    : [Penata Muda / Penata / III-a / III-b dsb.]
              Jabatan Kedinasan     : [Pengelola BMN / Staf Subbagian Rumah Tangga & BMN]
              Unit Kerja            : [Biro Umum dan Keuangan / Subbagian BMN]
              Alamat Surel Dinas    : [surel.operator@kampus.ac.id]
              Nomor Telepon / WA    : [0812xxxxxxxx]
              sebagai Operator Sistem SMART-DIKTI pada Universitas [Nama Kampus].

KEDUA       : Operator sebagaimana dimaksud pada Diktum KESATU bertugas:
              1. Melakukan inventarisasi dan pemutakhiran data 4 kategori aset fisik BMN kampus;
              2. Memetakan koordinat titik tengah dan delineasi batas poligon lahan kampus pada modul GIS;
              3. Mengunggah data aset massal via spreadsheet Excel berstandar;
              4. Mencatat permasalahan hukum BMN serta memperbarui progres 6 tahapan DIM BMN;
              5. Mengunduh dan menyampaikan rekapitulasi laporan BMN berkala kepada Kuasa Pengguna Barang.

KETIGA      : Keputusan ini mulai berlaku sejak tanggal ditetapkan, dengan ketentuan apabila di kemudian
              hari terdapat kekeliruan dalam keputusan ini akan diadakan perbaikan sebagaimana mestinya.


                                                              Ditetapkan di [Nama Kota Kampus]
                                                              pada tanggal [Tanggal, Bulan, Tahun 2026]

                                                              REKTOR [NAMA KAMPUS],
                                                              ( Selaku Kuasa Pengguna Barang )


                                                              [ TANDA TANGAN & CAP DINAS ]


                                                              [ NAMA LENGKAP REKTOR ]
                                                              NIP. [ NIP REKTOR ]
```

---

### Lampiran 5: Glosarium Istilah & Singkatan Resmi Pengelolaan BMN

1. **BMN (Barang Milik Negara):** Semua barang yang dibeli atau diperoleh atas beban Anggaran Pendapatan dan Belanja Negara (APBN) atau berasal dari perolehan lainnya yang sah.
2. **Pengguna Barang (PB):** Pejabat pemegang kewenangan penggunaan BMN, dalam hal ini Menteri Pendidikan Tinggi, Sains, dan Teknologi Republik Indonesia.
3. **Kuasa Pengguna Barang (KPB):** Kepala satuan kerja atau pejabat yang ditunjuk oleh Pengguna Barang untuk menggunakan barang yang berada dalam penguasaannya (Rektor PTN, Direktur Politeknik, atau Kepala LLDIKTI).
4. **SIMAN (Sistem Informasi Manajemen Aset Negara):** Aplikasi penatausahaan aset berbasis web yang dikembangkan oleh Direktorat Jenderal Kekayaan Negara (DJKN) Kementerian Keuangan Republik Indonesia.
5. **NUP (Nomor Urut Pendaftaran):** Nomor urut unik yang diberikan kepada setiap unit BMN dalam satu kode barang untuk membedakan identitas fisik barang yang sejenis.
6. **DIM BMN (Daftar Inventarisasi Masalah BMN):** Instrumen kendali kementerian untuk mendokumentasikan, mengklasifikasikan tingkat risiko, dan memantau kemajuan penyelesaian sengketa serta anomali yuridis aset negara.
7. **Staging Area:** Zona penampungan dan validasi sementara dalam modul pengunggah data massal guna memverifikasi keutuhan baris lembar sebar sebelum dimigrasikan permanen ke basis data sistem.
8. **Delineasi Poligon GeoJSON:** Penarikan garis batas spasial multi-sudut tertutup berbasis standar format geografis terbuka (*Open Geospatial Consortium*) untuk memetakan luasan bidang tapak tanah dan bangunan.
9. **RBAC (*Role-Based Access Control*):** Metode pembatasan hak akses sistem informasi yang dikonfigurasi berdasarkan peran kedinasan pengguna (Superadmin, Operator Kampus, Pimpinan Dashboard).
10. **DJKN & KPKNL:** Direktorat Jenderal Kekayaan Negara dan Kantor Pelayanan Kekayaan Negara dan Lelang selaku Pengelola Barang pada Kementerian Keuangan Republik Indonesia.
11. **Skala Prioritas (Laporan DIM BMN):** Pengelompokan tingkat urgensi penanganan permasalahan BMN pada tabel web dan ekspor Excel ke dalam 3 tingkatan baku: **`I - Sukar`**, **`II - Proses`**, dan **`III - Potensial`**.
12. **15 Jenis Pengelolaan BMN:** Daftar 15 kategori kanonik jenis pengelolaan pada DIM BMN yang disajikan lengkap secara interaktif melalui modal grafik batang pada modul Analitik (`#analytics`).
13. **Persetujuan Kemenkeu:** Dokumen persetujuan resmi dari Kementerian Keuangan sebagai syarat legal pada Tahap 3 alur usulan kerja sama aset PTNBH (`#ptnbh-kerjasama`) sebelum pelaksanaan penandatanganan dan pengunggahan BAST serta foto dokumentasi.

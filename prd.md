# PRODUCT REQUIREMENTS DOCUMENT (PRD)
## Web App Katalog & Pemesanan Kuliner: Pempek Ayuk Umi Asli Palembang Premium

> **Status Dokumen:** Disetujui & Terimplementasi (`v1.0`)  
> **Arsitektur:** Google Sheets Database + Google Apps Script Web App (Monolith 3 File)  
> **Tanggal Penyusunan:** 24 Desember 2026  

---

# ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)

## 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** Pempek Ayuk Umi Asli Palembang Premium (Web App Katalog & Pemesanan Online).
- **Masalah yang Diselesaikan:**
  - Memudahkan pelanggan melihat katalog menu pempek otentik Palembang lengkap dengan harga, badge promo, pilihan varian penyajian (*Frozen Vacuum* / *Goreng Matang*), dan level pedas Cuko tanpa harus bolak-balik chat menanyakan daftar harga.
  - Mempercepat proses pemesanan melalui keranjang belanja otomatis, kalkulasi ongkir per metode kirim, pembuatan Nomor Order unik otomatis, nota digital siap salin/cetak, serta penerusan pesanan terformat langsung ke WhatsApp Admin.
  - Memberikan dapur & admin panel terpusat untuk memantau pesanan masuk secara real-time, mengubah status pesanan sekali klik, mengatur stok & harga menu, serta melihat rekap omzet harian.

## 2. Peran Pengguna
1. **Pelanggan (Storefront / Publik):**
   - Menjelajahi katalog menu, memfilter kategori, dan mencari menu secara real-time.
   - Memilih varian penyajian dan level pedas Cuko sebelum memasukkan ke keranjang.
   - Melakukan checkout, mendapatkan Nomor Order & Nota Digital (dengan tombol Salin Nomor Order, Cetak/Simpan Struk, dan Kirim ke WhatsApp Admin).
   - Melacak status pesanan berdasarkan Nomor Order atau Nomor WhatsApp.
2. **Admin & Dapur (Backoffice — Dilindungi PIN):**
   - Login menggunakan PIN Admin yang tersimpan di sheet `StoreConfig` (default: `123456`, dapat diubah langsung di Google Sheets).
   - Melihat ringkasan dashboard (Total Pesanan Hari Ini, Pesanan Perlu Diproses, Omzet Hari Ini).
   - Memantau daftar pesanan dengan pencarian, filter status, dan pagination/lazy loading.
   - Mengubah status pesanan sekali klik (`Menunggu Konfirmasi` -> `Sedang Dipacking/Digoreng` -> `Dikirim` -> `Selesai`, serta opsi `Dibatalkan`).
   - Menambah, mengedit, mengubah harga, dan toggle stok menu (`Tersedia` / `Habis`).

## 3. Arsitektur & Lingkungan Kerja
- **Platform:** Google Apps Script Web App terhubung langsung ke Google Spreadsheet (Bound Script / Standalone dengan Spreadsheet aktif).
- **Saran Arsitektur (Monolith 3 File):** Cocok untuk kemudahan pemasangan (*copy-paste* langsung ke editor Apps Script) dan perawatan cepat:
  1. `setup.gs`: Inisialisasi sheet, Safe Migrate non-destruktif, dan pengisian data awal otentik Pempek Ayuk Umi.
  2. `code.gs`: Backend API (`doGet`, CRUD menu, kalkulasi order, generator ID dengan `LockService`, pagination, filter batch di memori, dan update status).
  3. `index.html`: Antarmuka lengkap mobile-first & responsif (Storefront, Modal Varian & Cuko, Cart Drawer, Checkout & Nota Digital, Lacak Pesanan, dan Panel Admin).
- **Safe Preview Mode:** Seluruh panggilan `google.script.run` dibungkus pengecekan `if (typeof google !== 'undefined' && google.script && google.script.run)` dengan fallback data simulasi lokal agar aman di-preview di luar iframe Google Apps Script tanpa `ReferenceError`.

## 4. Alur Kerja Aplikasi (User Flow)
1. **Alur Pelanggan:**
   - Buka Web App -> Lihat Hero Promo & Katalog Menu -> Filter kategori / cari menu -> Klik kartu produk -> Pilih Varian Penyajian & Level Cuko + jumlah -> Tambah ke Keranjang (Optimistic UI).
   - Buka Cart Drawer (via Floating Bottom Cart Bar / ikon keranjang) -> Cek item & subtotal -> Klik Checkout -> Isi Nama, No WA, Metode Kirim, Alamat, Metode Bayar, Catatan -> Submit Order.
   - Muncul Halaman Nota Digital -> Menampilkan Nomor Order (`ORD-YYYYMMDD-0001`), detail pesanan, total bayar, tombol **Salin No Order**, tombol **Cetak / Simpan Struk**, dan tombol **Konfirmasi via WhatsApp Admin**.
   - Pelanggan dapat membuka tab **Lacak Pesanan** kapan saja untuk memantau progres pesanan.
2. **Alur Admin & Dapur:**
   - Buka tab **Admin** -> Masukkan PIN -> Masuk ke Backoffice.
   - Lihat 3 kartu ringkasan omzet & pesanan (Grid 3 kolom kompak).
   - Kelola Pesanan: filter/cari, muat lebih banyak (lazy load), klik tombol ubah status (Optimistic UI + `SpreadsheetApp.flush()`).
   - Kelola Menu: tambah menu baru (ID otomatis `MNU-0001`), edit harga/detail, atau toggle status stok.

## 5. Desain Basis Data (Google Sheets — Tanpa Underscore)
Sesuai standar ZettBOT (tanpa karakter `_` pada nama tab sheet):

### Sheet 1: `MenuPempek`
| Indeks | Kolom | Tipe Data | Contoh Isi |
| :--- | :--- | :--- | :--- |
| 0 (A) | `Menu_ID` | String (PK) | `MNU-0001` |
| 1 (B) | `Nama_Menu` | String | `Pempek Kapal Selam Besar` |
| 2 (C) | `Kategori` | String | `Pempek Satuan` |
| 3 (D) | `Harga` | Number | `28000` |
| 4 (E) | `Satuan` | String | `pcs` |
| 5 (F) | `Deskripsi` | String | `Ikan tenggiri asli dengan isian telur utuh segar` |
| 6 (G) | `Foto_URL` | String (URL) | `https://...` |
| 7 (H) | `Opsi_Varian` | String (CSV) | `Goreng Matang,Frozen Vacuum` |
| 8 (I) | `Status_Stok` | String | `Tersedia` / `Habis` |
| 9 (J) | `Badge_Promo` | String | `Best Seller` / `Ikan Tenggiri Asli` |

### Sheet 2: `Orders`
| Indeks | Kolom | Tipe Data | Contoh Isi |
| :--- | :--- | :--- | :--- |
| 0 (A) | `Order_ID` | String (PK) | `ORD-20261224-0001` |
| 1 (B) | `Waktu_Order` | String (`Asia/Jakarta`) | `24/12/2026 14:30:00` |
| 2 (C) | `Nama_Pelanggan` | String | `Budi Santoso` |
| 3 (D) | `No_WA` | String (text) | `'081234567890` |
| 4 (E) | `Detail_Item_JSON` | JSON String | `[{"menuId":"MNU-0001",...}]` |
| 5 (F) | `Ringkasan_Order` | String | `2x Kapal Selam Besar (Goreng, Cuko Pedas)` |
| 6 (G) | `Total_Item` | Number | `2` |
| 7 (H) | `Subtotal` | Number | `56000` |
| 8 (I) | `Ongkir` | Number | `15000` |
| 9 (J) | `Total_Bayar` | Number | `71000` |
| 10 (K) | `Metode_Kirim` | String | `Kurir Instan Palembang` |
| 11 (L) | `Alamat_Kirim` | String | `Jl. Jenderal Sudirman No. 10, Palembang` |
| 12 (M) | `Metode_Bayar` | String | `QRIS` |
| 13 (N) | `Catatan` | String | `Cuko dipisah, banyakin timun` |
| 14 (O) | `Status_Order` | String | `Menunggu Konfirmasi` |

### Sheet 3: `StoreConfig`
| Indeks | Kolom | Tipe Data | Contoh Isi |
| :--- | :--- | :--- | :--- |
| 0 (A) | `Config_Key` | String (PK) | `ADMIN_PIN` |
| 1 (B) | `Config_Value` | String | `123456` |
| 2 (C) | `Keterangan` | String | `PIN akses panel Admin & Dapur` |

**Konfigurasi Awal `StoreConfig`:**
- `STORE_NAME`: `Pempek Ayuk Umi Asli Palembang Premium`
- `ADMIN_WA`: `6281234567890`
- `ADMIN_PIN`: `123456`
- `ONGKIR_AMBIL`: `0` (Ambil di Dapur Ayuk Umi)
- `ONGKIR_INSTAN`: `15000` (Kurir Instan Palembang)
- `ONGKIR_EKSPEDISI`: `35000` (Ekspedisi Kilat Luar Kota Vacuum)
- `STORE_ADDRESS`: `Dapur Pempek Ayuk Umi, Jl. Merdeka Palembang`
- `BANK_INFO`: `BCA 1234567890 a.n. Pempek Ayuk Umi / QRIS tersedia saat konfirmasi WA`

## 6. Aturan Validasi & Logika Khusus
- **ID Sekuensial Anti-Tabrakan (`LockService`):**
  - `Order_ID`: `ORD-YYYYMMDD-0001`, dipindai berdasarkan `MAX + 1` pada tanggal hari berjalan (`Asia/Jakarta`), otomatis reset ke `0001` setiap pergantian hari.
  - `Menu_ID`: `MNU-0001`, dipindai berdasarkan `MAX + 1` dari seluruh ID menu eksisting.
- **Safe Migrate (`setup.gs`):**
  - Idempoten & non-destruktif. Dilarang `clear()` / `clearContents()` jika sheet sudah berisi data.
  - Jika sheet sudah ada, hanya sinkronisasi header baru di kolom paling kanan.
  - Mengisi 10 menu otentik Pempek Ayuk Umi (Kapal Selam Besar, Lenjer Besar, Pempek Adaan, Pempek Kulit Crispy, Pempek Pistel, Paket Hampers Palembang 1 Kg, Paket Frozen Vacuum Luar Kota, Tekwan Kering Palembang, Model Ikan Tenggiri, Botol Cuko Kental 500ml) + 2 pesanan simulasi **hanya jika sheet masih kosong**.
- **Anti-Lag & Integritas Data:**
  - Semua baca data menggunakan `getDisplayValues()` + pemetaan kolom berbasis indeks (`COL_MENU`, `COL_ORDER`, `COL_CONFIG`).
  - Semua tulis data diakhiri `SpreadsheetApp.flush()`.
  - Server-Side Pagination (`limit`, `offset`) & Backend Filtering (batch di memori) pada katalog & pesanan.
  - Client-Side In-Memory Caching + Cache Invalidation otomatis saat mutasi data.
  - No WA disimpan dengan awalan apostrof (`'`) atau format teks agar angka `0` di depan tidak hilang.
- **Keamanan Frontend:**
  - Tidak ada Nested Template Literals (wajib string concatenation klasik `+` dan kutip tunggal/ganda).
  - Event binding aman memakai `data-id` / event delegation (bukan menyisipkan string mentah ke `onclick`).
  - Semua form memakai `onsubmit="event.preventDefault();"` + failure handler anti-button deadlock + custom toast/modal (tanpa `alert()` / `confirm()`).

## 7. Rencana Antarmuka (UI/UX — Zettbos Dark Glassmorphism Theme)
- **Palet Warna:** Background utama `#0b0f19`, permukaan kartu/modal/drawer Glassmorphism `#151b26` (`backdrop-filter: blur(14px)`), aksen Neon Green `#00ffaa`, border halus `rgba(255,255,255,0.08)`.
- **Ikonografi:** Ikon SVG vektor minimalis yang seragam di seluruh navigasi, kartu, dan tombol aksi.
- **Komponen Utama:**
  - **Sticky Navbar:** Brand logo, tab navigasi utama (`Menu`, `Lacak Pesanan`, `Admin`), tombol keranjang dengan badge counter.
  - **Hero Banner:** Highlight produk unggulan Pempek Ayuk Umi + CTA cepat ke katalog & paket hampers.
  - **Category Pills & Realtime Search:** Semua Menu, Pempek Satuan, Paket Hampers/Keluarga, Frozen Vacuum Luar Kota, Cuko & Tambahan.
  - **Responsive Product Grid (2–4 Kolom):** Kartu produk dengan foto, badge promo, harga, stok, dan tombol Pilih Varian / Tambah.
  - **Variant Selector Modal:** Pilih penyajian (`Goreng Matang` / `Frozen Vacuum`), Level Cuko (`Cuko Pedas Mantap` / `Cuko Sedang` / `Cuko Manis`), kuantitas, dan catatan per item.
  - **Floating Sticky Bottom Cart Bar (Mobile-Friendly) & Slide-Over Cart Drawer:** Ringkasan item, kontrol `+/-`, subtotal otomatis, tombol lanjut checkout.
  - **Checkout Modal & Nota Digital:** Form checkout lengkap + kalkulasi ongkir otomatis -> layar Nota Digital dengan tombol **Salin No Order**, **Cetak / Simpan Struk**, dan **Kirim ke WhatsApp Admin**.
  - **Halaman Lacak Pesanan:** Input Nomor Order / No WA -> menampilkan progress stepper 4 tahap (`Menunggu Konfirmasi` -> `Sedang Dipacking/Digoreng` -> `Dikirim` -> `Selesai`).
  - **Panel Admin & Dapur:** Login PIN, 3 kartu metrik (Grid 3 kolom), manajemen pesanan (search, filter status, 1-click status update, lazy load), dan manajemen menu (tambah/edit/toggle stok).

## 8. Kriteria Pengujian (Checklist Verifikasi)
- [ ] Jalankan `setupDatabase()` di `setup.gs` 2 kali berturut-turut: sheet `MenuPempek`, `Orders`, `StoreConfig` terbentuk rapi, data awal terisi pada run pertama, dan tidak terduplikasi/terhapus pada run kedua.
- [ ] Storefront menampilkan katalog, filter kategori, dan pencarian berfungsi mulus.
- [ ] Pilih varian & level cuko -> masuk keranjang secara instan -> checkout menghasilkan `ORD-YYYYMMDD-0001` di sheet `Orders`.
- [ ] Nota digital menampilkan nomor order, tombol Salin, Cetak Struk, dan link WhatsApp Admin bekerja benar.
- [ ] Tab Lacak Pesanan menampilkan status terbaru sesuai data di sheet `Orders`.
- [ ] Login Admin dengan PIN `123456` berhasil, ubah status pesanan & edit stok menu langsung tersimpan ke Google Sheets.

---

# ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)

- **Status Arsitektur & Lingkungan Aktif:** Full-Stack Next.js 16 (App Router + Tailwind CSS) + Neon PostgreSQL Singapore (`pempek-ayuk-umi-db`, `aws-ap-southeast-1`) + Drizzle ORM + GitHub (`pempekayukumi`) + Vercel Production (`https://pempekayukumi.vercel.app`). File GAS lama diarsipkan di `gas-archive/`.
- **Skema Tabel PostgreSQL Aktif (`src/db/schema.ts`):** `menu_pempek`, `orders`, `store_config`, `gallery_photos`, `admin_users`.
- **Logika Bisnis & Formula Hitung Aktif:**
  - `Total_Bayar = Subtotal + Ongkir` (tarif ongkir diambil dinamis dari `store_config`, harga menu divalidasi ulang di backend `/api/orders`).
  - `Order_ID`: `ORD-YYYYMMDD-XXXX` (reset harian zona waktu `Asia/Jakarta`, `MAX + 1`).
  - `Menu_ID`: `MNU-XXXX` (`MAX + 1`).
  - Auto-migrate saat build: `drizzle-kit push --force && next build`.
- **Log Pembaruan Resmi:**
  - `v2.6 (Aktif)`: Ditambahkan **CMS Pilihan Level Cuko Dinamis** (`store_config` key `CUKO_OPTIONS`) di Panel Admin tab *Tema & Pengaturan* (Preset cepat 2 Jenis / 3 Jenis, edit nama, tambah jenis baru, hapus, dan grid tombol adaptif 1/2/3 kolom di Modal Pemesanan Customer + SSR).
  - `v2.5`: Upgrade keamanan Panel Admin ke **Email + Password** di tabel `admin_users` (hash `crypto.scrypt` + salt 16-byte) dengan **Signed `HttpOnly` Session Cookie** (`pempek_admin_session`, HMAC-SHA256, 7 hari) + form ganti Email & Password di Admin.
  - `v2.4`: Perbaikan **Zero-Flash SSR Theme** (`force-dynamic` + `initialConfig` SSR), No WA Admin `082167647586` (`6282167647586`), Rekening `Bank BCA 5510426781 a.n. Septia Julita`.
  - `v2.3`: Seluruh foto katalog diganti dengan **7 foto asli Pempek Ayuk Ummi** (`public/images/products/`), seksi **Galeri Pempek Ayuk Ummi + Lightbox** berbasis `gallery_photos`, dan **CMS Produk & CMS Galeri lengkap** (upload foto langsung dari HP/Laptop).
  - `v2.2`: Identitas brand **Pempek Ayuk Ummi — Jl. Perumahan Duta Asri Palem 9 blok c8 no 8 Tangerang Indonesia**, tema **Natal & Tahun Baru Merah-Putih + Animasi Salju**, **Idul Fitri + Animasi Bulan & Bintang**, serta **Kustomisasi Warna Tema Bebas** di Admin.

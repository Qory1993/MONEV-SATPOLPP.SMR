# Aplikasi E-MONEV SATPOL PP SMR

Sistem Monitoring & Evaluasi Kinerja Terpusat untuk **Subbagian Program — Satuan Polisi Pamong Praja Kota Samarinda**, disusun berdasarkan **PRD v1.0 (14 Desember 2026)**.

## Arsitektur
- **Frontend (100% di GitHub Pages)**: `index.html`, `assets/`, `css/`, `js/` — dibangun dengan HTML, CSS/Tailwind, JavaScript, Chart.js, dan SheetJS.
- **Backend API (Google Apps Script)**: `gas/Code.gs` + `gas/appsscript.json` — mengelola 20 sheet di Google Sheets, penyimpanan bukti dukung privat di Google Drive, sesi login, RBAC backend, serta `Audit Log`.

---

## Panduan Instalasi (Frontend Sepenuhnya di GitHub Pages)

### Langkah 1 — Deploy Backend Google Apps Script (Sekali Saja)
1. Buka [https://script.google.com](https://script.google.com) dan buat proyek baru.
2. Salin isi `gas/Code.gs` dan `gas/appsscript.json` ke proyek Apps Script tersebut.
3. Klik **Deploy → New deployment → Web app**:
   - **Execute as**: `Me`
   - **Who has access**: `Anyone` *(validasi login & hak akses tetap dijalankan di backend `Code.gs`)*.
4. Salin **Web app URL** yang berakhiran `/exec`.

### Langkah 2 — Pasang URL Backend ke Frontend (`js/config.js`)
Agar seluruh pengguna (Subbag Program, PJ, Operator, Pimpinan) yang membuka link GitHub Pages **otomatis terhubung** tanpa perlu mengisi URL satu per satu:
1. Buka file `js/config.js`.
2. Isi properti `DEFAULT_GAS_URL` dengan URL `/exec` dari Langkah 1:
   ```js
   DEFAULT_GAS_URL: 'https://script.google.com/macros/s/KODE_DEPLOYMENT_ANDA/exec',
   ```
3. Simpan perubahan tersebut.

### Langkah 3 — Publikasikan Frontend ke GitHub Pages
1. Buat repositori baru di GitHub (misalnya `e-monev-satpolpp-smr`). *(Disarankan repositori publik untuk GitHub Pages gratis; tidak ada rahasia atau ID Spreadsheet yang ditanam di frontend).*
2. Unggah seluruh isi folder `e-monev-satpolpp` ke repositori (termasuk folder `.github/workflows/deploy-pages.yml` dan `.nojekyll`).
   - Jika belum memasang `git` di komputer, Anda dapat mengunggah langsung lewat browser di halaman repositori GitHub: **Add file → Upload files**, lalu seret seluruh isi folder `e-monev-satpolpp`.
3. Di repositori GitHub, buka **Settings → Pages**:
   - Pada bagian **Build and deployment → Source**, pilih **GitHub Actions** (otomatis memakai `.github/workflows/deploy-pages.yml` yang hanya memublikasikan `index.html`, `.nojekyll`, `assets/`, `css/`, dan `js/` — folder `gas/` tidak ikut dipublikasikan ke web publik).
4. Setelah workflow selesai, buka URL GitHub Pages Anda (`https://<username>.github.io/<nama-repo>/`).

### Langkah 4 — Login Awal & Pengaturan
- Akun bawaan pada backend GAS:
  - `admin` / `admin123` (Admin Sistem)
  - `subbag` / `subbag123` (Subbagian Program)
- Segera ubah kata sandi bawaan di menu **Manajemen Akun** setelah login pertama kali.

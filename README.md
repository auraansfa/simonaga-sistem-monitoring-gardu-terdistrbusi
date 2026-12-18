SIMONAGA — Sistem Monitoring Gardu Distribusi

Aplikasi web untuk memantau dan merekap data gardu distribusi listrik: data gardu, trafo, kubikel, pengukuran beban siang/malam, serta laporan rekap tahunan yang bisa diexport ke Excel. Dibangun sebagai project PKL di lingkungan PLN ULP Leuwiliang.

> Semua data pada repository ini adalah data contoh/dummy.


Fitur Utama

- Login berbasis role (Admin, Supervisor, Petugas) dengan JWT dan password ter-hash (bcrypt)
- Dashboard monitoring berisi ringkasan, grafik (Chart.js), dan aktivitas terbaru
- Info Gardu & Data Trafo — data gardu, kapasitas trafo, lokasi (koordinat / Google Maps), status operasional, dan riwayat mutasi trafo
- Input data — data gardu, beban siang/malam per jurusan (arus R/S/T/N dan tegangan), serta analisa kapasitas trafo
- Pengukuran siang dan malam per gardu (tegangan fasa-fasa, fasa-tanah, tap, tahanan N, arus ground, NH fuse)
- Rekap laporan per tahun: rekap semester per penyulang, rekap gardu (konstruksi), rekap trafo (10 kelas kapasitas, 25–630 kVA), rekap kubikel, gardu LWL, dan rekap laporan gabungan
- Export Excel multi-sheet (ExcelJS) dengan format tabel dan total otomatis
- Manajemen pengguna & profil — tambah/hapus user (Admin), edit profil, ganti password
- Activity log untuk jejak aktivitas pengguna
- Tampilan responsif untuk desktop dan HP, dengan dark mode


Tech Stack

| Bagian | Teknologi 
| Frontend | JavaScript modular (ES Modules), Vite, Tailwind CSS, Chart.js, Lucide Icons |
| Frontend (prototype) | React 19, TypeScript, React Router |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| ORM | Prisma |
| Auth | JWT, bcryptjs |
| Export | ExcelJS |

Struktur Project

```
simonaga-pln-web/
├── backend/
│   ├── index.js              # entry point server Express
│   ├── prisma/
│   │   ├── schema.prisma     # skema database
│   │   └── migrations/       # riwayat migrasi
│   ├── src/
│   │   ├── config/           # env, logger, prisma client
│   │   ├── middleware/       # authenticate, authorize, errorHandler
│   │   ├── modules/          # gardu, trafo, kubikel, pengukuran, auth, user, dll.
│   │   ├── routes/
│   │   └── utils/            # createCrudModule, activityLogger, ApiError, catchAsync
│   ├── seed-admin.js         # membuat akun admin awal
│   ├── seed-users.js         # membuat akun contoh petugas & supervisor
│   ├── seed.js               # import data contoh (data.mjs) ke database
│   └── hapus-semua-user.js   # utilitas reset tabel user
└── frontend/
    ├── index.html            # aplikasi utama (Dashboard, Info Gardu, Input Data, Laporan)
    ├── index2login.html      # halaman login
    ├── index3setting.html    # halaman pengaturan & profil
    ├── js/                   # dashboard, info-gardu, master-gardu, laporan, api, helpers
    ├── src/                  # prototype React + TypeScript
    ├── style.css
    └── vite.config.ts        # proxy /api -> http://localhost:5000
```

Cara Menjalankan

Prasyarat

- Node.js 18 atau lebih baru
- PostgreSQL

1. Clone repository

```bash
git clone https://github.com/auraansfa/simonaga-pln-web.git
cd simonaga-pln-web
```

2. Backend

```bash
cd backend
npm install
cp .env.example .env        # Windows (CMD): copy .env.example .env
```

Isi file `.env`:

| Variabel | Keterangan |
| --- | --- |
| `DATABASE_URL` | Connection string PostgreSQL |
| `JWT_SECRET` | Kunci rahasia untuk menandatangani token JWT |
| `PORT` | (Opsional) port backend, default `5000` |

Siapkan database dan data awal:

```bash
npx prisma migrate deploy
npx prisma generate
node seed-admin.js          # akun admin
node seed-users.js          # (opsional) akun petugas & supervisor contoh
node seed.js                # (opsional) data gardu contoh
```

Kredensial awal ada di dalam file seed masing-masing. **Segera ganti password setelah login pertama**, dan jangan pakai kredensial bawaan di lingkungan produksi.

Jalankan server:

```bash
npm run dev                 # http://localhost:5000
```

3. Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Buka `http://localhost:5173/index2login.html` untuk login. Request ke `/api` otomatis diteruskan ke backend lewat proxy Vite.

Ringkasan API

Semua endpoint berawalan `/api`. Endpoint yang dilindungi memakai header `Authorization: Bearer <token>`.

| Endpoint | Fungsi |
| --- | --- |
| `/auth` | Login, profil (`/me`, `/profile`), ganti password, kelola user (Admin) |
| `/gardu` | CRUD data gardu |
| `/beban-gardu` | Beban gardu siang/malam per jurusan dan tegangan |
| `/pengukuran`, `/pengukuran-siang`, `/pengukuran-malam` | Data pengukuran |
| `/trafo` | Data trafo dan mutasi |
| `/kubikel` | Data kubikel |
| `/rekap-semester` | Rekap semester per penyulang |
| `/gardu-rekap`, `/trafo-rekap`, `/gardu-lwl-rekap` | Rekap konstruksi, kapasitas trafo, dan gardu LWL |
| `/rekap-laporan-gabungan` | Rekap laporan gabungan |
| `/activity-log` | Jejak aktivitas pengguna |

Skema Database

Tabel utama (PostgreSQL, dikelola Prisma): `user`, `gardu`, `gardu_beban_jurusan`, `gardu_beban_tegangan`, `pengukuran`, `pengukuran_siang`, `pengukuran_malam`, `pengukuran_bulanan`, `rekap_semester_penyulang`, `gardu_rekap_konstruksi`, `trafo_rekap_kapasitas`, `kubikel_rekap`, `gardu_lwl_rekap`, `rekap_laporan_gabungan`, dan `activity_log`.

Masalah yang Diselesaikan

1. Petugas ,admin dan superpasor jadi lebih ganmpang dengan adanya web simona
2. Dengan adanya ini mempercepat pekerjaan ketiganya
3. Lebih di mudah dalam membuat input dan laporanya dengan adanya web simonaga

 Pengembangan Selanjutnya

- Menambahkan proteksi autentikasi dan role pada endpoint rekap
- Melengkapi halaman React + TypeScript di folder `frontend/src` dan memigrasikan UI utama ke sana
- Menambahkan pengujian otomatis
- Mengganti library CDN di `index.html` dengan paket npm agar bisa di-bundle oleh Vite

Yang Dipelajari

- Merancang arsitektur backend berlapis dan membuat abstraksi CRUD yang dapat dipakai ulang
- Migrasi skema database tanpa merusak aplikasi yang berjalan
- Menghubungkan frontend statis ke REST API dan menjaga konsistensi data
- Membuat laporan dan export Excel dari data relasional

Author
Aura Nursyafa

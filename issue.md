# 🏓 Pingpong Tournament Management

## Deskripsi

Aplikasi web untuk mengelola turnamen pingpong (tenis meja) secara lengkap. Setiap pengguna dapat membuat turnamen sendiri, mengundang peserta, mengatur bracket pertandingan, mencatat skor, dan melihat hasil akhir turnamen. Aplikasi ini dirancang untuk memudahkan penyelenggara turnamen skala kecil hingga menengah.

---

## Fitur Utama

### 1. 🔐 Autentikasi & Manajemen User
- Registrasi dan login user
- Profil user (nama, avatar, statistik)
- Role: **Organizer** (pembuat turnamen) dan **Player** (peserta)
- Satu user bisa menjadi Organizer di satu turnamen dan Player di turnamen lain

### 2. 🏆 Manajemen Turnamen
- **Buat Turnamen** — Organizer dapat membuat turnamen baru dengan detail:
  - Nama turnamen
  - Deskripsi
  - Tanggal mulai & selesai
  - Lokasi (venue)
  - Batas maksimal peserta
  - Format turnamen (Single Elimination, Double Elimination, Round Robin, Group Stage + Knockout)
  - Kategori (Tunggal Putra, Tunggal Putri, Ganda Putra, Ganda Putri, Ganda Campuran)
  - Status turnamen (Draft, Pendaftaran Dibuka, Sedang Berlangsung, Selesai, Dibatalkan)
- **Edit & Hapus Turnamen** — Organizer memiliki kontrol penuh atas turnamennya
- **Publikasi Turnamen** — Ubah status dari Draft ke Pendaftaran Dibuka

### 3. 📋 Manajemen Peserta
- Pendaftaran peserta ke turnamen (self-register atau diundang Organizer)
- Daftar peserta yang terdaftar
- Persetujuan/penolakan pendaftaran oleh Organizer
- Seeding peserta (penentuan unggulan)
- Check-in peserta pada hari pertandingan

### 4. 📊 Bracket & Penjadwalan
- **Generate Bracket** otomatis berdasarkan format turnamen:
  - Single Elimination: bracket langsung gugur
  - Double Elimination: bracket Winner & Loser
  - Round Robin: setiap peserta bertanding melawan semua peserta lain
  - Group Stage + Knockout: fase grup dilanjutkan fase eliminasi
- **Penjadwalan pertandingan** — meja, waktu, dan nomor pertandingan
- **Visualisasi bracket** interaktif dan real-time

### 5. 🎯 Pencatatan Skor & Hasil
- Input skor per set (best of 3, best of 5, best of 7)
- Update skor secara real-time
- Penentuan pemenang otomatis berdasarkan skor
- Riwayat pertandingan lengkap (head-to-head)
- Validasi skor sesuai aturan pingpong (minimal 11 poin, selisih 2)

### 6. 📈 Statistik & Leaderboard
- Statistik per pemain (win rate, total pertandingan, poin rata-rata)
- Statistik per turnamen (top scorer, pertandingan terlama, dsb.)
- Leaderboard/klasemen turnamen
- Riwayat turnamen yang pernah diikuti

### 7. 🖥️ Dashboard
- **Dashboard Organizer**: ringkasan turnamen yang dikelola, pertandingan aktif, jumlah peserta
- **Dashboard Player**: turnamen yang diikuti, jadwal pertandingan berikutnya, statistik pribadi
- **Dashboard Publik**: daftar turnamen terbuka, hasil turnamen terbaru

---

## Struktur Data (Entity)

### User
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| email | String | Unique, untuk login |
| password | String | Hashed |
| name | String | Nama lengkap |
| avatar_url | String | URL foto profil |
| phone | String | Nomor telepon (opsional) |
| created_at | Timestamp | Waktu registrasi |

### Tournament
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| organizer_id | UUID | FK → User |
| name | String | Nama turnamen |
| description | Text | Deskripsi turnamen |
| venue | String | Lokasi |
| start_date | Date | Tanggal mulai |
| end_date | Date | Tanggal selesai |
| max_participants | Integer | Batas peserta |
| format | Enum | single_elim / double_elim / round_robin / group_knockout |
| category | Enum | singles_male / singles_female / doubles_male / doubles_female / doubles_mixed |
| status | Enum | draft / registration_open / ongoing / completed / cancelled |
| created_at | Timestamp | Waktu dibuat |
| updated_at | Timestamp | Waktu terakhir diubah |

### Participant
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| tournament_id | UUID | FK → Tournament |
| user_id | UUID | FK → User |
| seed | Integer | Urutan unggulan (nullable) |
| status | Enum | pending / approved / rejected / checked_in / withdrawn |
| registered_at | Timestamp | Waktu mendaftar |

### Match
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| tournament_id | UUID | FK → Tournament |
| round | Integer | Babak ke-berapa |
| match_number | Integer | Nomor pertandingan |
| player1_id | UUID | FK → Participant |
| player2_id | UUID | FK → Participant |
| winner_id | UUID | FK → Participant (nullable) |
| table_number | Integer | Nomor meja (nullable) |
| scheduled_at | Timestamp | Jadwal pertandingan (nullable) |
| status | Enum | scheduled / in_progress / completed / walkover / bye |
| bracket_position | String | Posisi di bracket (e.g., "W-R1-M1", "L-R2-M3") |
| created_at | Timestamp | Waktu dibuat |

### MatchSet (Skor per Set)
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| match_id | UUID | FK → Match |
| set_number | Integer | Nomor set (1, 2, 3, ...) |
| player1_score | Integer | Skor pemain 1 |
| player2_score | Integer | Skor pemain 2 |

### Group (untuk format Group Stage)
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| tournament_id | UUID | FK → Tournament |
| name | String | Nama grup (A, B, C, ...) |

### GroupStanding
| Field | Type | Keterangan |
|-------|------|------------|
| id | UUID | Primary key |
| group_id | UUID | FK → Group |
| participant_id | UUID | FK → Participant |
| matches_played | Integer | Jumlah pertandingan |
| wins | Integer | Menang |
| losses | Integer | Kalah |
| sets_won | Integer | Set dimenangkan |
| sets_lost | Integer | Set dikalahkan |
| points_won | Integer | Poin dimenangkan |
| points_lost | Integer | Poin dikalahkan |
| rank | Integer | Peringkat dalam grup |

---

## Halaman / Route

| Route | Halaman | Akses |
|-------|---------|-------|
| `/` | Landing page + daftar turnamen publik | Publik |
| `/login` | Login | Publik |
| `/register` | Registrasi | Publik |
| `/dashboard` | Dashboard user (Organizer/Player) | Login |
| `/tournaments/create` | Buat turnamen baru | Login |
| `/tournaments/:id` | Detail turnamen (info, peserta, bracket) | Publik |
| `/tournaments/:id/manage` | Kelola turnamen (edit, peserta, skor) | Organizer |
| `/tournaments/:id/bracket` | Visualisasi bracket full-screen | Publik |
| `/tournaments/:id/matches/:matchId` | Detail pertandingan + input skor | Organizer |
| `/profile` | Profil & statistik user | Login |
| `/profile/:userId` | Profil publik pemain lain | Publik |

---

## Tech Stack (Rencana)

| Layer | Teknologi |
|-------|-----------|
| Frontend | HTML + CSS + JavaScript (Vanilla) |
| Styling | CSS Modern (Glassmorphism, Gradients, Dark Mode) |
| Data Storage | LocalStorage / IndexedDB (MVP tanpa backend) |
| Font | Google Fonts (Inter / Outfit) |
| Icons | Lucide Icons atau SVG custom |

> [!NOTE]
> Untuk MVP (Minimum Viable Product), aplikasi akan berjalan sepenuhnya di sisi client menggunakan LocalStorage sebagai penyimpanan data. Backend/database bisa ditambahkan di iterasi selanjutnya.

---

## Milestone Pengembangan

### 🔹 Phase 1 — Foundation (MVP Core)
- [ ] Setup project structure (HTML, CSS, JS)
- [ ] Desain system (color palette, typography, spacing, components)
- [ ] Landing page dengan daftar turnamen
- [ ] Sistem autentikasi sederhana (LocalStorage)
- [ ] Form buat turnamen baru
- [ ] Halaman detail turnamen

### 🔹 Phase 2 — Tournament Flow
- [ ] Manajemen peserta (daftar, approve, seeding)
- [ ] Generate bracket Single Elimination
- [ ] Visualisasi bracket interaktif
- [ ] Input skor pertandingan
- [ ] Penentuan pemenang otomatis

### 🔹 Phase 3 — Advanced Features
- [ ] Format Round Robin + klasemen grup
- [ ] Format Double Elimination
- [ ] Format Group Stage + Knockout
- [ ] Statistik pemain & leaderboard
- [ ] Dashboard Organizer & Player

### 🔹 Phase 4 — Polish & Enhancement
- [ ] Responsive design (mobile-friendly)
- [ ] Dark mode toggle
- [ ] Animasi & micro-interactions
- [ ] Notifikasi jadwal pertandingan
- [ ] Export hasil turnamen (PDF/CSV)
- [ ] Share turnamen via link

---

## Prioritas untuk Iterasi Pertama

1. ✅ User bisa registrasi dan login
2. ✅ User bisa membuat turnamen baru
3. ✅ User bisa mengelola peserta turnamen
4. ✅ Sistem bisa generate bracket Single Elimination
5. ✅ User bisa mencatat skor dan melihat pemenang
6. ✅ Tampilan yang modern dan menarik

---

## Catatan Desain

- Gunakan **dark mode** sebagai tema utama dengan aksen warna neon/vibrant
- Implementasi **glassmorphism** untuk card dan modal
- Animasi smooth pada transisi halaman dan update bracket
- Typography modern menggunakan **Inter** atau **Outfit**
- Bracket harus bisa di-zoom dan di-scroll pada layar kecil
- Responsive dan mobile-friendly sebagai prioritas

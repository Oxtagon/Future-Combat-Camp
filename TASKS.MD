# TASKS: Camp Management System (FCC)

> Urutan kerja ringkas. Requirement di `PRD.md`, aturan di `AGENTS.md`, keputusan di `docs/DECISIONS.md`.

**Status 2026-12-24:** Fase 0–10 selesai (Fase 10 dikerjakan lebih dulu atas permintaan user, QD91); Fase 8 selesai 2026-12-23; Fase 9 selesai 2026-12-24 (QD98, QD99). Seluruh halaman `/user` yang menjadi cakupan Fase 9 (Beranda, Jadwal, Absensi, Perpanjangan, Private Training, Riwayat, Notifikasi, Profil, Logout) sudah tersambung API/Neon dan mock dihapus; `/user/materi` tetap di luar cakupan karena kurikulum tidak ada di PRD/skema. Data publik dan dashboard membaca/menulis Neon lewat API; auth Admin/Super Admin/Member memakai Better Auth; Fase 15 uji akhir belum dikerjakan.

**Update 2027-01-02:** fitur Absensi Coach & Pembayaran Fee Coach dipecah menjadi Fase 11–14 (skema/auth/pengaturan, API absensi & fee, halaman coach + login, dashboard Pelatih). Pengujian akhir dipindah ke Fase 15. Keputusan ada di `docs/DECISIONS.md` QD151–QD158.

**Aturan kerja singkat:**

- Satu fase per sesi, berurutan; jangan lompat fase.
- Tanya dulu pertanyaan yang belum dijawab di `docs/DECISIONS.md`, tunggu jawaban, lalu catat.
- Tandai `[~]` saat dikerjakan dan `[x]` setelah Cek akhir + Cek jalur terbukti.
- Jangan menambah field, aturan, tarif, atau fitur di luar `PRD.md`; jangan menaruh secret di kode.

## Selesai (Fase 0–10)

| Fase | Hasil |
| --- | --- |
| 0–2 | Setup project; halaman publik, Visit, Absen, Login, dan profil Member (mock) |
| 3–5 | Layout Admin dan dashboard, Member, Kelas, Verifikasi, Keuangan, Pengaturan (mock) |
| 6 | Prisma 7 + Neon, skema `PRD.md` bagian 7, migrasi awal, seed kelas Boxing/Muay Thai + Super Admin, audit log dasar, auth kustom sementara (akan diganti Better Auth di Fase 8). Test 15 lulus, build lulus. |
| 7 | Field Visit dilengkapi (kelas, tanggal lahir, jenis kelamin); API/akses data Neon untuk seluruh entitas `PRD.md` bagian 7; validasi server, persetujuan idempoten, kuota aman permintaan bersamaan, QR acak 15 menit sekali pakai; halaman pendaftaran, status pendaftaran, dan Visit memakai Neon; test 24 lulus, lint/typecheck/build lulus. |
| 8 | Better Auth + username plugin dengan adapter Prisma/Neon; satu tabel `User` untuk Admin/Super Admin/Member dilengkapi `Account`, `AuthSession`, `Verification`; akun lama dimigrasikan; login/logout semua role lewat Better Auth (email/username + password); guard halaman di `web/src/proxy.ts` dan guard API per role; cookie aman; auth kustom dihapus; test 31 lulus, lint/typecheck/build lulus. |
| 9 | Sinkronisasi halaman cakupan `/user` ke API/Neon: Beranda, Jadwal, Absensi/QR, Riwayat, Profil, Notifikasi, Logout, Perpanjangan, dan Private Training; mock dihapus dari halaman cakupan; state loading/kosong/error; aksi tulis tervalidasi server; test 39 lulus (termasuk isolasi data Member dan alur pengajuan), lint 0 error (1 warning lama `<img>`), typecheck/build lulus. |
| 10 | Semua halaman `/dashboard*` tersambung API/Neon (ringkasan KPI/grafik, Member, Kelas + koreksi absensi, Verifikasi QR + antrean pending, Keuangan + bukti pengeluaran, Admin & Pengaturan read-only); mock dashboard dihapus; state loading/kosong/error; test Fase 10 lulus (total 27 test), lint/typecheck/build lulus. |

Detail frontend dan desain: `docs/USER-PAGES.md`, `docs/design/`, `docs/DECISIONS.md`.

## Fase 7: Migrasi Data dan Backend ke Neon

**Tanya dulu:** Q5, Q8 (refund), Q11, Q15, Q16, Q19, Q20, QD1 — tanyakan yang relevan dengan item yang dikerjakan. Q6, Q7, Q10 sudah dijawab 2026-12-21.

- [x] Finalkan skema Prisma + migrasi dari nol + seed idempotent (kelas, Super Admin).
- [x] Buat akses data/API Neon untuk semua entitas `PRD.md` bagian 7: pendaftaran, Visit, QR, Member, akun, Membership, perpanjangan, Private Training, perubahan jadwal, notifikasi, kelas, sesi, absensi, transaksi, pengeluaran, audit log.
- [x] Validasi di server; transaksi dan persetujuan idempoten; kuota aman terhadap permintaan bersamaan; QR acak sekali pakai.
- [x] Halaman publik Fase 1–2 membaca/menulis Neon; hapus data mock terkait.
- [x] API hanya mengembalikan data sesuai role; Member hanya data sendiri.

**Cek akhir:**

- [x] Migrasi jalan dari nol dan seed idempotent.
- [x] Semua halaman publik memakai Neon; validasi server, idempotensi, dan kuota terbukti lewat test.
- [x] `npm test`, lint, typecheck, dan build lulus.

**Cek jalur:**

- [x] Tidak ada field/aturan/tarif di luar `PRD.md` atau jawaban user.
- [x] Belum mengganti auth kustom (Fase 8) dan belum mengerjakan sinkronisasi UI User/Dashboard (Fase 9–10).

## Fase 8: `proxy.ts` dan Better Auth (Admin & Member)

**Tanya dulu:** konfirmasi model akun Better Auth (satu user + role atau tabel Admin/Member terpisah), login email/username, dan konvensi file middleware pada Next.js 16. Sudah dijawab 2026-12-22 (QD96).

- [x] Pasang Better Auth + adapter Prisma/Neon; buat skema/tabel auth dan migrasikan akun Admin, Super Admin, dan Member.
- [x] Login/logout Admin, Super Admin, dan Member memakai Better Auth (email/username + password); hapus auth kustom dan fallback mock.
- [x] Pasang guard di `web/src/proxy.ts` (konvensi Next.js 16, QD96): `/dashboard*` hanya Admin/Super Admin, `/user*` hanya Member, redirect ke `/login/member`.
- [x] Guard endpoint API per role; route Super Admin hanya untuk Super Admin.
- [x] Test login/logout, password hash, cookie aman, dan penolakan role/sesi tidak valid.

**Cek akhir:**

- [x] Admin/Member login dan logout lewat Better Auth; tidak ada auth kustom/mock tersisa.
- [x] Route Admin tanpa login ditolak; Admin biasa ditolak di route Super Admin; Member ditolak di route Admin; Member hanya mengakses datanya sendiri.
- [x] Password tidak tersimpan plaintext dan tidak muncul di log.

**Cek jalur:**

- [x] Tidak ada bypass middleware/guard endpoint.
- [x] Tidak mengubah data halaman User/Dashboard di luar kebutuhan auth.

## Fase 9: Sinkronisasi Data Halaman User

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong dan relevan dengan halaman User.

- [x] Hubungkan semua halaman `/user` ke API/Neon: beranda, jadwal, absensi, perpanjangan, Private Training, riwayat, notifikasi, profil, logout.
- [x] Semua data diambil dari akun Member yang login; aksi menulis ke database dengan validasi server.
- [x] Hapus mock halaman User; sediakan state loading, kosong, dan error.
- [x] Test akses Member hanya data sendiri dan alur utama halaman User.

**Cek akhir:**

- [x] Tidak ada data mock di halaman `/user`; data tampil sesuai database dan akun login.
- [x] Aksi Member tersimpan ke Neon dan tidak bisa mengubah data Member lain.

**Cek jalur:**

- [x] Tidak mengerjakan ulang desain/halaman Admin.
- [x] Tidak menambah aturan atau status di luar `PRD.md`.

## Fase 10: Sinkronisasi Data Dashboard Admin

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong dan relevan dengan dashboard/keuangan (mis. Q15, QD1). Q11, Q15, Q16 sudah dijawab 2026-12-21; QD91–QD94 dicatat 2026-12-21.

- [x] Hubungkan semua halaman `/dashboard*` ke API/Neon: ringkasan, Member, Kelas, Verifikasi, Keuangan, Admin, Pengaturan.
- [x] KPI, grafik, filter, daftar, detail, dan aksi Admin memakai data nyata; transaksi terkonfirmasi saja yang masuk pemasukan.
- [x] Hapus seluruh data mock dashboard; sediakan state loading, kosong, dan error.
- [x] Tindakan Admin (verifikasi, pembayaran, perubahan jadwal, koreksi, pengeluaran) idempoten, tercatat di audit log, dan sesuai role.
- [x] Test total dashboard cocok dengan data mentah dan akses role.

**Cek akhir:**

- [x] Tidak ada data mock tersisa di kode produksi.
- [x] Semua angka dashboard berasal dari database; total per kelas/sumber cocok dengan data mentah.
- [x] Aksi ganda tidak membuat data/pemasukan ganda.

**Cek jalur:**

- [x] Tidak ada laporan/ekspor/fitur baru di luar `PRD.md` atau jawaban user.
- [x] Tidak ada jenis transaksi selain membership dan visit.

## Fase 11: Skema, Auth Role Coach & Pengaturan Coach

**Tanya dulu:** tidak ada; keputusan sudah dijawab user 2027-01-02 dan dicatat di `docs/DECISIONS.md` (QD151–QD158).

- [x] Skema & migrasi: tambah role `COACH` pada User + relasi `User.coachId` ke `Coach` (unik), `Coach.classId`, model `CoachAttendance`, `CoachPayout`, `CoachPayoutItem`, `CoachSetting`; constraint unik absensi coach per coach+sesi, satu Pending/Approved per sesi, dan item payout unik; migrasi dari nol tetap jalan.
- [x] Seed idempotent: isi kelas `Coach Boxing` → Boxing dan `Coach Muay Thai` → Muay Thai tanpa password; data coach/kelas yang sudah ada tidak ditimpa.
- [x] API Super Admin: baca/ubah pengaturan lokasi camp (lat/lng) & tarif per peserta per sesi (default 0); daftar/tambah/ubah/nonaktifkan coach beserta akun login role `COACH` (nama, email, username, password di-hash Better Auth, kelas, aktif). Endpoint menolak Admin biasa/Member/Coach.
- [x] Auth & guard: pemetaan akun role `COACH` di Better Auth/`accounts.ts`; login coach lewat halaman login yang sama diarahkan ke `/coach`; `proxy.ts` membatasi `/coach*` hanya role COACH; guard API coach hanya data sendiri.

**Cek akhir:**

- [x] Migrasi dari nol + seed berhasil; coach contoh punya kelas.
- [x] Super Admin dapat mengatur lokasi/tarif dan membuat akun coach; coach bisa login dan diarahkan ke `/coach`; role lain ditolak di endpoint pengaturan/akun coach.
- [x] `npm test`, lint, dan typecheck lulus.

**Cek jalur:**

- [x] Semua file yang diubah hanya untuk Fase 11; belum mengerjakan API absensi/fee (Fase 12) maupun UI coach/dashboard Pelatih (Fase 13–14).
- [x] Tidak ada field, aturan, status, atau tarif di luar `PRD.md` atau QD151–QD158.

## Fase 12: API Absensi Coach, Verifikasi & Pembayaran Fee

**Tanya dulu:** tidak ada; ikuti QD153–QD155.

- [ ] API Coach: daftar sesi kelasnya, absensi per sesi (validasi server jendela 60 menit sebelum sesi–selesai, radius ≤ 50 m haversine dari lokasi camp, kunci satu coach per sesi dalam transaksi, idempoten, status Pending), riwayat absensi + estimasi fee.
- [ ] API Admin/Super Admin: daftar absensi coach; verifikasi/tolak; override manual dengan alasan + audit log.
- [ ] Perhitungan fee: 60% × peserta APPROVED (member + visit, group dihitung `groupCount`, sesi reguler termasuk sesi pengganti `SCHEDULED`, kecuali LIBUR/dibatalkan/Private Training) × tarif per peserta; snapshot peserta/tarif/fee saat verifikasi; koreksi peserta sebelum dibayar menghitung ulang; setelah dibayar terkunci; tarif belum diatur → fee 0 + flag peringatan.
- [ ] Pembayaran: rekap per coach/bulan; tandai dibayar per sesi dan bulk per rekap bulanan; catat Expense kategori `Pelatih` secara idempoten; item payout unik mencegah bayar ganda.
- [ ] Test: fee 60% (member + visit/group, tarif 0, pembulatan), batas radius 50 m, jendela waktu, kunci satu coach per sesi pada permintaan bersamaan, idempotensi absen & pembayaran, Expense tidak ganda, isolasi role COACH/Admin/Super Admin.

**Cek akhir:**

- [ ] BR-14..BR-18 terbukti lewat test.
- [ ] Endpoint absensi coach, verifikasi/override, rekap fee, dan payout berjalan dengan validasi server.
- [ ] `npm test`, lint, typecheck, dan build lulus.

**Cek jalur:**

- [ ] Semua file yang diubah hanya untuk Fase 12; belum mengerjakan UI coach (Fase 13) atau UI dashboard Pelatih (Fase 14).
- [ ] Tidak ada field, aturan, status, atau tarif di luar `PRD.md` atau QD151–QD158.

## Fase 13: Halaman Login Admin & Area Coach (Tema User)

**Tanya dulu:** tidak ada; ikuti QD152, QD156.

- [ ] Halaman `/login`: tambah tombol `Login Admin` di tengah antara `Lanjut sebagai Member` dan `Lanjut sebagai Visitor`, diarahkan ke `/login/member`.
- [ ] Shell coach memakai tema yang sama dengan area `/user` (`UserPageShell`, latar Heatwave, kartu glass, panel putih membulat, tipografi/warna, dock bawah) dengan 4 tab: Beranda `/coach`, Jadwal `/coach/jadwal`, Riwayat `/coach/riwayat`, Profil `/coach/profil`; guard role COACH dan redirect coach.
- [ ] Beranda coach: sesi hari ini/mendatang, tombol Absen dengan geolocation (info jarak, error izin/lokasi, tombol nonaktif di luar radius/waktu), status Pending/Approved/Rejected, estimasi fee, peringatan `Tarif belum diatur`, state loading/kosong/error.
- [ ] Jadwal coach: jadwal sesi kelas coach bertema user (kalender/list), detail sesi + status absensi/lock.
- [ ] Riwayat coach: riwayat absensi dan fee per sesi/bulan (belum dibayar/sudah dibayar).
- [ ] Profil coach: data akun coach + tombol Keluar.
- [ ] QA browser desktop, tablet, ponsel untuk tampilan dan alur absen.

**Cek akhir:**

- [ ] AC-17 bagian halaman coach, AC-18 bagian UI, dan AC-20 terbukti (tema sama dengan `/user`, tombol Login Admin di tengah).
- [ ] Coach tidak bisa membuka halaman admin/member; role lain tidak bisa membuka `/coach*`.
- [ ] `npm test`, lint, typecheck, dan build lulus.

**Cek jalur:**

- [ ] Semua file yang diubah hanya untuk Fase 13; belum mengerjakan UI dashboard Pelatih (Fase 14).
- [ ] Tidak ada field, aturan, status, atau tarif di luar `PRD.md` atau QD151–QD158.

## Fase 14: Menu Pelatih di Dashboard

**Tanya dulu:** tidak ada; ikuti QD154–QD155.

- [ ] Menu sidebar `Pelatih` untuk Admin & Super Admin (halaman `/dashboard/pelatih`) dengan guard halaman; pengaturan akun/lokasi/tarif hanya tampil untuk Super Admin.
- [ ] Section Pengaturan (Super Admin): lokasi camp (ambil lokasi saat ini atau isi lat/lng) dan tarif per peserta per sesi; simpan dengan validasi server.
- [ ] Section Coach (Super Admin): daftar coach, tambah coach + akun, ubah data, aktif/nonaktif, kelas.
- [ ] Section Absensi Coach (Admin/Super Admin): daftar absensi Pending/riwayat, detail waktu/lokasi/jarak/akurasi, aksi Setujui/Tolak, Override manual dengan alasan.
- [ ] Section Rekap Fee & Pembayaran (Admin/Super Admin): rekap per coach/bulan, detail peserta APPROVED, tarif, fee 60%; tombol Tandai dibayar per sesi dan per rekap bulanan; riwayat pembayaran; peringatan `Tarif belum diatur`; state loading/kosong/error.
- [ ] QA browser desktop, tablet, ponsel.

**Cek akhir:**

- [ ] AC-17 (pengelolaan Super Admin), AC-19 (rekap & pembayaran), dan bagian dashboard AC-18 terbukti.
- [ ] Admin biasa tidak bisa mengubah pengaturan/akun coach; role Member/Coach ditolak di halaman dan endpoint Pelatih.
- [ ] `npm test`, lint, typecheck, dan build lulus.

**Cek jalur:**

- [ ] Semua file yang diubah hanya untuk Fase 14; tidak mengubah alur member/visit/keuangan di luar menu Pelatih dan kategori pengeluaran `Pelatih`.
- [ ] Tidak ada field, aturan, status, atau tarif di luar `PRD.md` atau QD151–QD158.

## Fase 15: Pengujian Akhir

**Tanya dulu:** tidak ada.

- [ ] Test alur: daftar/Buat Member → aktivasi → absen/Visit → verifikasi → perpanjangan/Private Training → perubahan jadwal/notifikasi → absen coach (radius) → verifikasi → fee → bayar.
- [ ] Test akses semua role (Member, Admin, Super Admin, Coach) di route halaman dan endpoint API.
- [ ] Test kuota bersamaan, idempotensi, dan cashflow (termasuk pembayaran fee coach/Expense Pelatih).
- [ ] Bandingkan tampilan dengan `docs/design/` dan tema user untuk area coach di desktop, tablet, dan ponsel.
- [ ] Jalankan lint, typecheck, test, build; pastikan tidak ada secret di repo.

**Cek akhir:**

- [ ] Setiap AC-01 sampai AC-20 punya test atau bukti tertulis.
- [ ] Semua test lulus dan hasilnya dilaporkan apa adanya.

**Cek jalur:**

- [ ] Test merujuk BR/AC di `PRD.md`; tidak ada fitur baru saat menulis test.

## Catatan Teknis

- Stack: Next.js 16.4.6, React 19.3, TypeScript, Tailwind CSS 4, Node.js 24, Recharts 3.11.3 (dipakai chart `@dashboardblocks` di `/dashboard/kelas`).
- QR absensi member/visitor: `AnimatedQrCode` dari registry `@beui/qr-code` (`web/src/components/motion/qr-code.tsx`, canvas via paket `uqr`) tanpa logo di tengah; alias `@beui` di `web/components.json`; dependensi `clsx` dan `tailwind-merge` ditambahkan, `qrcode-generator` dihapus.
- Database: Neon PostgreSQL + Prisma 7.10.1 + `@prisma/adapter-neon`; skema `web/prisma/schema.prisma`, migrasi `web/prisma/migrations`, seed `web/prisma/seed.ts`; generated client `web/src/generated/prisma` diabaikan git.
- Auth: Better Auth + username plugin dengan `prismaAdapter` (`web/src/lib/auth/auth.ts`); tabel `User`, `Account`, `AuthSession`, `Verification`; guard halaman `web/src/proxy.ts`; hash password Better Auth dan verifikasi hash scrypt lama untuk migrasi lalu rehash saat login.
- Script: `npm run dev`, `build`, `lint`, `test` (`tsx --test --test-concurrency=1`), `hash-password`, `db:generate`, `db:migrate`, `db:deploy`, `db:seed`.
- Env: semua env lokal (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) ada di `web/.env` (diabaikan git, jangan commit); kredensial Admin/Super Admin/Member tidak disimpan di env dan hanya ada di database lewat Better Auth (QD97). `.env.example` mendokumentasikan ketiga variabel itu tanpa kredensial akun; seed hanya kelas Boxing/Muay Thai.
- Data mock halaman `/user` tinggal di `web/src/lib/data/user.ts` dan hanya dipakai `/user/materi` (di luar cakupan Fase 9 karena PRD/skema tidak punya entitas kurikulum); halaman cakupan Fase 9 tidak mengimpor `@/lib/data/user` atau `useUserPageLoading`. Seluruh mock dashboard sudah dihapus di Fase 10. Desain acuan ada di `docs/design/`.

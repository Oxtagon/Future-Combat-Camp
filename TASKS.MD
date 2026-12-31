# TASKS: Camp Management System (FCC)

> Urutan kerja ringkas. Requirement di `PRD.md`, aturan di `AGENTS.md`, keputusan di `docs/DECISIONS.md`.

**Status 2026-12-24:** Fase 0–10 selesai (Fase 10 dikerjakan lebih dulu atas permintaan user, QD91); Fase 8 selesai 2026-12-23; Fase 9 selesai 2026-12-24 (QD98, QD99). Seluruh halaman `/user` yang menjadi cakupan Fase 9 (Beranda, Jadwal, Absensi, Perpanjangan, Private Training, Riwayat, Notifikasi, Profil, Logout) sudah tersambung API/Neon dan mock dihapus; `/user/materi` tetap di luar cakupan karena kurikulum tidak ada di PRD/skema. Data publik dan dashboard membaca/menulis Neon lewat API; auth Admin/Super Admin/Member memakai Better Auth; Fase 11 uji akhir belum dikerjakan.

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

## Fase 11: Pengujian Akhir

**Tanya dulu:** tidak ada.

- [ ] Test alur: daftar/Buat Member → aktivasi → absen/Visit → verifikasi → perpanjangan/Private Training → perubahan jadwal/notifikasi.
- [ ] Test akses semua role di route halaman dan endpoint API.
- [ ] Test kuota bersamaan, idempotensi, dan cashflow.
- [ ] Bandingkan tampilan dengan `docs/design/` di desktop, tablet, dan ponsel.
- [ ] Jalankan lint, typecheck, test, build; pastikan tidak ada secret di repo.

**Cek akhir:**

- [ ] Setiap AC-01 sampai AC-16 punya test atau bukti tertulis.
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

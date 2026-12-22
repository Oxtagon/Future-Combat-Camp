# TASKS: Camp Management System (FCC)

> Urutan kerja ringkas. Requirement di `PRD.md`, aturan di `AGENTS.md`, keputusan di `docs/DECISIONS.md`.

**Status 2026-12-22:** Fase 0–7 dan Fase 10 selesai (Fase 10 dikerjakan lebih dulu atas permintaan user, QD91); Fase 8–9 (Better Auth & sinkronisasi `/user`) masih tertunda. Data publik dan dashboard membaca/menulis Neon lewat API; auth kustom sementara tetap dipakai; halaman `/user` masih mock sampai Fase 9; Fase 11 uji akhir belum dikerjakan.

**Aturan kerja singkat:**

- Satu fase per sesi, berurutan; jangan lompat fase.
- Tanya dulu pertanyaan yang belum dijawab di `docs/DECISIONS.md`, tunggu jawaban, lalu catat.
- Tandai `[~]` saat dikerjakan dan `[x]` setelah Cek akhir + Cek jalur terbukti.
- Jangan menambah field, aturan, tarif, atau fitur di luar `PRD.md`; jangan menaruh secret di kode.

## Selesai (Fase 0–7, 10)

| Fase | Hasil |
| --- | --- |
| 0–2 | Setup project; halaman publik, Visit, Absen, Login, dan profil Member (mock) |
| 3–5 | Layout Admin dan dashboard, Member, Kelas, Verifikasi, Keuangan, Pengaturan (mock) |
| 6 | Prisma 7 + Neon, skema `PRD.md` bagian 7, migrasi awal, seed kelas Boxing/Muay Thai + Super Admin, audit log dasar, auth kustom sementara (akan diganti Better Auth di Fase 8). Test 15 lulus, build lulus. |
| 7 | Field Visit dilengkapi (kelas, tanggal lahir, jenis kelamin); API/akses data Neon untuk seluruh entitas `PRD.md` bagian 7; validasi server, persetujuan idempoten, kuota aman permintaan bersamaan, QR acak 15 menit sekali pakai; halaman pendaftaran, status pendaftaran, dan Visit memakai Neon; test 24 lulus, lint/typecheck/build lulus. |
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

## Fase 8: `middleware.ts` dan Better Auth (Admin & Member)

**Tanya dulu:** konfirmasi model akun Better Auth (satu user + role atau tabel Admin/Member terpisah), login email/username, dan konvensi file middleware pada Next.js 16.

- [~] Pasang Better Auth + adapter Prisma/Neon; buat skema/tabel auth dan migrasikan akun Admin, Super Admin, dan Member.
- [~] Login/logout Admin, Super Admin, dan Member memakai Better Auth (email/username + password); hapus auth kustom dan fallback mock.
- [~] Pasang guard di `web/src/middleware.ts` (atau `proxy.ts` bila diwajibkan Next.js 16): `/dashboard*` hanya Admin/Super Admin, `/user*` hanya Member, redirect ke `/login/member`.
- [~] Guard endpoint API per role; route Super Admin hanya untuk Super Admin.
- [~] Test login/logout, password hash, cookie aman, dan penolakan role/sesi tidak valid.

**Cek akhir:**

- [ ] Admin/Member login dan logout lewat Better Auth; tidak ada auth kustom/mock tersisa.
- [ ] Route Admin tanpa login ditolak; Admin biasa ditolak di route Super Admin; Member ditolak di route Admin; Member hanya mengakses datanya sendiri.
- [ ] Password tidak tersimpan plaintext dan tidak muncul di log.

**Cek jalur:**

- [ ] Tidak ada bypass middleware/guard endpoint.
- [ ] Tidak mengubah data halaman User/Dashboard di luar kebutuhan auth.

## Fase 9: Sinkronisasi Data Halaman User

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong dan relevan dengan halaman User.

- [ ] Hubungkan semua halaman `/user` ke API/Neon: beranda, jadwal, absensi, perpanjangan, Private Training, riwayat, notifikasi, profil, logout.
- [ ] Semua data diambil dari akun Member yang login; aksi menulis ke database dengan validasi server.
- [ ] Hapus mock halaman User; sediakan state loading, kosong, dan error.
- [ ] Test akses Member hanya data sendiri dan alur utama halaman User.

**Cek akhir:**

- [ ] Tidak ada data mock di halaman `/user`; data tampil sesuai database dan akun login.
- [ ] Aksi Member tersimpan ke Neon dan tidak bisa mengubah data Member lain.

**Cek jalur:**

- [ ] Tidak mengerjakan ulang desain/halaman Admin.
- [ ] Tidak menambah aturan atau status di luar `PRD.md`.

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

- Stack: Next.js 16.4.6, React 19.3, TypeScript, Tailwind CSS 4, Node.js 24.
- Database: Neon PostgreSQL + Prisma 7.10.1 + `@prisma/adapter-neon`; skema `web/prisma/schema.prisma`, migrasi `web/prisma/migrations`, seed `web/prisma/seed.ts`; generated client `web/src/generated/prisma` diabaikan git.
- Auth target: Better Auth (menggantikan auth kustom sementara Fase 6); guard saat ini di `web/src/proxy.ts`.
- Script: `npm run dev`, `build`, `lint`, `test` (`tsx --test --test-concurrency=1`), `db:generate`, `db:migrate`, `db:deploy`, `db:seed`.
- Env: `DATABASE_URL` di `.env`; env seed Admin dan `SESSION_SECRET` di `.env.local` (jangan commit).
- Data mock halaman `/user` masih ada sampai Fase 9 (QD91); seluruh mock dashboard sudah dihapus di Fase 10. Desain acuan ada di `docs/design/`.

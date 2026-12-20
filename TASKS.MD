# TASKS: Camp Management System (FCC - Future Combat Camp)

> Daftar pekerjaan berurutan. Centang `[x]` saat selesai. Rujukan kebutuhan ada di `PRD.md`, aturan kerja di `AGENTS.md`, rujukan tampilan ada di bagian **Acuan Desain** di bawah.

Legenda: `[x]` selesai, `[ ]` belum, `[~]` sedang dikerjakan.

**Urutan besar:** Setup → **Frontend (halaman, data mock)** → **Backend (database, auth, API)** → Penyambungan dan pengujian.

Aturan per fase:

- **Tanya dulu:** pertanyaan yang harus dijawab user sebelum menulis kode (kode Q merujuk `PRD.md` bagian 11; kode QD adalah pertanyaan baru dari gambar desain, tambahkan ke `PRD.md` bagian 11 dan `docs/DECISIONS.md` setelah dijawab). Cek `docs/DECISIONS.md` dulu; tanyakan hanya yang masih kosong. Tunggu jawaban, lalu catat.
- **Cek akhir:** pertanyaan yang harus dijawab dengan bukti (file, test, output perintah, tangkapan layar) sebelum fase dicentang selesai.
- **Cek jalur:** pertanyaan agar tidak keluar jalur. Dijawab setelah Cek akhir; jawaban yang "ya" berarti ada pekerjaan di luar fase yang harus dibatalkan atau dilaporkan.
- Kerjakan satu fase per sesi, berurutan. Jangan menyentuh hal di luar fase.

Aturan frontend (Fase 1–5): semua halaman memakai **data mock** yang bentuknya mengikuti entitas di `PRD.md` bagian 8. Akses data lewat satu lapisan (misal `lib/data`) agar nanti tinggal diganti ke API. Jangan membuat database, API, atau logika server di fase frontend.

Aturan desain: tampilan Admin mengikuti gambar `docs/design/dashboard-admin.jpeg`. Angka pada data mock dibuat **sama persis** dengan angka di gambar agar hasil bisa dibandingkan berdampingan dengan desain. Jangan menambah elemen visual yang tidak ada di gambar tanpa bertanya.

---

## Acuan Desain (dari `docs/design/dashboard-admin.jpeg`)

**Identitas:** logo FCC + teks "FCC / Future Combat Camp" di kiri atas. Judul halaman "Ringkasan FCC", subjudul "Future Combat Camp · Boxing dan Muay Thai · November 2026 · data contoh".

**Gaya umum:** latar abu sangat terang, kartu putih bersudut membulat besar tanpa garis tebal, banyak ruang kosong, font sans-serif geometris, tombol dan tab berbentuk pil. Item aktif pada navigasi dan toggle berwarna gelap (hampir hitam) dengan teks putih.

**Navigasi atas (pil):** Dashboard, Member, Kelas, Verifikasi, Keuangan. Di kanan: ikon pengaturan, ikon lonceng, avatar inisial admin (contoh "AD").

**Warna semantik (perkiraan dari gambar, ambil nilai pasti dari file desain bila ada):**

| Makna | Warna |
| --- | --- |
| Boxing | pink/magenta |
| Muay Thai | biru |
| Member aktif | hijau |
| Akan berakhir | kuning/oranye |
| Tidak aktif | abu |
| Uang masuk | teal |
| Uang keluar | oranye |
| Visit Umum / Visit Pelajar | ungu tua / ungu muda |
| Membership Umum / Pelajar | teal tua / teal muda |
| Penurunan/kenaikan | merah/hijau kecil di samping angka |

**Isi dashboard (urutan dari atas ke bawah, grid 4 kolom di desktop):**

1. Header halaman + tombol `Unduh laporan` (outline) dan `Scan verifikasi` (gelap).
2. Empat kartu KPI (masing-masing ada ikon bulat berwarna, panah ke detail, angka besar, persen perubahan, rincian kecil):
   - Member aktif **122** (↑6%), rincian "Boxing 66 · Muay Thai 56".
   - Absensi bulan ini **472** (↑11%), rincian "Boxing 253 · Muay Thai 219".
   - Uang masuk **Rp 48,5 jt** (↑5%), rincian "Renew 18 · Baru 9 · Visit 14".
   - Uang keluar **Rp 21,2 jt** (↓4%), rincian "Cashflow bersih Rp 27,3 jt".
3. Baris dua: **Absensi per minggu** (grafik batang berpasangan Boxing/Muay Thai, toggle Minggu/Bulan, total dan rata-rata per kelas di bawah) dan **Member dan visit** (donat; Member Boxing 66 · 49%, Member Muay Thai 56 · 41%, Visit 14 · 10% — revisi 2026-12-04).
4. Baris tiga: **Uang masuk dan keluar** (grafik garis dua seri Jun–Nov, toggle 6 bulan/Bulan ini, total masuk Rp 258,1 jt, total keluar Rp 125,1 jt, cashflow bersih Rp 133,0 jt berwarna hijau) dan **Kapasitas sesi hari ini** (84%, "terisi, 67 dari 80 tempat", empat batang per kelas dan sesi, badge "Penuh").
5. Baris empat: **Antrean verifikasi** (3 baris dengan badge jumlah dan tombol `Buka`), **Pemasukan per sumber** (4 batang) dan **Segera berakhir** (4 member dengan tombol `Perpanjang` dan tautan "Lihat semua 14 member →").

**Data mock acuan (harus cocok dengan gambar):**

- Absensi mingguan Boxing: 58, 64, 61, 70 (total 253, rata-rata 63). Muay Thai: 49, 55, 52, 63 (total 219, rata-rata 55).
- Uang masuk per bulan Jun–Nov naik sampai 48,5 jt di November; uang keluar kira-kira stabil di 20–22 jt, November 21,2 jt. Total 6 bulan: masuk 258,1 jt, keluar 125,1 jt, bersih 133,0 jt.
- Kapasitas hari ini (maks 20 per sesi): Boxing Sesi 1 19.00–21.00 = 18/20; Boxing Sesi 2 21.00–23.00 = 20/20 (Penuh); Muay Thai Sesi 1 19.00–21.00 = 12/20; Muay Thai Sesi 2 21.00–23.00 = 17/20. Total 67 dari 80 = 84%.
- Antrean verifikasi: Pendaftaran menunggu 5, QR absensi menunggu 3, Visit belum lunas 2.
- Pemasukan November per sumber: Membership Umum Rp 24,0 jt, Membership Pelajar Rp 11,5 jt, Visit Umum Rp 8,0 jt, Visit Pelajar Rp 5,0 jt (total Rp 48,5 jt).
- Segera berakhir (14 member dalam 14 hari): Andi Pratama (Boxing, berakhir 5 Des), Siti Rahma (Muay Thai, 6 Des), Budi Santoso (Boxing, 8 Des), Dewi Lestari (Muay Thai, 10 Des).

**Pertanyaan baru dari desain (perlu jawaban user, nomor menyusul di PRD):**

- **QD1:** Tombol `Unduh laporan` ada di desain, padahal `PRD.md` melarang ekspor/laporan di luar yang tertulis. Apakah ekspor masuk cakupan? Jika ya: format (PDF/CSV), isi, dan fase mana. Selama belum dijawab, tombol tampil **nonaktif** dan tidak melakukan apa pun.
- **QD2:** Ikon lonceng: berisi apa (antrean verifikasi, member akan berakhir, lainnya)? Terkait Q12; jangan membuat notifikasi ke kanal luar.
- **QD3:** Ikon pengaturan dan avatar: berisi apa (profil, ganti password, kelola akun Admin, audit log Super Admin)? Tarif tetap ditunda (Q18).
- **QD4:** Di desain, setiap member punya satu kelas (Boxing 66 + Muay Thai 56 = 122, dan daftar "Segera berakhir" menyebut satu kelas per member). Apakah member terikat ke satu kelas, atau boleh ikut keduanya? Cek `PRD.md` bagian 8; jika tidak ada field kelas pada member, tanyakan sebelum Fase 1 selesai.
- **QD5:** Ambang "Segera berakhir" di desain adalah 14 hari. Apakah itu aturan resmi (terkait Q2 dan Q3)? Persen kenaikan/penurunan pada kartu KPI dibandingkan dengan periode apa (bulan lalu)?
- **QD6:** Apakah kartu dan grafik keuangan di Dashboard (Uang masuk/keluar, cashflow) boleh dilihat Admin biasa, atau hanya Super Admin?

---

## Fase 0: Setup Project

**Tanya dulu:** Q1 (stack dan deploy).

- [x] Putuskan stack dan catat di `docs/DECISIONS.md`
- [x] Inisialisasi project dan struktur folder
- [x] Script `dev`, `build`, `test`, `lint`
- [x] `.env.example` tanpa nilai rahasia, `.gitignore`
- [x] `README.md` cara menjalankan lokal

**Cek akhir:**

- [x] Apakah `dev`, `build`, `lint`, `test` jalan tanpa error?
- [x] Apakah `.env.example` bebas secret?
- [x] Apakah belum ada fitur bisnis yang dibuat?

**Cek jalur:**

- [x] Apakah ada tabel, halaman, atau logika bisnis yang ikut dibuat? (Itu mulai Fase 1.)
- [x] Apakah ada dependency yang tidak dibutuhkan untuk setup?

---

# BAGIAN A: FRONTEND (data mock)

## Fase 1: Halaman Publik Dasar dan Fondasi Desain

**Tanya dulu:** Q14 (field form pendaftaran), Q4 (bukti pelajar), Q12 (cara user melihat status), QD4 (member terikat satu kelas atau tidak, menentukan bentuk data mock). Q17 sebagian terjawab: acuan desain Admin adalah `dashboard-admin.jpeg`. Tanyakan apakah halaman publik (Member/Visit) mengikuti bahasa visual yang sama atau ada acuan sendiri.

- [~] Simpan gambar desain ke `docs/design/dashboard-admin.jpeg`; catat Q17 dan token desain (warna, radius, font) di `docs/DECISIONS.md`
- [x] Putuskan cara menggambar grafik (pustaka chart ringan atau SVG buatan sendiri) dan catat di `docs/DECISIONS.md`; tambahkan dependency hanya jika diputuskan di sini
- [~] Token desain di Tailwind (warna semantik Boxing/Muay Thai/status/uang, radius kartu, bayangan halus, font) sesuai Acuan Desain
- [~] Layout dasar dan komponen bersama: tombol (gelap, outline), pil/tab, toggle segmen, kartu, input, tabel, badge, batang progres, avatar inisial; responsif desktop/tablet/smartphone
- [~] Data mock: contoh pendaftaran
- [~] Halaman utama dengan tombol Member dan Visit
- [~] Menu Member dengan pilihan Absen dan Daftar
- [x] Form pendaftaran member (kategori Pelajar/Umum, validasi di UI) - halaman `/login/register` dibuat dari `Regist.png`; Umur (tanggal lahir) ditambahkan sesuai jawaban user 2026-12-10 (QD42).
- [~] Halaman status pendaftaran (Pending/Approved/Rejected)
- [~] State UI: loading, kosong, error, sukses

**Cek akhir:**

- [ ] Apakah halaman tampil baik di lebar ponsel dan desktop (bukti tangkapan layar)?
- [ ] Apakah token warna dan komponen bersama cocok dengan gambar desain?
- [ ] Apakah AC-01 terpenuhi di sisi tampilan?
- [ ] Apakah `lint` dan `build` lulus?

**Cek jalur:**

- [ ] Apakah saya membuat database, API, atau logika server? (Itu Bagian B.)
- [ ] Apakah saya membuat halaman Visit, Absen, atau Admin? (Itu Fase 2 dan seterusnya.)
- [ ] Apakah saya menambah harga, tarif, atau perhitungan biaya? (Tarif membership sudah ditetapkan Q18/QD67; tarif Visit dan Private Training ditunda.)
- [ ] Apakah saya menambah dependency grafik di luar keputusan yang dicatat?

## Fase 2: Halaman Visit dan Absen Member

**Tanya dulu:** Q10 (masa berlaku QR), Q5 (jadwal untuk data mock; desain memakai 2 sesi per kelas: 19.00–21.00 dan 21.00–23.00), Q6 (kuota Visit). Q9 sudah dijawab 2026-12-17: email/username + password. Q19 (aturan Private Training) untuk UI lanjut.

> **Tambahan 2026-12-09:** atas permintaan user, seluruh layar user di `docs/design` dibuat sebagai UI mock: `/user` (Beranda), `/user/jadwal`, `/user/materi`, `/user/riwayat`, `/user/profil`, dan `/user/perpanjang`; QR Absen berupa drawer di Beranda; dock navigasi pengguna tampil di semua halaman `/user/*` (kecuali dashboard Admin). Ini UI tambahan di luar checklist Fase 2, belum memakai login, QR asli, API, atau tarif. Q5, Q6, Q9, Q10, dan Q18 tetap terbuka; lihat `docs/DECISIONS.md` QD32 dan catatan implementasi halaman user. Halaman Visit, identifikasi member, dan alur error Fase 2 belum selesai. **Update feedback visual 2026-12-09:** latar user memakai Heatwave palette default, kartu Beranda glass transparan, dock ringkas dengan ikon aktif lingkaran, dan topbar user tanpa tombol kembali (QD35). **Update edit profil:** ikon pensil ditambahkan di topbar kanan Profil sebagai placeholder; form edit belum dibuat (QD36). **Update 2026-12-10:** tipografi Beranda dikecilkan dan padding dirapatkan agar pas di 1495×766 (QD37); drawer QR dipisah menjadi komponen `QrSheet` di `web/src/components/fcc/user/qr-sheet.tsx` (QD38); header Beranda dibuat sticky dan padding kiri-kanan diperbesar ke `px-6` (QD39). **Update 2026-12-10 (2):** halaman publik `/login` dibuat dari `Login.png` sebagai layar pilih peran (Member mock ke `/user`, Visitor/Registrasi toast) dengan Heatwave penuh dan progressive blur dari bawah (QD40); padding kiri-kanan konten section putih Beranda dinaikkan ke `px-8` (QD41). **Update 2026-12-10 (3):** atas permintaan user, `/login/register` (`Regist.png`), `/login/member` (`member.png`), dan `/login/visitor` (`visitor.png`) dibuat sebagai UI mock dengan kartu glass dan form bersama; `/login` sekarang mengarah ke ketiganya. Member Masuk ke `/user` mock, registrasi menampilkan toast, visitor membuka QR contoh. Q9/Q10 tetap terbuka; Q6 tidak diterapkan (QD42). **Update 2026-12-10 (4):** akar `/` redirect ke `/login` (QD43); Beranda `/user` menampilkan skeleton shadcn di semua elemen konten selama 650 ms sebagai mock loading (QD44). **Update 2026-12-10 (5):** logo utama `/login` diganti ke `/icon.png` (QD45). **Update data 2026-12-12:** profil, jadwal, dan absensi Karina kini dibaca dari `web/src/lib/data/dummy.json`; tampilan halaman user tidak berubah (QD47). **Update 2026-12-17:** feedback halaman: `/user/perpanjang` menampilkan dua metode pembayaran (Tunai di camp/diverifikasi admin dan Pembayaran online/verifikasi otomatis) sebagai UI mock; `/login/visitor` menampilkan QR dengan logo FCC di pop-up tengah; `/login/visitor` dan `/login/member` mendapat tombol kembali ke `/login`. Tanpa API, token, atau payment gateway; Q8/Q10/Q18 tetap terbuka (QD48–QD50). **Rencana 2026-12-17 (keputusan user):** permintaan fitur baru dicatat di PRD/TASKS; implementasi fitur belum dimulai. Rencana UI mock Fase 2: halaman pengajuan perpanjangan (pilih paket/kelas, kirim pengajuan, status menunggu verifikasi admin; **pilihan tunai di camp atau bayar online sebagai UI mock** sesuai QD59), halaman pengajuan Private Training (tanggal, waktu, jenis kelas, keterangan; status menunggu persetujuan), serta tampilan LIBUR/Pindah Jadwal dan notifikasi in-app di Beranda/Jadwal member. Semua wajib disambungkan ke database/API di Fase 8–9 sebelum dianggap selesai (QD51–QD56). **Update 2026-12-18:** tombol Perpanjang member dihapus dari Profil dan tombol Ajukan Private Training dipindah ke Beranda `/user` di kartu membership (QD60); tautan Ajukan Private Training kemudian dijadikan bar tersendiri dan tombol Gabung membuka grup WhatsApp (QD61), lalu banner perubahan jadwal dihapus dari Beranda (tetap di pemberitahuan dan Jadwal) dan tautan Private Training dijadikan kartu bergaya komunitas dengan ikon `Dumbbell` serta tombol Ajukan (QD62–QD63). **Update 2026-12-18 (2):** tombol `/login/visitor` menjadi "Buatkan QR Absensi" berikon `Barcode`; halaman Profil menampilkan baris Kategori dan ikon pensil membuka bottom sheet Edit profil (Nama, Tanggal lahir, Kategori, No. HP, Email; state lokal + toast) (QD68).

> **Update feedback 2026-12-18:** Beranda `/user` memakai `@kibo-ui/mini-calendar` bertema glass Heatwave; strip menampilkan seluruh tanggal bulan berjalan dan dapat digeser horizontal di mobile tanpa tombol panah, dengan label bulan di tengah atas (QD61). Drawer QR Absen menghapus judul/deskripsi visual, tombol tutup, dan catatan bawah, dapat digulir vertikal, serta dapat ditarik turun dengan sentuhan untuk ditutup (QD62–QD63). Tanpa perubahan logika bisnis, API, atau tarif. **Update 2026-12-18 (tarif):** atas feedback `/user/perpanjang`, tarif membership ditetapkan (Pelajar Rp 250.000/bulan, Dewasa/kategori Umum Rp 350.000/bulan); paket 1/3/6 Bulan disaring sesuai kategori member dan Total dihitung otomatis (Q18/QD67). Tarif Visit dan Private Training tetap ditunda.

- [x] Form Visit (nama, kategori, telepon sesuai kebijakan) - `/login/visitor` mengikuti `visitor.png`; field Umur, Jenis Kelamin, dan Kelas ditambahkan atas permintaan user 2026-12-10 (QD42). Validasi UI dan submit mock; Q6 belum diterapkan.
- [~] Halaman tampilan QR/barcode untuk visit (data mock), termasuk status dan masa berlaku - pop-up QR contoh dengan logo dan status "Menunggu verifikasi admin" sudah ada di `/login/visitor`; masa berlaku menunggu Q10.
- [~] Halaman identifikasi member sesuai jawaban Q9 - `/login/member` sudah berupa form Username/Email + Kata Sandi mock; Q9 sudah dijawab (email/username + password) tetapi autentikasi/identifikasi sebenarnya menyusul di Fase 6.
- [ ] Halaman pilih tanggal, sesi, dan kelas (Boxing/Muay Thai), kuota tersisa dari data mock; badge "Penuh" untuk sesi 20/20, gaya sama dengan kartu Kapasitas di desain
- [ ] Halaman QR absensi dan halaman status absensi member
- [ ] Pesan penolakan di UI (membership tidak aktif, sesi penuh, absensi ganda)
- [x] Halaman pengajuan perpanjangan member: pilih paket dan kelas, kirim pengajuan, status menunggu verifikasi admin; pilihan pembayaran tunai di camp atau bayar online (UI mock; QD59/QD67; tarif membership kategori Q18, total otomatis)
- [ ] Halaman pengajuan Private Training member: tanggal, waktu, jenis kelas, keterangan tambahan; status menunggu persetujuan admin (UI mock; aturan biaya/kuota menunggu Q19)
- [ ] Tampilan perubahan jadwal (LIBUR/Pindah Jadwal) dan notifikasi in-app untuk member di Beranda/Jadwal (UI mock; data dari mock perubahan jadwal; API di Fase 8–9)

**Cek akhir:**

- [ ] Apakah semua alur terbaca penuh dari halaman utama sampai QR?
- [ ] Apakah halaman nyaman di ponsel (karena QR akan ditunjukkan dari ponsel)?
- [ ] Apakah `lint` dan `build` lulus?

**Cek jalur:**

- [ ] Apakah saya membuat logika kuota, validasi membership, atau pembuatan token QR asli? (Itu Bagian B.)
- [ ] Apakah mekanisme identifikasi member sesuai jawaban Q9 (email/username + password), bukan asumsi saya?
- [ ] Apakah saya menerapkan kuota untuk Visit padahal Q6 belum dijawab?
- [ ] Apakah fitur baru (perpanjangan, Private Training, perubahan jadwal, notifikasi) hanya UI mock dan belum mengklaim terintegrasi database sebelum Fase 8–9?

## Fase 3: Admin: Login, Layout, dan Dashboard (sesuai desain)

**Tanya dulu:** Q13 (login Admin email atau username), QD2 (isi lonceng), QD3 (isi pengaturan/avatar), QD5 (ambang 14 hari, pembanding persen), QD6 (siapa boleh melihat kartu keuangan).

> **Status 2026-12-03:** Dashboard dikerjakan lebih dulu atas permintaan user. Layout memakai shell Capitalio (topbar + konten) dengan konten FCC yang sudah ada. QD2, QD3, QD5, dan QD6 sudah dijawab; Q13 belum karena login ditunda. Menu Super Admin dan perbandingan visual dengan `docs/design/dashboard-admin.jpeg` belum selesai. **Update 2026-12-04:** donat member diubah menjadi Member Boxing/Member Muay Thai/Visit atas feedback user. **Update 2026-12-05:** sidebar kiri dihapus dan diganti navigasi `ExpandableTabs`; dock tetap di bawah tengah hanya berisi tab utama (Dashboard/Member/Kelas/Verifikasi/Keuangan), sedangkan Pengaturan/Notifikasi/Unduh laporan/avatar dipisah ke navbar utilitas full-width di atas dengan logo `src/app/icon.png` di kiri; blok judul/subjudul/periode dan ikon Scan verifikasi dihapus. Grafik mini pada empat kartu KPI dihapus. Latar dashboard dibuat lebih gelap dari card/navbar/dock (putih). Tab Member mengarah ke `/dashboard/member`; Kelas, Verifikasi, dan Keuangan masing-masing mengarah ke route placeholder dengan layout FCC yang sama (konten Fase 4–5 menyusul). **Update 2026-12-09:** atas feedback user, sidebar kiri `FccSidebar` dipakai kembali di PC; dock bawah kini hanya tampil di mobile, sedangkan navbar utilitas atas tetap. **Update 2026-12-10:** ikon sidebar dan dock mobile disamakan dengan ikon dock Beranda (QD46); avatar Admin membuka `/dashboard/admin` dan tab Pengaturan membuka `/dashboard/pengaturan`. **Update 2026-12-12:** atas feedback user, empat kartu KPI di ponsel disusun dua per baris (Member aktif + Absensi bulan ini, lalu Uang masuk + Uang keluar) dengan teks dan ikon dipadatkan; tanpa perubahan data atau aturan. **Update data 2026-12-12:** data Karina dan daftar member disatukan di `web/src/lib/data/dummy.json`; tanggal acuan "hari ini" menjadi Rabu, 9 Des 2026 untuk kartu segera berakhir dan rekap absensi, sedangkan KPI bulanan tetap November 2026 (QD47). **Update 2026-12-18:** atas feedback, kartu Segera berakhir dan Kapasitas sesi dihapus; antrean verifikasi menjadi Verifikasi pendaftaran/perpanjangan/private; Pemasukan per sumber mendapat batang Private Training (mock, total tetap Rp 48,5 jt); KPI ponsel 2:2 (QD65).

**Layout dan navigasi**

- [~] Halaman login Admin (logo FCC, gaya kartu sama dengan desain) — `/login/admin` dihapus atas feedback user 2026-12-20 (QD88); login Admin dan Member memakai satu halaman `/login/member` dengan deteksi role (QD87) dan kredensial env tanpa database/Prisma.
- [x] Shell layout Capitalio: navbar utilitas full-width di atas dengan logo `src/app/icon.png` di kiri, tab Pengaturan/Notifikasi, ikon `Unduh laporan` nonaktif, dan avatar Admin; dock navigasi tetap di bawah tengah hanya berisi tab utama (Dashboard/Member/Kelas/Verifikasi/Keuangan); judul/subjudul/periode dan ikon Scan verifikasi dihapus
- [ ] Menu Super Admin (mis. audit log) hanya muncul pada tampilan Super Admin, ditempatkan sesuai jawaban QD3, dari data mock — belum dibuat; QD3 memilih placeholder statis.
- [x] Navigasi responsif: navbar utilitas full-width di atas dan dock tab utama di bawah; label tab yang dipilih terbuka, ikon lain tetap terlihat, dan klik di luar menciutkan label; tidak ada gulir horizontal pada 1440/768/390 px.
- [x] Tab Member mengarah ke `/dashboard/member` dengan layout FCC yang sama; isi halaman masih placeholder sampai Fase 4.
- [x] Tab Kelas, Verifikasi, dan Keuangan mengarah ke `/dashboard/kelas`, `/dashboard/verifikasi`, `/dashboard/keuangan`; isinya placeholder sampai Fase 4–5.
- [x] Header halaman/topbar: navbar utilitas full-width dengan logo `src/app/icon.png` di kiri, tab Pengaturan/Notifikasi, ikon `Unduh laporan` (nonaktif sampai QD1 dijawab), dan avatar; ikon Scan verifikasi dihapus dari navbar

**Komponen dashboard**

- [x] Komponen kartu KPI: ikon berwarna, panah tautan (desktop), angka besar, chip perubahan persen (naik hijau, turun merah), rincian kecil
- [x] Kartu KPI: Member aktif, Absensi bulan ini, Uang masuk, Uang keluar (angka mock sesuai Acuan Desain)
- [x] Grafik batang absensi per minggu (Boxing pink, Muay Thai biru), toggle Minggu/Bulan, total dan rata-rata per kelas
- [x] Donat komposisi member dan visit (Member Boxing, Member Muay Thai, Visit) dengan legenda jumlah dan persen; angka total di tengah — diubah atas feedback user 2026-12-04
- [x] Grafik garis uang masuk dan keluar Jun–Nov, toggle 6 bulan/Bulan ini, ringkasan total masuk, total keluar, cashflow bersih
- [x] Kartu kapasitas sesi hari ini — dihapus dari dashboard atas feedback user 2026-12-18 (QD60)
- [x] Kartu antrean verifikasi: Pendaftaran menunggu, QR absensi menunggu, Visit belum lunas, tombol `Buka` (tautan placeholder ke Fase 4)
- [x] Kartu pemasukan per sumber — dihapus dari dashboard atas feedback user 2026-12-18 (QD60)
- [x] Kartu segera berakhir: daftar 4 member, tombol `Perpanjang`, tautan "Lihat semua 14 member →" (placeholder)
- [x] State tiap kartu: loading (skeleton), kosong, error — pratinjau lewat `/dashboard?state=loading|empty|error`; normal `/dashboard` siap.
- [x] Semua angka berasal dari lapisan data mock (`lib/data`), tidak ditulis keras di komponen

**Cek akhir:**

- [~] Apakah tampilan desktop (±1280px) cocok dengan gambar desain, dibandingkan berdampingan (bukti tangkapan layar)? — tertunda; `docs/design/dashboard-admin.jpeg` belum tersedia.
- [x] Apakah tablet (±768px) dan ponsel (±390px) terbaca tanpa potongan atau gulir horizontal? — body scrollWidth = viewport pada 1440/768/390; navigasi expandable tabs membungkus tanpa gulir horizontal.
- [~] Apakah semua angka mock cocok dengan gambar (472, 122, 48,5 jt, 21,2 jt, 84%, donat 66/56/14, dan seterusnya)? — angka acuan TASKS sudah dipakai; nilai turunan bulanan/mingguan menunggu cek gambar.
- [x] Apakah menu Super Admin tidak muncul pada tampilan Admin biasa? — belum ada menu Super Admin di tampilan ini.
- [x] Apakah `lint` dan `build` lulus? — lint exit 0 (1 warning lama Capitalio), build exit 0, test 1 pass.

**Cek jalur:**

- [x] Apakah saya membuat autentikasi asli, sesi, atau pembatasan akses di server? (Itu Fase 6.) — tidak.
- [x] Apakah ada angka dashboard yang dihitung dengan logika server? (Itu Fase 10; di sini cukup data mock.) — tidak; data mock.
- [x] Apakah tombol `Unduh laporan` melakukan sesuatu padahal QD1 belum dijawab? — tidak; nonaktif.
- [x] Apakah lonceng mengirim atau menampilkan notifikasi sungguhan? (Q12/QD2; di sini hanya tampilan.) — tidak; placeholder.
- [x] Apakah saya membuat halaman tujuan tombol (Scan, Perpanjang, Buka)? (Itu Fase 4.) — tidak; placeholder.

## Fase 4: Admin: Verifikasi, Member, dan Kelas

Pemetaan ke navigasi desain: menu **Verifikasi**, **Member**, dan **Kelas**.

> **Update 2026-12-12:** atas feedback user, kartu statistik `Terisi hari ini` dihapus; `Member kelas` dan `Absensi bulan` digabung menjadi satu kartu dua kolom. Data kapasitas tetap tampil per sesi di kartu `Sesi hari ini`; tidak ada aturan atau field baru. **Update data 2026-12-12:** Karina muncul di daftar Member dan rekap absensi Kelas; data member/absensi membaca `web/src/lib/data/dummy.json`, tanggal rekap menjadi Rabu, 9 Des 2026 (QD47). **Rencana 2026-12-17 (keputusan user):** Fase 4 menambah UI mock (lalu disambungkan di Fase 8–9) untuk Buat Member, pusat verifikasi seluruh pengajuan, penanda LIBUR/Pindah Jadwal, serta animasi GSAP halaman Member; belum dikerjakan pada sesi dokumentasi ini (QD51–QD56). **Update 2026-12-18:** atas feedback user, kartu `Sesi hari ini` (termasuk form Tambah atau ubah sesi) dihapus; kartu `Absensi member dan visit` memakai lebar penuh dan memiliki 3 opsi periode `Hari`, `Minggu`, dan `Semua bulan` (QD66). **Update 2026-12-20:** perbaikan UX dengan `/ui-ux-pro-max`: form perubahan jadwal dan koreksi dipindah ke Sheet, rekap absensi responsif (tabel `lg+`, card di bawah `lg`), target sentuh 44px (QD74). Atas feedback lanjutan, kartu `Perubahan jadwal` beserta UI penanda LIBUR/Pindah Jadwal dihapus dan grafik absensi diganti blok `@dashboardblocks/breakdown-01` dengan data mock periode yang sama (QD75). **Update 2026-12-20 (2):** breakdown-01 membandingkan total member kelas terpilih dengan Visit untuk periode terpilih, memakai data mock yang sama (QD76). **Update 2026-12-20 (3):** angka metrik halaman memakai `@unlumen-ui/count-up` (QD77). **Update 2026-12-20 (4):** angka metrik dan nominal di semua halaman dashboard memakai `@unlumen-ui/count-up` (QD78). **Update 2026-12-20 (5):** daftar member di `/dashboard/member` memakai card sederhana dengan tombol detail ikon `Info` pada layar di bawah `lg`, sedangkan tabel tetap dipakai pada `lg` ke atas (QD83). **Update 2026-12-20 (6):** panel `MemberDetail` dihapus dari grid halaman dan dipindah ke drawer bawah yang dibuka dari tombol detail/ikon `Info` atau nama member; alur perpanjangan tetap memakai sheet yang ada dan kembali ke drawer detail setelah simpan/batal (QD84).

**Tanya dulu:** Q11 (perangkat scan), Q5 (jadwal kelas), Q16 (siapa koreksi absensi), Q8 (sisa: pembatalan/refund), Q20 (kuota/absensi sesi yang LIBUR/Pindah Jadwal), Q21 (kredensial Buat Member). Q2/Q3/Q8 (metode perpanjangan) sudah dijawab 2026-12-17.

**Menu Verifikasi**

- [~] Halaman Scan/Verifikasi: input kode manual dan pemindai sesuai Q11 (tujuan tombol `Scan verifikasi`) — input kode dan placeholder kamera (Q11) sudah ada; pemindai belum.
- [~] Tampilan detail hasil scan (visit atau absensi): identitas, kategori, kelas/sesi, status — panel detail mock sudah ada.
- [~] Tombol Setujui/Tolak (dengan alasan) dan konfirmasi pembayaran (isian nominal oleh Admin) — aksi lokal dengan nominal dan alasan wajib saat menolak.
- [~] Halaman antrean dengan tiga tab/filter yang cocok dengan kartu dashboard: Pendaftaran menunggu, QR absensi menunggu, Visit belum lunas (tujuan tombol `Buka`) — tiga tab sudah ada; tombol `Buka` di dashboard belum diarahkan.
- [~] Detail pendaftaran: setujui/tolak dengan alasan — UI mock selesai.
- [ ] Pusat verifikasi Admin: daftar seluruh pengajuan (pendaftaran, QR absensi, visit belum lunas, perpanjangan, Private Training), filter jenis/status, panel detail, setujui/tolak dengan alasan (UI mock; API di Fase 8)
- [ ] Halaman riwayat visit dengan filter tanggal dan kategori

**Menu Member**

- [~] Halaman daftar member dengan filter status (Aktif, Akan berakhir, Tidak aktif) dan kelas, mengikuti jawaban QD4 — filter, pencarian, dan pilih baris mock selesai.
- [~] Detail member dan membership: masa aktif, riwayat perpanjangan — panel detail mock selesai.
- [~] Tombol/dialog `Perpanjang` (tujuan tombol di kartu Segera berakhir) dan daftar akan/sudah berakhir (tujuan tautan "Lihat semua 14 member") — tombol ada; dialog perpanjangan manual dan tautan dashboard belum. Perpanjangan mandiri oleh member direncanakan di Fase 2 + Fase 8 (QD53).
- [ ] Tombol/form `Buat Member` oleh Admin: field mengikuti Q14 (nama, email, telepon, tanggal lahir, jenis kelamin, kategori, kelas), validasi UI, membuat data berstatus Pending (mock; API di Fase 8; kredensial menunggu Q21)
- [ ] Animasi GSAP pada halaman Member (`/dashboard/member`): entri kartu/header, perpindahan panel/tab, dan baris daftar yang smooth dan modern; ringan di mobile, hormati `prefers-reduced-motion`, tanpa mengubah data/aturan (QD56)

**Menu Kelas**

- [~] Halaman kelola kelas dan sesi Boxing/Muay Thai (kapasitas default 20, tidak bisa lebih) — UI mock dengan validasi 1–20 dan batas terisi selesai.
- [~] Halaman rekap absensi dan formulir koreksi (dengan alasan) — UI mock selesai.
- [ ] Penanda sesi `LIBUR` / `PINDAH JADWAL` di halaman Kelas: pilih sesi asli, tipe perubahan, tanggal/sesi/kelas pengganti, dan alasan; tampil jelas di dashboard Admin serta kalender member (UI mock; API, kuota, dan absensi di Fase 9; aturan menunggu Q20)
- [ ] Notifikasi in-app perubahan jadwal di sisi Admin/Member (mock; API di Fase 8–9; sesuai Q12 hanya in-app)

**Cek akhir:**

- [ ] Apakah tombol dari dashboard (`Scan verifikasi`, `Buka`, `Perpanjang`, tautan lihat semua) mengarah ke halaman yang benar?
- [ ] Apakah semua tombol dan formulir tampil lengkap dengan state kosong, loading, dan error?
- [ ] Apakah isian kapasitas tidak bisa diisi lebih dari 20 di UI?
- [ ] Apakah halaman scan bisa dipakai di layar ponsel?
- [ ] Apakah gaya halaman konsisten dengan desain dashboard (kartu, pil, warna)?
- [ ] Apakah animasi GSAP halaman Member halus, tidak mengganggu performa, dan tidak menimbulkan overflow di ponsel/tablet?
- [ ] Apakah pusat verifikasi menampilkan seluruh jenis pengajuan dan tombol setujui/tolak dengan alasan wajib saat menolak?
- [ ] Apakah penanda LIBUR/Pindah Jadwal menampilkan tanggal/sesi/kelas pengganti dan alasan dengan jelas?
- [ ] Apakah `lint` dan `build` lulus?

**Cek jalur:**

- [ ] Apakah saya membuat logika persetujuan, pembayaran, atau kuota yang jalan sungguhan? (Itu Bagian B.)
- [ ] Apakah ada status baru di luar yang ada di BR-07 dan BR-13?
- [ ] Apakah saya menambah harga atau tarif pada dialog Perpanjang atau Private Training? (Tarif membership kategori sudah ditetapkan Q18/QD67; Private Training menunggu Q19.)
- [ ] Apakah saya mengarang aturan kuota/absensi untuk sesi LIBUR/Pindah Jadwal sebelum Q20 dijawab?
- [ ] Apakah saya mengklaim fitur baru sudah terintegrasi database padahal masih UI mock Fase 4? (Integrasi di Fase 8–9.)

## Fase 5: Admin: Keuangan dan Pengaturan

Pemetaan ke navigasi desain: menu **Keuangan** serta ikon pengaturan/avatar.

> **Update 2026-12-12:** atas feedback user, kartu `Uang masuk` dan `Uang keluar` tampil berdampingan di ponsel (cashflow bersih satu baris penuh), form `Catat pengeluaran` dipindah ke sheet yang dibuka dari ikon pencatatan di header, dan bar `Pemasukan per sumber` dibuat lebih tebal. Sumber Visit sudah satu bar (data mock menggabungkan Visit Umum + Visit Pelajar = Rp 13 jt). Tidak ada tarif, aturan, atau field baru. **Update 2026-12-18:** kartu form `Catat pengeluaran` inline dihapus; pencatatan hanya lewat sheet dari ikon header dan `Riwayat transaksi` memakai lebar penuh (QD64). **Update 2026-12-20:** kartu `Uang masuk` dan `Uang keluar` digabung menjadi satu kartu dengan sekat vertikal di desktop dan sekat horizontal di ponsel; kartu `Cashflow bersih` tetap terpisah (QD69). Tidak ada perubahan data atau nominal. **Update 2026-12-20 (2):** pada mobile `Uang masuk` dan `Uang keluar` tetap sejajar kiri-kanan dengan sekat vertikal; kartu `Cashflow bersih` dibuat responsif agar nominal tidak terpotong (lebar penuh di bawah `lg`, horizontal pada `md`–`lg`, kolom ketiga pada `lg` ke atas) (QD70). **Update 2026-12-20 (3):** kartu gabungan `Uang masuk`/`Uang keluar` dihapus dan kartu `Cashflow bersih` tampil penuh; tabel `Riwayat transaksi` diganti card per transaksi dengan tombol detail ikon mata dan sheet detail transaksi (QD71). **Update 2026-12-20 (4):** ukuran card transaksi di mobile diperbaiki menjadi bertumpuk (detail di atas, nominal dan tombol detail di baris bawah), sedangkan `sm` ke atas tetap satu baris (QD72). **Update 2026-12-20 (5):** kartu gabungan `Uang masuk`/`Uang keluar` dikembalikan seperti QD70 dan `Cashflow bersih` kembali ke grid 3 kolom pada `lg` ke atas (QD73). **Update 2026-12-20 (6):** card `Uang masuk, keluar, dan keuntungan bersih` dibuat selebar penuh dengan menghapus wrapper grid dua kolom yang menyisakan ruang kosong di kanan (QD79). **Update 2026-12-20 (7):** kartu gabungan `Uang masuk`/`Uang keluar` mendapat tombol `Tambah pemasukan` dan `Tambah pengeluaran` yang membuka drawer bawah; drawer pemasukan berisi Jenis pemasukan (`Membership`/`Visit`), Nominal (Rp), dan Catatan, sedangkan drawer pengeluaran memakai sheet yang sudah ada; ikon pencatatan di header tetap ada. Tidak ada perubahan data ringkasan atau nominal (QD80). **Update 2026-12-20 (8):** ikon `Catat pengeluaran` dan tombol `Unduh laporan` di header dihapus; pencatatan pengeluaran tetap lewat tombol `Tambah pengeluaran` di kartu `Uang keluar` (QD82).

**Tanya dulu:** Q15 (kategori pengeluaran dan bukti), QD3 (isi pengaturan), QD6 (akses keuangan Admin biasa).

- [~] Halaman form dan daftar pengeluaran — form dan penyisipan lokal selesai; kategori menunggu Q15.
- [~] Halaman rekap pemasukan membership dan visit per kategori (Membership Umum/Pelajar, Visit Umum/Pelajar, selaras dengan kartu "Pemasukan per sumber") — kartu rekap mock selesai.
- [~] Halaman cashflow bersih per periode dengan filter tanggal, minggu, bulan, dan jenis transaksi (grafik garis gaya dashboard) — grafik garis tiga seri dengan toggle Semua bulan/Bulan ini dan filter jenis transaksi selesai; filter tanggal/minggu/bulan belum.
- [~] Halaman riwayat transaksi dengan admin pencatat — tabel mock selesai.
- [ ] Halaman daftar audit log untuk Super Admin (Should), diakses sesuai jawaban QD3
- [x] Halaman/menu pengaturan dan avatar sebatas isi yang disetujui di QD3 — `/dashboard/admin` (profil admin mock) dan `/dashboard/pengaturan` (profil + ganti kata sandi, state lokal) selesai sesuai QD46; tanpa API/auth.

**Cek akhir:**

- [ ] Apakah halaman keuangan terbaca di desktop dan tablet?
- [ ] Apakah total di halaman rekap sama dengan angka di dashboard (Rp 48,5 jt, 21,2 jt, 133,0 jt)?
- [ ] Apakah halaman audit log hanya tampil pada tampilan Super Admin?
- [ ] Apakah `lint` dan `build` lulus?

**Cek jalur:**

- [ ] Apakah saya menghitung cashflow dengan logika server? (Itu Fase 10; di sini cukup data mock.)
- [ ] Apakah saya menambah laporan, ekspor, atau saldo kas di luar `PRD.md`? (Termasuk fungsi `Unduh laporan`, lihat QD1.)
- [ ] Apakah saya menambah isi pengaturan yang tidak disetujui di QD3?

---

# BAGIAN B: BACKEND (database, auth, API) dan penyambungan

Setiap fase backend berakhir dengan **menyambungkan halaman frontend terkait ke API dan menghapus data mock-nya**.

## Fase 6: Database, Login, dan Audit Log

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong: Q21 (kredensial Buat Member). Q13 sudah dijawab 2026-12-20 (email atau username); Q4, Q9 (email/username + password), QD4, dan Q2/Q3 sudah dijawab 2026-12-17.

> **Update 2026-12-20 (parsial, atas permintaan user):** login Admin melalui halaman bersama `/login/member` (email atau username), sesi cookie HttpOnly bertanda tangan, logout, dan guard `/dashboard/:path*` lewat `web/src/proxy.ts` sudah dibuat; role yang diizinkan Admin dan Super Admin; kredensial dan secret dari env (QD85/Q13). Halaman `/login/member` memakai endpoint login bersama dengan deteksi role: Admin/Super Admin ke `/dashboard`, non-admin ke `/user` (Member masih mock; QD87); `/login/admin` dihapus dan guard/logout diarahkan ke `/login/member` (QD88). Belum ada Prisma/database, login Member asli, rate limiting, audit log, atau guard endpoint lain; Cek akhir Fase 6 belum terpenuhi.

- [ ] Skema database (Prisma) untuk semua entitas di `PRD.md` bagian 7, termasuk Akun Member, Pengajuan Perpanjangan, Pengajuan Private Training, Perubahan Jadwal, dan Notifikasi in-app
- [ ] Constraint unik: absensi (member + sesi), token QR, dan akun member (email/username)
- [ ] Seed jenis kelas (Boxing, Muay Thai)
- [~] Login/logout Admin, password di-hash, sesi aman — selesai untuk satu akun admin dari env (`/login/member` bersama login Member, `/api/auth/login`, `/api/auth/admin/logout`, `proxy.ts`); belum memakai Prisma/rate limit
- [ ] Login/logout Member (email/username + password, password di-hash, sesi aman) sesuai Q9
- [~] Role Admin, Super Admin, dan Member; kontrol akses di semua route/endpoint (Member hanya data sendiri; route Admin menolak Member) — guard `/dashboard/:path*` untuk Admin/Super Admin selesai; role Member dan endpoint lain belum
- [ ] Seed akun Super Admin lewat env atau perintah CLI
- [ ] Audit log dasar (aktor, aktivitas, objek, waktu, nilai sebelum/sesudah)
- [~] Sambungkan halaman login dan layout Admin (Fase 3) serta halaman login Member (Fase 2), termasuk avatar inisial dari akun asli — login Admin dan logout tersambung; halaman login Member masih mock dan avatar inisial belum dari akun asli

**Cek akhir:**

- [ ] Apakah migrasi jalan dari nol?
- [ ] Apakah route Admin tanpa login ditolak, dan Admin biasa ditolak di route Super Admin?
- [ ] Apakah route Member tanpa login ditolak, dan Member ditolak di route Admin?
- [ ] Apakah password tersimpan sebagai hash dan tidak muncul di log?
- [ ] Apakah ada test untuk keempat hal di atas?

**Cek jalur:**

- [ ] Apakah ada field di skema yang tidak ada di `PRD.md` bagian 7? (Field yang datang dari desain, mis. kelas pada member, hanya boleh ada jika QD4 dijawab dan PRD diperbarui.)
- [ ] Apakah saya membuat API tarif, pendaftaran, atau pembayaran? (Itu Fase 7 dan 8.)
- [ ] Apakah saya mengubah tampilan di luar penyambungan login?

## Fase 7: API Pendaftaran, Visit, dan QR

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong: Q10, Q14.

- [ ] API pendaftaran member (validasi server, status Pending) dan status pendaftaran
- [ ] API Visit (validasi server, transaksi visit belum lunas)
- [ ] Pembuatan token QR acak, sekali pakai, dengan masa berlaku
- [ ] Sambungkan halaman Fase 1 dan Fase 2 (publik, Visit) ke API, hapus mock-nya

**Cek akhir:**

- [ ] Apakah validasi dilakukan di server, bukan hanya UI?
- [ ] Apakah pendaftaran baru selalu Pending dan Visit baru tidak otomatis lunas?
- [ ] Apakah token QR acak dan tidak berisi data pribadi?
- [ ] Apakah AC-01 terpenuhi dari ujung ke ujung?

**Cek jalur:**

- [ ] Apakah saya membuat persetujuan Admin, konfirmasi pembayaran, atau aktivasi membership? (Itu Fase 8.)
- [ ] Apakah saya menambah harga, tarif, atau perhitungan biaya? (Tarif membership sudah ditetapkan Q18/QD67; tarif Visit dan Private Training ditunda.)

## Fase 8: API Persetujuan, Membership, dan Pembayaran

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong: Q8 (sisa: pembatalan/refund), Q19 (Private Training: biaya/kuota/pembatalan), Q21 (kredensial Buat Member), QD5 (ambang akan berakhir). Q2/Q3/Q9 sudah dijawab 2026-12-17.

- [ ] API antrean pendaftaran, setujui/tolak dengan alasan
- [ ] API Buat Member oleh Admin: validasi server (field Q14), simpan member + akun berstatus Pending; kredensial sesuai Q21
- [ ] Konfirmasi pembayaran manual dan transaksi membership (nominal diisi Admin; tunai di camp untuk perpanjangan)
- [ ] Buat profil member dan membership aktif; perpanjangan (periode baru bulan kalender mulai setelah tanggal akhir periode lama, riwayat lama tetap) sesuai Q2/Q3
- [ ] API pengajuan perpanjangan member: kirim pengajuan Pending (paket, kelas), lihat status; hanya data milik member yang login (role Member)
- [ ] API verifikasi perpanjangan Admin: setujui/tolak dengan alasan, konfirmasi pembayaran; masa aktif dan pemasukan/cashflow **hanya** berubah setelah pembayaran dikonfirmasi; idempoten jika dipanggil dua kali; buat notifikasi in-app
- [ ] API pengajuan Private Training member: tanggal, waktu, jenis kelas, keterangan; status Pending; aturan biaya/pembayaran mengikuti Q19
- [ ] API verifikasi Private Training Admin: setujui/tolak dengan alasan; simpan admin dan waktu; buat notifikasi in-app
- [ ] API pusat verifikasi Admin: daftar seluruh pengajuan (pendaftaran, QR absensi, visit belum lunas, perpanjangan, Private Training), filter jenis/status, detail, keputusan; hanya role Admin/Super Admin
- [ ] API notifikasi in-app: daftar notifikasi milik member, status baca, pembuatan dari perubahan status pengajuan (tanpa WhatsApp/email, Q12)
- [ ] API verifikasi Visit: setujui/tolak, konfirmasi pembayaran, pemasukan visit, tandai token terpakai
- [ ] Daftar membership akan/sudah berakhir (Should), memakai ambang dari QD5
- [ ] Audit log persetujuan, pembayaran, Buat Member, Private Training, dan verifikasi
- [ ] Sambungkan halaman Fase 2 dan Fase 4 untuk pendaftaran, Buat Member, perpanjangan, Private Training, pusat verifikasi, membership, notifikasi, visit, dan scan Visit; hapus data mock terkait

**Cek akhir:**

- [ ] Apakah membership hanya aktif setelah disetujui **dan** lunas?
- [ ] Apakah pengajuan perpanjangan tidak mengubah masa aktif dan tidak mencatat pemasukan sebelum Admin mengonfirmasi pembayaran?
- [ ] Apakah konfirmasi pembayaran perpanjangan dua kali tidak membuat data, periode, atau pemasukan ganda?
- [ ] Apakah periode baru memakai bulan kalender dan mulai setelah tanggal akhir periode lama (Q2/Q3)?
- [ ] Apakah Buat Member oleh Admin selalu tersimpan Pending sampai disetujui dan pembayaran dikonfirmasi?
- [ ] Apakah Private Training dapat disetujui/ditolak dengan alasan dan hanya diakses Admin/pemiliknya?
- [ ] Apakah Member ditolak di endpoint Admin dan tidak bisa mengakses pengajuan/notifikasi member lain?
- [ ] Apakah klik setujui/verifikasi dua kali tidak membuat data atau pemasukan ganda?
- [ ] Apakah Visit tidak bisa disetujui tanpa pembayaran dikonfirmasi?
- [ ] Apakah QR tidak valid, kedaluwarsa, dan sudah terpakai ditolak?
- [ ] Apakah nominal, admin pengonfirmasi, dan waktu konfirmasi tersimpan di transaksi?
- [ ] Apakah AC-03, AC-04, AC-05, AC-08, AC-11, AC-12, AC-14, AC-15, dan AC-16 terpenuhi?

**Cek jalur:**

- [ ] Apakah saya menyentuh kelas, sesi, atau absensi? (Itu Fase 9.)
- [ ] Apakah saya membuat status baru di luar yang ada di BR-07 dan BR-13?
- [ ] Apakah saya menambah harga/tarif atau perhitungan biaya Private Training sebelum Q19 dijawab?
- [ ] Apakah saya membuat payment gateway/pembayaran online padahal di luar cakupan?

## Fase 9: API Kelas, Absensi, dan Kuota

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong: Q5, Q6, Q7, Q16, Q20 (kuota/absensi sesi LIBUR/Pindah Jadwal). Q9 sudah dijawab 2026-12-17.

- [ ] API CRUD sesi Boxing dan Muay Thai (kapasitas default 20, tidak bisa lebih)
- [ ] API perubahan jadwal Admin: tandai sesi asli LIBUR atau PINDAH JADWAL dengan tanggal/sesi/kelas pengganti, alasan, admin, dan waktu; validasi role Admin/Super Admin; simpan riwayat/audit log
- [ ] Aturan kuota dan absensi untuk sesi LIBUR/Pindah Jadwal sesuai Q20 (jangan mengarang sebelum dijawab)
- [ ] API notifikasi in-app untuk member terdampak saat perubahan jadwal dibuat/diperbarui
- [ ] Tampilkan perubahan jadwal dan sesi pengganti di dashboard Admin serta kalender/jadwal member (`/user`, `/user/jadwal`) beserta notifikasinya; hapus mock terkait
- [ ] Identifikasi member sesuai Q9 (sesi login Member, data hanya milik sendiri)
- [ ] Validasi absen: membership aktif, absensi ganda, kuota
- [ ] Buat QR absensi (Pending) dan reservasi kuota yang aman terhadap permintaan bersamaan
- [ ] Lepas kuota saat QR ditolak atau kedaluwarsa
- [ ] Verifikasi Admin untuk absensi: cek ulang membership, setujui/tolak, simpan admin dan waktu
- [ ] Koreksi absensi dengan alasan dan audit log
- [ ] Sambungkan halaman Fase 2 (absen) dan Fase 4 (sesi, perubahan jadwal, scan absensi, koreksi)

**Cek akhir:**

- [ ] Apakah ada test konkurensi (30 permintaan bersamaan, sesi kapasitas 20) dan hasilnya tidak pernah lebih dari 20?
- [ ] Apakah member tidak aktif ditolak, termasuk jika membership berakhir setelah QR dibuat?
- [ ] Apakah kuota kembali saat QR ditolak atau kedaluwarsa?
- [ ] Apakah approve dua kali tidak membuat absensi ganda?
- [ ] Apakah sesi LIBUR/PINDAH JADWAL beserta sesi pengganti dan alasannya tampil di dashboard Admin dan kalender member?
- [ ] Apakah member terdampak menerima notifikasi in-app dan tidak ada notifikasi ke kanal luar?
- [ ] Apakah hanya Admin/Super Admin yang dapat mengubah jadwal dan Member tidak bisa mengubah jadwal?
- [ ] Apakah aturan kuota/absensi mengikuti Q20?
- [ ] Apakah AC-05, AC-06, AC-07, AC-08, AC-13, dan AC-16 terpenuhi?

**Cek jalur:**

- [ ] Apakah saya mengerjakan dashboard atau keuangan? (Itu Fase 10.)
- [ ] Apakah saya menerapkan kuota Visit atau mengirim notifikasi ke kanal luar padahal Q6/Q12 tidak menjawab itu?
- [ ] Apakah saya mengarang aturan kuota/absensi sesi pengganti sebelum Q20 dijawab?
- [ ] Apakah mekanisme identifikasi member sesuai jawaban Q9?

## Fase 10: API Dashboard dan Keuangan

**Tanya dulu:** cek `docs/DECISIONS.md`; tanyakan yang masih kosong: Q15, QD1 (ekspor laporan), QD2 (isi lonceng), QD5 (pembanding persen), QD6 (akses keuangan).

Satu endpoint ringkasan per kartu dashboard agar tiap kartu bisa dimuat dan gagal sendiri-sendiri:

- [ ] API KPI: member aktif (per kelas), absensi bulan ini (per kelas), uang masuk (rincian renew/baru/visit), uang keluar, cashflow bersih, dan persen perubahan terhadap periode pembanding (QD5)
- [ ] API rekap absensi per minggu/bulan dengan filter kelas, plus total dan rata-rata
- [ ] API status member (aktif, akan berakhir, tidak aktif; jumlah dan persen)
- [ ] API uang masuk dan keluar per bulan (6 bulan/bulan ini)
- [ ] API kapasitas sesi hari ini (terisi per sesi, total, status penuh), dihitung dari data kuota yang sama dengan Fase 9; sesi LIBUR tidak dihitung sebagai kapasitas dan sesi pengganti mengikuti aturan Q20
- [ ] API jumlah antrean verifikasi (pendaftaran, QR absensi, visit belum lunas, perpanjangan, Private Training)
- [ ] API pemasukan per sumber (Membership Umum/Pelajar, Visit Umum/Pelajar)
- [ ] API member segera berakhir dengan jumlah total
- [ ] API pengeluaran (CRUD dengan audit log)
- [ ] API rekap pemasukan membership dan visit per kategori
- [ ] Cashflow bersih per periode (pemasukan terkonfirmasi − pengeluaran) dan riwayat transaksi; pastikan pemasukan perpanjangan baru muncul setelah pembayaran dikonfirmasi Admin
- [ ] Tampilkan penanda LIBUR/Pindah Jadwal dan sesi pengganti pada kartu/agenda dashboard Admin terkait
- [ ] Sambungkan halaman Fase 3 dan Fase 5, hapus semua data mock yang tersisa

**Cek akhir:**

- [ ] Apakah hanya transaksi terkonfirmasi yang masuk pemasukan?
- [ ] Apakah pemasukan perpanjangan baru muncul setelah pembayaran dikonfirmasi Admin dan masa aktif baru sudah benar (Q2/Q3)?
- [ ] Apakah ada test cashflow dengan data contoh yang cocok dengan hitungan manual?
- [ ] Apakah angka tiap kartu dashboard cocok dengan data mentah (termasuk jumlah per kelas yang dijumlahkan sama dengan total)?
- [ ] Apakah total "Pemasukan per sumber" sama dengan KPI Uang masuk, dan batang kapasitas sama dengan kuota di database?
- [ ] Apakah AC-09, AC-10, dan AC-12 terpenuhi?
- [ ] Apakah tidak ada data mock tersisa di kode produksi?

**Cek jalur:**

- [ ] Apakah saya menambah laporan, ekspor, atau saldo kas di luar `PRD.md`? (Ekspor hanya jika QD1 disetujui.)
- [ ] Apakah ada jenis transaksi selain membership dan visit?

## Fase 11: Pengujian Akhir

**Tanya dulu:** tidak ada.

- [ ] Test alur: daftar/Buat Member → aktivasi → absen → verifikasi
- [ ] Test alur: visit → verifikasi → pemasukan
- [ ] Test alur: pengajuan perpanjangan → verifikasi/pembayaran Admin → masa aktif baru + pemasukan (dan tidak berubah sebelum konfirmasi)
- [ ] Test alur: perubahan jadwal LIBUR/Pindah Jadwal → tampil di dashboard dan kalender member → notifikasi in-app
- [ ] Test alur: pengajuan Private Training → setujui/tolak dengan alasan → notifikasi in-app
- [ ] Test akses per role di semua route Admin dan Member (termasuk kartu keuangan sesuai QD6; Member hanya data sendiri)
- [ ] Bandingkan tampilan akhir dashboard dengan `docs/design/dashboard-admin.jpeg` di desktop, tablet, dan ponsel
- [ ] Pastikan tidak ada secret di repo
- [ ] Jalankan seluruh lint, typecheck, test, build

**Cek akhir:**

- [ ] Apakah setiap AC-01 sampai AC-16 punya test atau bukti tertulis?
- [ ] Apakah semua test lulus dan hasilnya dilaporkan apa adanya?

**Cek jalur:**

- [ ] Apakah saya menambah fitur baru saat menulis test?
- [ ] Apakah setiap test merujuk ke aturan (BR) atau kriteria (AC) di PRD, bukan perilaku karangan?

---

## Catatan Teknis yang Perlu Diingat

- Stack: Next.js 16.4.6 (App Router), React 19.3, TypeScript 5, Tailwind CSS 4.
- Database/ORM: PostgreSQL + Prisma (dipasang Fase 6).
- Package manager: npm 11.9.0; Node.js 24.21.0.
- Test: `node --test` bawaan Node; lint: ESLint 9 + `eslint-config-next`.
- Port dev: 3000 (default `next dev`).
- Sistem operasi pengembangan: Windows (win32).
- Deploy: Vercel + PostgreSQL terkelola (default, belum dikonfirmasi user).
- Fase 1–5 memakai data mock lewat satu lapisan akses data; diganti ke API di Fase 6–10.
- Keputusan 2026-12-17: Private Training masuk cakupan; login Member memakai email/username + password (Q9); perpanjangan tunai di camp dengan verifikasi Admin; opsi bayar online di UI hanya mock sesuai QD59 (cakupan payment gateway tidak berubah, QD53); periode perpanjangan bulan kalender mulai setelah tanggal akhir lama (Q2/Q3); perubahan jadwal memakai sesi asli LIBUR/Pindah Jadwal + sesi pengganti dengan notifikasi in-app; Buat Member berstatus Pending sampai disetujui dan lunas (QD51–QD56). Fitur-fitur ini belum diimplementasikan dan wajib selesai sampai database/API sebelum dinyatakan selesai.
- Animasi GSAP halaman Member memakai `gsap@3.15.1` yang sudah terpasang (dipakai di halaman user); tidak perlu dependency baru. Wajib menghormati `prefers-reduced-motion` dan tetap ringan di mobile.
- Database belum dipasang per 2026-12-17; Prisma/PostgreSQL masuk Fase 6. Pertanyaan terbuka baru: Q19 (biaya/kuota/pembatalan Private Training), Q20 (kuota/absensi sesi LIBUR/Pindah Jadwal), Q21 (kredensial Buat Member).
- Acuan tampilan Admin: `docs/design/dashboard-admin.jpeg`. Data mock memakai angka dari gambar itu. Gambar belum tersedia per 2026-12-03; perbandingan visual dashboard masih tertunda.
- Grafik utama dashboard FCC memakai Recharts yang sudah ada dari template Capitalio (`AreaChart`, `BarChart`, `PieChart`) dan komponen bersama `DashboardChartTooltip`; tidak ada dependency chart baru. Empat kartu KPI tidak memakai grafik mini; hanya label, ikon, angka, chip perubahan, rincian, dan panah detail. Tidak ada target progress Portfolio return karena PRD/TASKS tidak menetapkan angka target member.
- Grafik absensi `/dashboard/kelas` memakai blok shadcn dashboardblocks `@dashboardblocks/breakdown-01` (kode lokal di `web/src/components/dashboardblocks/`; registry `@dashboardblocks` ditambahkan ke `web/components.json`), bukan Recharts. `recharts@2.15.4` tetap dipakai grafik Capitalio; berkas chart dashboardblocks yang membutuhkan Recharts v3 tidak disertakan.
- Angka metrik `/dashboard/kelas` memakai komponen `CountUp` dari `@unlumen-ui/count-up` (kode lokal di `web/src/components/unlumen-ui/count-up.tsx`; registry `@unlumen-ui` ditambahkan ke `web/components.json`). Dependency yang ditambahkan: `motion@^15.0.3` dan `react-use-measure@^2.1.7`.
- `CountUp` juga dipakai untuk angka metrik dan nominal di seluruh halaman dashboard (QD78). Format Indonesia memakai `formatter`/`separator`; teks angka dalam deskripsi KPI memakai helper `web/src/components/fcc/dashboard/animated-text-numbers.tsx`. Angka sumbu dan tooltip grafik Recharts tetap dirender oleh Recharts.
- Semua dropdown di halaman dashboard memakai primitif `web/src/components/ui/dropdown-menu.tsx` (QD81): `SelectField` di `web/src/components/fcc/dashboard/page-ui.tsx` dipakai untuk form Member/Kelas/Keuangan dan filter kelas Member; dropdown akun admin di sidebar memakai komponen yang sama. `AnimatedDropdown` tetap dipakai halaman publik.
- Layout dashboard FCC memakai `DashboardLayout` Capitalio tanpa sidebar (`sidebar={null}`), dengan prop `className="bg-fcc-bg"` dan `surfaceClassName="bg-fcc-bg"` (QD20; `--fcc-bg: #ECECE8`); navigasi terdiri dari navbar utilitas full-width di atas (logo kiri; Pengaturan/Notifikasi/Unduh/avatar) dan dock tetap di bawah tengah untuk tab utama. Konten tetap FCC dan diberi ruang bawah agar tidak tertutup dock. Komponen Capitalio lama tetap ada; `DashboardLayout` hanya ditambah dukungan sidebar opsional.
- Navigasi `ExpandableTabs` memakai `framer-motion` dan `usehooks-ts` (dipasang 2026-12-05) untuk animasi label dan deteksi klik di luar. Ikon tab memakai `lucide-react`; logo brand memakai `src/app/icon.png` di navbar atas.
- Halaman `/dashboard/admin` dan `/dashboard/pengaturan` memakai data mock `web/src/lib/data/admin.ts`; simpan form hanya state lokal, tanpa API, autentikasi, atau aturan kata sandi baru (QD46).
- State dashboard: pratinjau `/dashboard?state=loading|empty|error`; normal `/dashboard` siap. Route dashboard dirender dinamis (`instant = false`) karena membaca query state.
- Smooth scroll: `lenis@1.3.30` (permintaan user 2026-12-15) dipasang global di root layout lewat `web/src/components/smooth-scroll.tsx`; semua halaman memakai Lenis, `allowNestedScroll: "smooth"`, reduced motion dihormati, dan sentuhan tetap native. Ini enhancement UI lintas fase, bukan fitur bisnis; tidak ada data/API/auth yang berubah (QD47).
- Tarif membership ditetapkan (Q18/QD67): Pelajar Rp 250.000/bulan, Dewasa (= kategori Umum) Rp 350.000/bulan; paket perpanjangan difilter sesuai kategori dan total dihitung otomatis. Tarif Visit dan Private Training masih ditunda; nominal transaksi Visit/Private Training diisi Admin.
- Tombol `Unduh laporan` tetap nonaktif sampai QD1 dijawab.
- Verifikasi QR dan konfirmasi pembayaran harus aman dipanggil dua kali.
- Pemeriksaan kuota harus di server/database, bukan di klien.
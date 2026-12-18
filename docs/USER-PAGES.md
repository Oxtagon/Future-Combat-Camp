# Halaman User (Mock UI)

Tanggal: 2026-12-09 (diperbarui 2026-12-15)  
Acuan: `docs/design/Login.png`, `Regist.png`, `member.png`, `visitor.png`, `Beranda.png`, `Jadwal.png`, `Riwayat.png`, `Profil.png`, `Materi.png`, `Member.png`, `Drawer.png`

Tanggal: 2026-12-09 (diperbarui 2026-12-12) · Acuan: `docs/design/Login.png`, `Regist.png`, `member.png`, `visitor.png`, `Beranda.png`, `Jadwal.png`, `Riwayat.png`, `Profil.png`, `Materi.png`, `Member.png`, `Drawer.png`


Semua halaman di bawah ini adalah **frontend dengan data mock**. `/login` adalah layar pilihan peran; `/login/register`, `/login/member`, dan `/login/visitor` adalah halaman publik baru dari desain terbaru. Folder route ketiganya berada di dalam `web/src/app/login/`, sehingga URL-nya memakai prefix `/login`. Belum ada autentikasi, API, database, atau QR asli; perhitungan tarif baru sebatas tampilan mock halaman Perpanjang (Q18/QD67). Keputusan produk yang belum final tetap merujuk ke `PRD.md` dan `docs/DECISIONS.md`.

## Route

| Route | Layar | Acuan | Isi dan interaksi |
| --- | --- | --- | --- |
| `/` | Halaman utama | `Login.png` | Redirect ke `/login`; tidak ada konten terpisah di akar situs. |
| `/login` | Masuk / pilih peran | `Login.png` | Logo Future Combat Camp, judul, tombol putih **Lanjut sebagai Member**, tombol glass **Lanjut sebagai Visitor**, dan tautan **Registrasi disini**. Latar Heatwave penuh sampai bawah dengan progressive blur; Member membuka `/login/member`, Visitor membuka `/login/visitor`, Registrasi membuka `/login/register`. |
| `/login/register` | Form Registrasi | `Regist.png` | Kartu glass berisi Nama Lengkap, Email, Nomor Telepon, Umur (pemilih tanggal lahir), Jenis Kelamin, Kelas, dan Kategori. Tombol Registrasi hanya menampilkan toast sukses mock; belum membuat akun. |
| `/login/member` | Masuk Member | `member.png` | Kartu glass dengan tombol kembali ke `/login`, Username/Email, dan Kata Sandi. Tombol Masuk membuka `/user` sebagai mock tanpa memeriksa kredensial; tautan Ubah kata sandi menampilkan toast. |
| `/login/visitor` | Form Visitor | `visitor.png` | Kartu glass dengan tombol kembali ke `/login`, berisi Nama Lengkap, Nomor Telepon, Umur (pemilih tanggal lahir), Jenis Kelamin, Kelas, dan Kategori. Tombol "Buatkan QR Absensi" (ikon `Barcode`) membuka pop-up QR contoh berlogo FCC dan berstatus menunggu verifikasi admin, tanpa token asli atau masa berlaku. |
| `/user` | Beranda | `Beranda.png` | Sapaan Karina, logo brand di tengah header (menggantikan jam), minggu 6–13 Des, ringkasan 3 sesi, pemilih sesi berupa kartu `PaymentMethods` (label + jam), QR Absen drawer, kartu membership dengan tombol Perpanjang, kartu Private Training bergaya kartu komunitas (ikon `Dumbbell` dalam lingkaran biru, judul, keterangan, tombol Ajukan), dan kartu komunitas dengan tombol Gabung yang membuka grup WhatsApp di tab baru. Pengumuman perubahan jadwal tidak tampil di Beranda; cukup di pemberitahuan (lonceng) dan halaman Jadwal. Detail sesi di bawah pemilih ikut berubah. Saat mount, konten diganti skeleton shadcn selama 650 ms. Notifikasi memakai `LiquidNotification`. Dock nav Beranda/Jadwal/Riwayat/Profil tampil di semua route user. |
| `/user/jadwal` | Jadwal | `Jadwal.png` | Kelas Muay Thai Sen · Rab · Jum, sesi 19.00–21.00 dan 21.00–23.00, kalender cue cell-to-card yang membuka agenda per tanggal, tautan Materi bergaya kartu profil; agenda hari ini menyediakan aksi Absen. |
| `/user/materi` | Materi | `Materi.png` | Kurikulum Boxing 12 pertemuan/4 minggu, toggle Boxing/Muay Thai, accordion materi. Tautan masuk dari Profil; topbar tanpa tombol kembali. |
| `/user/riwayat` | Riwayat Absensi | `Riwayat.png` | Ringkasan 2 hadir/1 tidak hadir/9 sisa, filter Semua/Hadir/Tidak hadir, kalender cue cell-to-card yang sama dengan legenda Hadir/Tidak hadir/Belum mulai di bawah tengah, navigasi bulan chevron (November/Desember), dan agenda per tanggal. |
| `/user/profil` | Profil | `Profil.png` | Avatar, kelas/status, kartu Keanggotaan dan Data diri (termasuk baris Kategori Umum/Pelajar), tautan Materi latihan, Keluar. Ikon pensil di topbar membuka bottom sheet Edit profil (Nama, Tanggal lahir, Kategori, No. HP, Email; simpan ke state lokal + toast). Tombol Perpanjang member dihapus dan Ajukan Private Training dipindah ke Beranda (QD60/QD68). |
| `/user/perpanjang` | Perpanjang Member | `Member.png` | Status member, paket 1/3/6 bulan sesuai kategori (Pelajar Rp 250.000/bulan, Umum/Dewasa Rp 350.000/bulan), pilihan kelas, dua metode pembayaran (tunai di camp/verifikasi admin dan online/verifikasi otomatis), total otomatis, tombol pembayaran mock. |

## Data dan komponen

- Data mock bersama: `web/src/lib/data/dummy.json` (profil, membership, jadwal, absensi Karina, dan daftar member). `user.ts`, `member.ts`, dan `classes.ts` membacanya; kurikulum, paket, dan kelas perpanjangan tetap di `user.ts` (QD47). Tanggal acuan halaman user dan dashboard adalah Rabu, 9 Des 2026.
- Shell halaman, topbar, bottom nav, dan toast: `web/src/components/fcc/user/user-shell.tsx`.
- Skeleton: `UserHomeSkeleton` di `web/src/components/fcc/user/user-home-skeleton.tsx` serta `UserScheduleSkeleton`, `UserMaterialSkeleton`, `UserHistorySkeleton`, `UserProfileSkeleton`, dan `UserRenewalSkeleton` di `web/src/components/fcc/user/user-page-skeletons.tsx`. Semua memakai `Skeleton` dan hook `useUserPageLoading` (`web/src/hooks/use-user-page-loading.ts`) dengan jeda mock 650 ms.
- Shell halaman publik (login, register, member, visitor; tanpa dock): `PublicPageShell` dan `PublicToast` di `web/src/components/fcc/user/public-shell.tsx`; latar Heatwave penuh sampai bawah. `/login` menambahkan progressive blur lima lapis.
- Komponen form publik bersama: `PublicFormPage`, `PublicField`, `PublicInput`, `PublicSelect`, `PublicDateField`, dan `PublicSubmitButton` di `web/src/components/fcc/user/public-form.tsx`. Pop-up QR visitor ada di `web/src/components/fcc/user/visitor-qr-sheet.tsx` dan memakai `MockQr` yang menyertakan logo FCC di tengah.
- Pemilih sesi Beranda: `PaymentMethods` di `web/src/components/ui/payment-methods.tsx`, adaptasi MIT dari Bigbull UI/21st.dev karena registry 21st memerlukan API key. Mendukung ikon node kustom, roving tabindex, navigasi keyboard panah/Home/End, dan state terpilih biru; sesi tetap dikendalikan lewat id.
- Notifikasi: `LiquidNotification` di `web/src/components/ui/liquid-glass-notification.tsx`, dipakai `UserToast` di `user-shell.tsx` dan `PublicToast` di `public-shell.tsx` dengan durasi 3600 ms. Logo brand penuh ditampilkan transparan tanpa background ikon.
- Kalender: `CellToCardCalendarExpansion` di `web/src/components/ui/cell-to-card-calendar-expansion.tsx`; sel tanggal membuka kartu agenda, legenda bisa diletakkan di bawah, dan navigasi bulan memakai chevron. Dipakai di Jadwal dan Riwayat.
- Smooth scroll: `SmoothScroll` di `web/src/components/smooth-scroll.tsx` dipasang di root layout (`web/src/app/layout.tsx`) dengan `lenis@1.3.30`; `allowNestedScroll: "smooth"`, `prefers-reduced-motion` dihormati, dan sentuhan tetap native.
- Aset logo: `/login` memakai `web/src/app/icon.png` (disajikan sebagai `/icon.png`). Halaman form publik `/login/register`, `/login/member`, dan `/login/visitor` memakai `web/public/brand/future-combat-camp.png`. Header `/user` dan notifikasi memakai `web/public/brand/future-combat-camp-logo.webp` (480×335, transparan, dioptimalkan). Semua halaman login memakai Plus Jakarta Sans lewat layout route masing-masing.
- Latar area user memakai komponen React Bits `Heatwave` di `web/src/components/Heatwave.tsx` dengan palette default; kartu header dan ringkasan Beranda memakai glass transparan. Topbar semua halaman user tidak memakai tombol kembali.
- Skala tipografi Beranda dibuat ringkas (nama/judul 18 px, angka sesi utama 44 px, metrik 20 px, label 10–13 px) dengan padding kartu yang dirapatkan agar pas di viewport pendek 1495×766 dan tetap aman di 390×1000.
- Header Beranda (sapaan, logo brand di tengah, notifikasi) dibuat sticky (`sticky top-0 z-50`); jam `16.00` dihapus dan diganti logo penuh transparan setinggi 28 px. Padding kiri-kanan section atas `px-6`; konten di section putih memakai `px-8` agar lebih lega (QD41). Terverifikasi tidak menutupi kartu membership dan tanpa overflow.
- Dock navigasi pengguna dirender di `web/src/app/user/layout.tsx`, sehingga tampil di semua halaman `/user/*`; dashboard Admin tidak memakainya. Tab aktif mengikuti route, sedangkan Materi dan Perpanjang menandai tab Profil.
- QR dekoratif: `web/src/components/fcc/user/mock-qr.tsx`.
- Drawer QR: `QrSheet` di `web/src/components/fcc/user/qr-sheet.tsx`, memakai `MockQr` dan komponen `Sheet` yang sudah ada di `web/src/components/ui/sheet.tsx`. Hanya dipasang dari Beranda; tidak ada markup drawer QR di halaman lain.
- Font halaman user: Plus Jakarta Sans lewat `web/src/app/user/layout.tsx`; tidak mengubah font dashboard Admin.

## Interaksi yang berfungsi (state lokal)

- Login: Member membuka `/login/member`, Visitor membuka `/login/visitor`, dan Registrasi membuka `/login/register`.
- Member: Masuk membuka `/user` sebagai mock; Ubah kata sandi menampilkan toast.
- Profil: tombol Keluar membuka `/login` sebagai mock; belum ada penghapusan sesi.
- Registrasi: validasi UI lalu toast sukses mock; belum membuat akun atau halaman status.
- Visitor: validasi UI lalu pop-up QR contoh; data yang diisi ditampilkan di pop-up.
- Beranda menampilkan skeleton 650 ms saat mount, lalu data mock dan interaksi aktif.
- Pilih sesi di Beranda; QR drawer menampilkan sesi yang dipilih.
- Filter riwayat.
- Toggle kurikulum dan accordion materi.
- Pilih paket, kelas, dan metode pembayaran perpanjangan.
- Tombol yang belum punya alur backend menampilkan toast: notifikasi kosong dan pembayaran. Tombol Keluar di Profil membuka `/login` sebagai mock tanpa menghapus sesi.
- `/user/profil`: baris Kategori (Umum/Pelajar) tampil di kartu Data diri; ikon pensil membuka bottom sheet Edit profil (Nama, Tanggal lahir, Kategori, No. HP, Email) yang menyimpan ke state lokal halaman + toast data contoh (QD68).

## Batasan dan keputusan yang masih terbuka

- **Q5/Q6/Q9/Q10 belum diputuskan.** `/login/member` hanya mock tampilan login; belum ada autentikasi, OTP, atau identifikasi member sesuai Q9. QR visitor hanya pola dekoratif; belum ada token, verifikasi, atau masa berlaku sesuai Q10. Form visitor tidak menerapkan kuota 20 karena Q6 belum dijawab. Q18 sudah diputuskan untuk tarif membership; tarif Visit dan Private Training tetap ditunda.
- **Umur memakai tanggal lahir.** Sesuai jawaban user 2026-12-10, field Umur di `/login/register` dan `/login/visitor` diisi lewat pemilih tanggal, bukan angka; tidak ada perhitungan umur. Q14 diperluas dengan field ini.
- **Tarif membership ditetapkan 2026-12-18 (Q18/QD67).** Halaman Perpanjang menyaring paket sesuai kategori member: Pelajar Rp 250.000/bulan dan Umum (Dewasa) Rp 350.000/bulan; harga tiap paket durasi dan Total dihitung otomatis. Tarif Visit dan Private Training masih ditunda (Q18/Q19). Tombol pembayaran hanya menampilkan notice berdasarkan metode yang dipilih (tunai/online), tanpa payment gateway; payment gateway masih di luar cakupan `PRD.md` bagian 2. Aturan periode/perpanjangan (Q2/Q3) belum diterapkan.
- **Materi Muay Thai belum punya isi.** Gambar hanya menyediakan kurikulum Boxing; tab Muay Thai menampilkan keadaan kosong dan tidak mengarang materi.
- **Materi tidak masuk bottom nav.** Bottom nav desain tetap 4 tab; tautan Materi diletakkan di kartu Keanggotaan Profil.
- **Akar situs mengarah ke login.** `/` redirect ke `/login`; halaman user tetap diakses lewat alur login mock, bukan dari tautan publik langsung.
- QR absen adalah pola dekoratif, bukan QR yang dapat dipindai. Verifikasi dan kuota tetap pekerjaan backend Fase 6.
# DECISIONS

> Catatan jawaban atas keputusan terbuka di `PRD.md` bagian 10 (Q1–Q18). Diisi saat agent bertanya "Tanya dulu" dan user menjawab.
> Jawaban kosong berarti **belum diputuskan**. Agent tidak boleh mengasumsikannya.

## Cara mengisi

- Satu baris per keputusan. Isi kolom **Jawaban** dan **Tanggal** setelah user menjawab.
- Jangan menghapus baris lama. Jika keputusan berubah, tambahkan baris di bagian "Perubahan Keputusan" di bawah.

## Keputusan

| Kode | Fase | Pertanyaan | Jawaban | Tanggal |
| --- | --- | --- | --- | --- |
| Q1 | 0 | Stack teknologi dan tempat deploy? | | |
| Q2 | 4 | Periode membership: satu bulan kalender atau 30 hari? | Satu bulan kalender. | 2026-12-17 |
| Q3 | 4 | Perpanjangan sebelum habis: periode baru mulai setelah tanggal akhir lama? | Ya, periode baru mulai setelah tanggal akhir periode lama. | 2026-12-17 |
| Q4 | 1 | Perlu unggah bukti pelajar atau cukup diverifikasi Admin? | Cukup diverifikasi Admin; tidak ada unggah bukti di form. | 2026-12-03 |
| Q5 | 2 | Jadwal kelas: hari, jam, dan jumlah sesi per hari? | | |
| Q6 | 2 | Apakah Visit memakai kuota 20 yang sama? | | |
| Q7 | 9 | Kuota ditahan saat QR dibuat atau saat Admin menyetujui? (Rekomendasi PRD: tahan selama QR pending.) | | |
| Q8 | 4 | Metode pembayaran, serta aturan pembatalan dan refund? | Perpanjangan: tunai di camp, diverifikasi Admin. Pembatalan/refund belum diputuskan. | 2026-12-17 |
| Q9 | 2 | Cara login/identifikasi Member (akun, telepon/OTP, nomor member)? | Email/username + password. | 2026-12-17 |
| Q10 | 2 | Masa berlaku QR absensi dan QR visit? | | |
| Q11 | 4 | Perangkat scan Admin (kamera HP, webcam, scanner)? | | |
| Q12 | 1 | Kanal pemberitahuan ke user (halaman status saja, atau WhatsApp/email)? | Halaman status saja; tanpa WhatsApp/email. | 2026-12-03 |
| Q13 | 3 | Login Admin memakai email atau username? | | |
| Q14 | 1 | Field wajib form pendaftaran apa saja? | Nama, email, telepon, umur (tanggal lahir), jenis kelamin, kategori, kelas. | 2026-12-10 |
| Q15 | 5 | Kategori pengeluaran apa saja, dan bukti berupa unggah file atau cukup catatan? | | |
| Q16 | 4 | Siapa yang boleh koreksi absensi: Admin atau hanya Super Admin? | | |
| Q17 | 1 | Acuan desain: ada logo, warna, atau contoh tampilan yang harus diikuti? | Admin: `docs/design/dashboard-admin.jpeg`. Halaman publik mengikuti bahasa visual yang sama. | 2026-12-03 |
| Q18 | Ditunda | Tarif ditunda: kapan dan bagaimana ditetapkan? Sementara, apakah nominal transaksi diisi manual oleh Admin? | | |
| Q19 | 8 | Private Training: apakah berbayar/masuk cashflow, ada kuota, dan bagaimana aturan pembatalannya? | | |
| Q20 | 9 | Perubahan jadwal: bagaimana kuota dan absensi pada sesi asli yang LIBUR/PINDAH JADWAL, dan apakah peserta otomatis pindah ke sesi pengganti? | | |
| Q21 | 4, 6, 8 | Buat Member oleh Admin: bagaimana kredensial login member dibuat (email + password awal diisi Admin atau undangan)? | | |
| QD1 | 3 | Tombol `Unduh laporan` ada di desain; apakah ekspor masuk cakupan? | | |
| QD2 | 3 | Ikon lonceng berisi apa? | Placeholder statis; belum ada panel notifikasi. | 2026-12-03 |
| QD3 | 3, 5 | Ikon pengaturan dan avatar berisi apa? | Placeholder statis; belum ada menu. | 2026-12-03 |
| QD4 | 1 | Member terikat satu kelas atau boleh ikut Boxing dan Muay Thai? | Satu kelas per member. | 2026-12-03 |
| QD5 | 3 | Ambang "Segera berakhir" 14 hari dan pembanding persen KPI? | Ambang 14 hari; persen dibandingkan dengan bulan lalu. | 2026-12-03 |
| QD6 | 3, 5 | Siapa yang boleh melihat kartu dan grafik keuangan di Dashboard? | Admin dan Super Admin. | 2026-12-03 |
| QD7 | 3 | Apa isi donat pada kartu member di dashboard? | Member Boxing 66, Member Muay Thai 56, Visit 14 (total 136). | 2026-12-04 |
| QD8 | 3 | Pola kartu Uang masuk di dashboard? | Area chart seperti kartu Absensi bulan ini, bukan alokasi Asset classes. | 2026-12-04 |
| QD9 | 3 | Pola kartu Absensi bulan ini di dashboard? | Bar chart seperti komponen Capitalio, bukan area chart. | 2026-12-04 |
| QD10 | 3 | Navigasi dashboard setelah sidebar dihapus? | `ExpandableTabs` horizontal di bawah topbar, ikon lucide, logo `Swords`. | 2026-12-05 |
| QD11 | 3 | Susunan topbar setelah navbar dipusatkan? | Navbar tunggal di tengah atas berisi logo, tab, ikon Unduh laporan, ikon Scan verifikasi, dan avatar; judul/subjudul/periode dihapus. | 2026-12-05 |
| QD12 | 3 | Posisi ikon Unduh laporan dan Scan verifikasi? | Unduh laporan masuk grup Pengaturan/Notifikasi (nonaktif); ikon Scan verifikasi dihapus; avatar tetap di ujung navbar. | 2026-12-05 |
| QD13 | 3 | Logo brand di navbar dashboard? | Ganti ikon lucide `Swords` dengan `src/app/icon.png` (logo Future Combat Camp). | 2026-12-05 |
| QD14 | 3 | Isi empat kartu KPI setelah feedback? | Hapus grafik mini dari keempat kartu KPI; pertahankan label, ikon, angka, chip perubahan, rincian, dan panah detail. | 2026-12-05 |
| QD15 | 3 | Posisi navbar dan logo setelah feedback? | Navbar menjadi dock tetap di bawah tengah; logo dihapus dari navbar; tab dan avatar tetap. | 2026-12-05 |
| QD16 | 3 | Posisi Pengaturan/Notifikasi/Unduh/avatar setelah feedback? | Dipisah ke navbar utilitas di atas; dock bawah hanya tab utama Dashboard/Member/Kelas/Verifikasi/Keuangan. | 2026-12-05 |
| QD17 | 3 | Bentuk navbar utilitas setelah feedback? | Full-width; logo `src/app/icon.png` di kiri; tab utilitas dan avatar di kanan. | 2026-12-05 |
| QD18 | 3 | Pemisahan pill utilitas di dalam navbar? | Tab utilitas digabung langsung ke navbar full-width tanpa pill terpisah; logo kiri, aksi kanan. | 2026-12-05 |
| QD19 | 3 | Warna latar dashboard setelah feedback? | Putih (`bg-white`). | 2026-12-05 |
| QD20 | 3 | Kontras latar dashboard setelah feedback? | Latar dashboard dibuat lebih gelap dari card, navbar, dan dock: `--fcc-bg: #ECECE8`; card/navbar/dock tetap putih. | 2026-12-05 |
| QD21 | 3, 4 | Tab Member diarahkan ke halaman apa setelah layout disambungkan? | Klik Member membuka `/dashboard/member` dengan layout FCC yang sama (navbar + dock); isi masih placeholder, konten member Fase 4 menyusul. | 2026-12-05 |
| QD22 | 3, 4, 5 | Halaman untuk ikon utama yang belum punya route? | Kelas, Verifikasi, dan Keuangan masing-masing mendapat route `/dashboard/kelas`, `/dashboard/verifikasi`, `/dashboard/keuangan` berisi placeholder dengan layout FCC yang sama; konten Fase 4–5 menyusul. | 2026-12-05 |
| QD23 | 4, 5 | Halaman Member/Kelas/Verifikasi/Keuangan memakai navbar tunggal dari gambar desain atau navbar dashboard yang sekarang? | Tetap navbar utilitas di atas + dock utama di bawah; gambar desain dipakai untuk isi halaman, bukan untuk mengganti navigasi. | 2026-12-05 |
| QD24 | 4, 5 | Isi keempat halaman dibuat statis atau interaktif? | Interaktif dengan data mock: filter, tab, pencarian, pilih baris, validasi form, dan simpan/setujui hanya mengubah state lokal. Tanpa API/logika bisnis; ekspor nonaktif (QD1), kamera placeholder (Q11), perpanjangan menunggu Q2/Q3, nominal transaksi diisi Admin (Q18). | 2026-12-05 |
| QD25 | 5 | Bentuk grafik Uang masuk dan keluar di halaman Keuangan? | Line/area chart bergaya chart Capitalio (latar titik, label bulan di bawah, legenda di bawah chart) dengan toggle "Semua bulan" (Jun–Nov) dan "Bulan ini" (mingguan November); tiga garis solid: uang masuk, uang keluar, dan keuntungan bersih berwarna biru; menggantikan bar chart. | 2026-12-05 |
| QD26 | 4 | Periode dan isi grafik absensi di halaman Kelas? | Batang bertumpuk member + visit dengan toggle "Bulan ini" (mingguan November) dan "Semua bulan" (Jun–Nov). Total November tetap 253 (Boxing) dan 219 (Muay Thai), termasuk visit 23 dan 24; data bulan lain hanya mock. | 2026-12-05 |
| QD27 | 5 | Setelah feedback, bagaimana kartu "Pemasukan per sumber" di halaman Keuangan? | Visit Umum + Visit Pelajar digabung menjadi satu batang "Visit" (Rp 13,0 jt); batang lebih tebal (h-5) dan jarak antarbatang dirapatkan (space-y-2.5). | 2026-12-06 |
| QD28 | 3 | Setelah feedback, apakah dashboard juga menggabungkan Visit Umum dan Visit Pelajar? | Ya, kartu "Pemasukan per sumber" di dashboard kini memakai tiga batang yang sama dengan halaman Keuangan; data digabung di `incomeSources`. | 2026-12-06 |
| QD29 | 3 | Setelah feedback dashboard, bagaimana visit ditampilkan dan apa pengganti donat member/visit? | Bar visit ditambahkan sebagai segmen bertumpuk pada bar Boxing dan Muay Thai di kartu Absensi; kartu donat "Member dan visit" dihapus dan kartu Absensi memakai lebar penuh. | 2026-12-06 |
| QD30 | 3 | Setelah feedback lanjutan, bagaimana susunan bar absensi dan kartu dashboard? | Visit menjadi bar sendiri (gabungan visit Boxing + Muay Thai) di samping bar Boxing dan Muay Thai; kartu "Uang masuk dan keluar" dihapus; kartu Kapasitas sesi naik ke samping Absensi per minggu. | 2026-12-06 |
| QD31 | 4 | Setelah feedback halaman Kelas, bagaimana bar visit dan border kartu grafik? | Visit menjadi bar sendiri di samping bar member (tidak bertumpuk) pada grafik absensi; kartu grafik tidak lagi `self-start` agar tingginya sama dengan kartu di sampingnya. | 2026-12-06 |
| QD32 | 2 | Atas permintaan user 2026-12-09, halaman user apa saja yang dibuat dari `docs/design`? | Semua layar user: `/user` (Beranda), `/user/jadwal`, `/user/materi`, `/user/riwayat`, `/user/profil`, dan `/user/perpanjang` (dari `Member.png`). QR Absen tetap drawer di Beranda; Materi ditautkan dari Profil karena bottom nav desain tetap 4 tab; Perpanjang ditautkan dari Beranda dan Profil. Semua data mock, tanpa login/API; harga tetap `Rp [HARGA]` dan pembayaran nonaktif (Q18). Detail route ada di `docs/USER-PAGES.md`. | 2026-12-09 |
| QD33 | 3 | Setelah feedback sidebar, bagaimana navigasi Admin di PC dan mobile? | `FccSidebar` dipakai di PC (mulai `md`); dock bawah hanya tampil di mobile. Topbar utilitas tetap; sidebar berisi navigasi utama, aksi cepat, dan info member. | 2026-12-09 |
| QD34 | 2 | Feedback 2026-12-09 pada `/user`: di halaman mana dock navigasi pengguna ditampilkan? | Dock navigasi pengguna tampil di seluruh halaman `/user/*` (Beranda, Jadwal, Riwayat, Profil, Materi, Perpanjang), bukan hanya Beranda. Area dashboard Admin tidak memakai dock ini. Tab aktif mengikuti route; Materi dan Perpanjang menandai tab Profil. | 2026-12-09 |
| QD35 | 2 | Feedback visual 2026-12-09 pada `/user`: bagaimana latar, kartu, dock, dan tombol kembali? | Latar area user memakai komponen React Bits **Heatwave** (`web/src/components/Heatwave.tsx`) dengan palette default `#4a3a9c`, `#8eb2ea`, `#6e8c3c`, `#d6f2ef`, `#f2d48c`. Kartu header dan ringkasan Beranda memakai glass transparan (border putih, blur, saturasi). Dock diperkecil menjadi maksimal 360 px dengan ikon aktif berbentuk lingkaran; tombol kembali dihapus dari semua topbar halaman user, navigasi lewat dock. | 2026-12-09 |
| QD36 | 2 | Feedback 2026-12-09 pada `/user/profil`: bagaimana penambahan edit profil tahap pertama? | Ikon pensil diletakkan di kanan topbar Profil dengan gaya tombol bulat glass. Klik menampilkan toast placeholder; form dan penyimpanan edit belum dibuat karena field dan alur edit belum diputuskan. | 2026-12-09 |
| QD37 | 2 | Feedback 2026-12-10 pada `/user`: bagaimana ukuran teks Beranda? | Skala tipografi Beranda dikecilkan dan padding kartu dirapatkan: nama/judul 18 px, angka sesi utama 44 px, metrik 20 px, label 10–13 px. Pada 1495×766 halaman pas tanpa scroll dan kartu membership berakhir di atas dock; pada 390×1000 tidak ada overflow horizontal maupun vertikal. | 2026-12-10 |
| QD38 | 2 | Permintaan 2026-12-10: di mana markup QR Absen diletakkan? | Drawer QR dipindahkan dari `web/src/app/user/page.tsx` ke komponen bersama `QrSheet` di `web/src/components/fcc/user/qr-sheet.tsx`. Beranda memakai komponen itu; tidak ada markup QR duplikat di halaman user lain. | 2026-12-10 |
| QD39 | 2 | Feedback 2026-12-10 pada `/user`: bagaimana sticky header dan padding kiri-kanan? | Header Beranda dibuat sticky (`sticky top-0 z-50`) sehingga mengikuti scroll; padding kiri-kanan diperbesar dari `px-4` menjadi `px-6` di section atas dan konten bawah agar lebih lega. Terverifikasi pada 1495×766 (sticky aktif, header tetap di atas saat scroll) dan 390×1000 (tidak ada overflow horizontal). | 2026-12-10 |
| QD40 | 2 | Permintaan 2026-12-10: halaman login user dibuat dari `docs/design/Login.png`; bagaimana bentuk dan alurnya? | Halaman publik `/login` dibuat mengikuti `Login.png`: logo Future Combat Camp diekstrak dari desain ke `web/public/brand/future-combat-camp.png`, judul "Selamat datang di Future Combat Camp", tombol putih "Lanjut sebagai Member", tombol glass "Lanjut sebagai Visitor", dan tautan "Registrasi disini". Latar memakai Heatwave palette yang sama sampai bawah, ditutup progressive blur lima lapis dari bawah agar teks tetap terbaca. Tombol Member mengarah ke `/user` sebagai mock; Visitor dan Registrasi menampilkan toast. Tidak ada form/OTP, registrasi, atau backend karena Q9 dan alur registrasi belum diputuskan. | 2026-12-10 |
| QD41 | 2 | Feedback 2026-12-10 pada `/user`: bagaimana padding kiri-kanan konten di section putih? | Padding kiri-kanan konten di dalam section putih Beranda ditambah dari `px-6` menjadi `px-8` (24 → 32 px). Kartu sesi, QR, dan membership ikut menyempit; tinggi halaman tetap pas di 1495×766 tanpa scroll dan tidak ada overflow horizontal di 390×1000. Section gelap atas tetap `px-6` sesuai QD39 karena feedback hanya menunjuk konten putih. | 2026-12-10 |
| QD42 | 1, 2 | Permintaan 2026-12-10: halaman register, member, dan visitor dari `Regist.png`, `member.png`, dan `visitor.png`; bagaimana bentuk dan alurnya? | Tiga route publik baru: `/login/register` (Form Registrasi), `/login/member` (masuk member), dan `/login/visitor` (Form Visitor). Ketiganya memakai Heatwave, logo, kartu glass, dan shell publik yang sama dengan `/login`. Tombol `/login` diarahkan ke Member → `/login/member`, Visitor → `/login/visitor`, Registrasi → `/login/register`. Form registrasi mengikuti desain: Nama, Email, Nomor Telepon, Umur (pemilih tanggal lahir), Jenis Kelamin, Kelas, Kategori; submit hanya menampilkan toast sukses mock dan belum membuat akun. Login member memakai Username/Email + Kata Sandi; Masuk mengarah ke `/user` sebagai mock dan "Ubah kata sandi" menampilkan toast. Form visitor memakai Nama, Nomor Telepon, Umur (pemilih tanggal lahir), Jenis Kelamin, Kelas, Kategori; tombol QR Absensi membuka drawer QR contoh dengan status menunggu verifikasi admin, tanpa token asli atau masa berlaku. `/user/perpanjang` dipertahankan. Semua tanpa autentikasi, API, OTP, atau tarif; Q9 dan Q10 tetap terbuka. | 2026-12-10 |
| QD43 | 1, 2 | Permintaan 2026-12-10: halaman utama aplikasi. | Akar `/` redirect ke `/login`; route login tetap `/login` dan seluruh tautan internal yang sudah ada tidak berubah. | 2026-12-10 |
| QD44 | 2 | Page feedback 2026-12-10 pada `/user`: bagaimana skeleton setiap elemen? | Beranda menampilkan `UserHomeSkeleton` berbasis `Skeleton` shadcn selama 650 ms saat mount sebagai mock loading, mencakup header, strip minggu, ringkasan, kartu sesi, QR, dan membership; setelah itu data mock tampil. Dock navigasi tetap tampil karena berada di layout. | 2026-12-10 |
| QD45 | 1, 2 | Permintaan 2026-12-10: logo pada halaman login. | Logo utama di `/login` memakai `web/src/app/icon.png` (route `/icon.png`) dengan ukuran 97×64 seperti sebelumnya, menggantikan `future-combat-camp.png`. Halaman form di bawah `/login/*` belum diubah dan tetap memakai logo lama. | 2026-12-10 |
| QD46 | 3, 5 | Feedback 2026-12-10 pada `/dashboard`: ikon sidebar sesuai `Beranda.png`, halaman Admin, dan halaman Pengaturan? | Ikon navigasi memakai ikon dock Beranda: Dashboard `House`, Member `UserRound`, Kelas `CalendarDays`, Verifikasi `QrCode`, Keuangan `Wallet`; ikon yang sama dipakai dock mobile. Avatar "AD" membuka `/dashboard/admin` berisi profil admin mock (nama, email/username, role, status, tombol Keluar placeholder). Tab Pengaturan membuka `/dashboard/pengaturan` berisi form profil admin dan ganti kata sandi; simpan hanya mengubah state lokal, tanpa API, autentikasi, atau aturan kata sandi baru. Data mock di `web/src/lib/data/admin.ts`. | 2026-12-10 |
| QD48 | 2 | Page feedback 2026-12-17 pada `/user/perpanjang`: bagaimana dua opsi pembayaran? | Dua metode di bagian "Metode pembayaran": **Tunai di camp** (ajukan pembayaran, diverifikasi admin) dan **Pembayaran online** (verifikasi otomatis). Hanya UI mock berbasis state lokal; nominal tetap `Rp [HARGA]` (Q18) dan aksi hanya toast. Payment gateway masih di luar cakupan `PRD.md` bagian 2; Q8 (pembatalan/refund) dan Q18 tetap terbuka. Implementasi pembayaran online sungguhan memerlukan keputusan user untuk mengubah cakupan PRD. | 2026-12-17 |
| QD49 | 2 | Page feedback 2026-12-17 pada `/login/visitor`: QR absensi dengan logo dan pop-up? | `MockQr` menampilkan logo FCC (`/icon.png`) di tengah QR. QR visitor dibuka sebagai pop-up tengah setelah form valid, menggantikan drawer bawah; tetap pola dekoratif tanpa token atau masa berlaku (Q10). | 2026-12-17 |
| QD50 | 2 | Page feedback 2026-12-17: tombol back di form visitor dan member? | Tombol kembali bulat di kiri atas header form, mengarah ke `/login`; dipasang di `/login/visitor` dan `/login/member`. Form registrasi tidak diubah. | 2026-12-17 |
| QD51 | 6–11 | Permintaan pengembangan 2026-12-17: daftar fitur baru dan urutan pengerjaan? | Setelah audit, user memilih memperbarui PRD/TASKS dulu. Fitur baru: animasi GSAP halaman Member, Buat Member oleh Admin, penanda jadwal LIBUR/PINDAH JADWAL beserta sesi pengganti dan notifikasi in-app, pengajuan perpanjangan oleh Member, pengajuan Private Training, pusat verifikasi Admin, pembaruan masa aktif/cashflow hanya setelah pembayaran dikonfirmasi Admin, kontrol akses role Admin/Member, dan integrasi database. Semua fitur wajib selesai sampai database/API sebelum dinyatakan selesai; belum diimplementasikan per 2026-12-17. | 2026-12-17 |
| QD52 | 2, 6, 8, 9 | Permintaan 2026-12-17: bagaimana login/identifikasi Member? | Mengikuti Q9: email/username + password; password di-hash; sesi aman; Member hanya mengakses data miliknya sendiri; endpoint Admin menolak role Member dan endpoint Member menolak role Admin. | 2026-12-17 |
| QD53 | 2, 4, 8 | Permintaan 2026-12-17: bagaimana alur perpanjangan membership? | Member mengirim pengajuan (paket dan kelas) melalui aplikasi, membayar tunai di camp, lalu menunggu verifikasi Admin. Hanya tunai di camp; opsi Pembayaran online dari QD48 dihapus/dinonaktifkan. Masa aktif dan pemasukan/cashflow hanya diperbarui setelah Admin mengonfirmasi pembayaran (nominal diisi Admin). Periode baru memakai bulan kalender mulai setelah tanggal akhir periode lama (Q2/Q3). | 2026-12-17 |
| QD54 | 4, 9 | Permintaan 2026-12-17: bagaimana perubahan jadwal kelas? | Admin menandai sesi asli LIBUR atau PINDAH JADWAL dengan alasan; untuk PINDAH JADWAL wajib mengisi tanggal, sesi, dan kelas pengganti. Informasi tampil jelas di dashboard Admin dan kalender member, dan member terdampak menerima notifikasi in-app (tanpa WhatsApp/email sesuai Q12). Aturan kuota/absensi sesi asli menunggu Q20. | 2026-12-17 |
| QD55 | 4, 8 | Permintaan 2026-12-17: bagaimana Buat Member oleh Admin? | Admin mengisi form dengan field Q14 (nama, email, telepon, tanggal lahir, jenis kelamin, kategori, kelas); data berstatus Pending sampai Admin menyetujui dan mengonfirmasi pembayaran, mengikuti alur AC-03. Cara pembuatan kredensial login member menunggu Q21. | 2026-12-17 |
| QD56 | 4 | Permintaan 2026-12-17: animasi GSAP halaman Member? | Animasi GSAP interaktif, smooth, dan modern pada halaman Member tanpa mengganggu performa maupun tampilan mobile/tablet/desktop; menghormati `prefers-reduced-motion`; memakai `gsap` yang sudah terpasang. | 2026-12-17 |
<<<<<<< HEAD
| QD57 | 4 | Page feedback 2026-12-17 pada `/dashboard/verifikasi`: fitur apa yang dipertahankan? | Top card hanya berisi pindai kamera dan scan barcode/input kode unik atau nomor WhatsApp; pratinjau QR berputar dihapus. Kartu antrean/tab di kiri dihapus atas feedback user. Panel detail tetap tampil setelah kode/nomor ditemukan. Catatan: daftar antrean pusat verifikasi (FR-21) hilang dari halaman ini; perlu keputusan apakah PRD diperbarui atau daftar dipindah halaman lain. | 2026-12-17 |
| QD58 | 4 | Page feedback 2026-12-17 pada `/dashboard/kelas`: bagaimana merapikan layout? | Kartu pada grid Perubahan jadwal dan grid Koreksi absensi disamakan tingginya dengan kartu pasangannya (hapus `self-start`), kolom grid Perubahan jadwal diselaraskan dengan grid Sesi hari ini/Absensi, dan badge jumlah perubahan dibuat tidak turun baris. Tidak ada data atau fitur yang diubah. | 2026-12-17 |
| QD59 | 2 | Page feedback 2026-12-18 pada `/user/perpanjang`: dua opsi pembayaran? | "Metode pembayaran" menampilkan dua opsi: **Tunai di camp** (bayar di camp, diverifikasi admin) dan **Bayar online** (UI mock, tanpa payment gateway). Hanya state lokal dan toast; nominal tetap `Rp [HARGA]` (Q18); masa aktif tetap baru berubah setelah admin mengonfirmasi pembayaran (BR-09/AC-12). Cakupan payment gateway di `PRD.md` bagian 2 tidak berubah. | 2026-12-18 |
| QD60 | 2 | Page feedback 2026-12-18 pada `/user/profil`: tombol Perpanjang dan lokasi Private Training? | Tombol "Perpanjang member" dihapus dari Profil; tombol "Ajukan Private Training" dipindah ke Beranda `/user` di dalam kartu membership (di bawah progress, dekat tombol Perpanjang). Profil kini berisi Keanggotaan (termasuk Materi latihan), Data diri, dan Keluar. Tidak ada data atau aturan baru. | 2026-12-18 |
| QD61 | 2 | Page feedback 2026-12-18 pada `/user`: bar Private Training dan tautan Gabung? | Tautan "Ajukan Private Training" dipindah keluar dari kartu membership menjadi bar tersendiri di bawah kartu membership; tombol "Gabung" pada kartu komunitas membuka `https://chat.whatsapp.com/FV19ASpCJUzKXXFUwM5RrA` di tab baru (`rel="noopener noreferrer"`). Tidak ada data atau aturan baru. | 2026-12-18 |
| QD62 | 2 | Page feedback 2026-12-18 pada `/user`: pengumuman jadwal dan tampilan tautan Private Training? | Banner perubahan jadwal (LIBUR/PINDAH JADWAL) dihapus dari Beranda; informasi tetap tersedia di pemberitahuan (lonceng) dan halaman Jadwal. Tautan "Ajukan Private Training" awalnya diberi ikon `Dumbbell`. Tidak ada data atau aturan baru. | 2026-12-18 |
| QD63 | 2 | Page feedback lanjutan 2026-12-18 pada `/user`: bentuk bar Private Training? | Bar "Ajukan Private Training" disamakan dengan kartu "Join komunitas FCC": ikon `Dumbbell` dalam lingkaran biru di kiri, judul "Private Training" dengan keterangan "Pilih tanggal, waktu, dan jenis kelas", dan tombol "Ajukan" di kanan; seluruh bar menaut ke `/user/private-training`. Tidak ada data atau aturan baru. | 2026-12-18 |
| QD64 | 5 | Page feedback 2026-12-18 pada `/dashboard/keuangan`: kartu form Catat pengeluaran? | Kartu form "Catat pengeluaran" di grid halaman Keuangan dihapus; pencatatan pengeluaran tetap dilakukan lewat sheet yang dibuka dari ikon pencatatan di header. Kartu "Riwayat transaksi" kini memakai lebar penuh. Tidak ada perubahan data, field, atau aturan. | 2026-12-18 |
| QD65 | 3 | Page feedback 2026-12-18 pada `/dashboard`: kartu, antrean verifikasi, pemasukan private, dan KPI mobile? | Kartu "Segera berakhir" dan "Kapasitas sesi hari ini" dihapus beserta data mocknya; kartu Absensi memakai lebar penuh. Antrean verifikasi menjadi tiga jenis: Verifikasi pendaftaran (3), Verifikasi perpanjangan (2), dan Verifikasi private (2), sesuai jumlah item pending di `verificationItems`. Kartu "Pemasukan per sumber" mendapat bar "Private Training" (mock Rp 4 jt, warna token `visit-student`); nominal Membership Umum diturunkan menjadi Rp 20 jt agar total tetap Rp 48,5 jt dan sama dengan KPI/Keuangan. KPI di ponsel memakai grid 2 kolom: Member aktif + Absensi bulan ini, lalu Uang masuk + Uang keluar. Tarif dan aturan Private Training (Q18/Q19) tetap terbuka. | 2026-12-18 |
=======
| QD57 | 4 | Permintaan 2026-12-18: halaman Jadwal dashboard ditempatkan di mana? | Route baru `/dashboard/jadwal`, masuk menu sidebar dan diberi tautan dari halaman Kelas; dock mobile tetap 5 tab. | 2026-12-18 |
| QD58 | 4 | Permintaan 2026-12-18: nama coach yang mengajar diambil dari mana? | Tambah field `coach` pada data sesi mock (`ClassSession`), belum entitas/database coach. Contoh: Coach Arif, Coach Sinta, Coach Rani, Coach Dimas. | 2026-12-18 |
| QD59 | 4 | Permintaan 2026-12-18: rentang dan isi Gantt Jadwal? | Tampilan mingguan dengan baris per coach; tiap bar adalah sesi pada tanggal tersebut dengan label kelas dan jam; memakai Kibo UI Gantt (`npx shadcn add @kibo-ui/gantt`). Hari mengikuti pola data mock yang ada (Muay Thai Sen/Rab/Jum, Boxing Sel/Kam/Sab). | 2026-12-18 |
| QD60 | 3 | Feedback 2026-12-18 pada `/dashboard`: kartu yang dihapus dan susunan KPI mobile? | Hapus kartu `Kapasitas sesi hari ini` dan `Pemasukan per sumber`; kartu Absensi memakai lebar penuh, kartu Antrean verifikasi dan Segera berakhir berdampingan dua kolom; grid empat kartu KPI 2x2 di mobile dengan teks dan ikon lebih kecil. | 2026-12-18 |
| QD61 | 2 | Feedback 2026-12-18 pada `/user`: bagaimana kalender Beranda? | Ganti strip minggu lama dengan `@kibo-ui/mini-calendar` bertema glass Heatwave; tampilkan semua tanggal bulan berjalan (31 hari) dalam satu strip yang dapat digeser horizontal di mobile tanpa tombol panah; label bulan `Desember 2026` diletakkan di tengah atas hari; penanda sesi tetap pada 7, 9, dan 11 Des. | 2026-12-18 |
| QD62 | 2 | Feedback 2026-12-18 pada `/user`: bagian mana dari drawer QR Absen yang dihapus dan bagaimana perilakunya? | Hapus judul/deskripsi yang terlihat, tombol tutup, dan catatan bawah; pertahankan grab handle serta teks aksesibilitas tersembunyi; isi drawer dapat digulir vertikal saat melebihi tinggi viewport. | 2026-12-18 |
| QD63 | 2 | Feedback 2026-12-18 pada `/user`: bagaimana drawer QR Absen dikontrol dengan sentuhan? | Drawer dapat ditarik turun dengan sentuhan untuk ditutup (berdasarkan jarak atau kecepatan), kembali ke posisi semula bila tarikan kurang, dan isi drawer tetap dapat digulir dengan sentuhan. | 2026-12-18 |
>>>>>>> e3b047b6054da48ef8458e37af9869062f414991

## Keputusan Desain Fase 1

Gambar `docs/design/dashboard-admin.jpeg` belum tersedia saat implementasi dimulai. Nilai token di bawah adalah perkiraan dari deskripsi **Acuan Desain** di `TASKS.MD`; perbarui setelah gambar asli diperiksa.

| Token | Nilai | Pemakaian |
| --- | --- | --- |
| Latar halaman | `#ECECE8` | Lebih gelap dari card/navbar/dock (QD20) |
| Permukaan kartu | `#FFFFFF` | Kartu, form, panel |
| Teks utama | `#171717` | Judul dan angka |
| Teks sekunder | `#6B6B6B` | Subjudul, label |
| Garis | `#E7E5E0` | Border tipis |
| Boxing | `#E23E8C` | Pink/magenta |
| Muay Thai | `#3B6EF6` | Biru |
| Member aktif | `#1F9D61` | Hijau |
| Akan berakhir | `#E8A317` | Kuning/oranye |
| Tidak aktif | `#8A8A8A` | Abu |
| Uang masuk | `#0E8F7E` | Teal |
| Uang keluar | `#E9782E` | Oranye |
| Visit Umum | `#5B2A86` | Ungu tua |
| Visit Pelajar | `#B58AD9` | Ungu muda |
| Membership Umum | `#0F6B5E` | Teal tua |
| Membership Pelajar | `#8FD3C7` | Teal muda |
| Naik | `#1F9D61` | Positif |
| Turun | `#D64545` | Negatif |
| Radius kartu | `1.75rem` | Sudut membulat besar |
| Bayangan | `0 1px 2px rgb(0 0 0 / 0.04), 0 16px 40px rgb(0 0 0 / 0.05)` | Halus |
| Font judul | Geist Sans | Geometris |
| Font isi | Inter | Teks dan form |

**Grafik:** dashboard FCC memakai Recharts yang sudah ada dari template Capitalio (`AreaChart`, `BarChart`, `PieChart`) dan komponen bersama `DashboardChartTooltip`; tidak ada dependency chart baru. Empat kartu KPI tidak memakai grafik mini (QD14); grafik utama tetap di kartu Absensi per minggu, Uang masuk dan keluar, serta donat member. Tidak ada target progress Portfolio return karena PRD/TASKS tidak menetapkan angka target member.

## Catatan Implementasi Fase 3

- Dashboard dikerjakan lebih dulu atas permintaan user. Halaman login Admin belum dibuat; user memilih **Dashboard saja**, sehingga Q13 tetap kosong dan login ditunda ke Fase 6.
- State per kartu dapat dipratinjau di `/dashboard?state=loading`, `?state=empty`, atau `?state=error`; `/dashboard` normal menampilkan data contoh.
- Atas permintaan user, dashboard memakai **navbar utilitas full-width di atas** dengan logo `src/app/icon.png` di kiri serta tab Pengaturan/Notifikasi, ikon `Unduh laporan` nonaktif, dan avatar Admin di kanan. Tab utilitas menyatu langsung ke navbar tanpa pill terpisah. Tab utama Dashboard/Member/Kelas/Verifikasi/Keuangan berada di **dock tetap bawah tengah**. Blok judul/subjudul/periode terpisah dan ikon Scan verifikasi dihapus. Konten dashboard diberi ruang bawah agar tidak tertutup dock. Latar dashboard memakai `bg-fcc-bg` (`#ECECE8`), lebih gelap dari card/navbar/dock yang putih (QD20). `DashboardLayout` Capitalio dipakai dengan `sidebar={null}`; komponen lama tetap ada dan hanya ditambah dukungan sidebar opsional. Navigasi memakai `framer-motion` dan `usehooks-ts`.
- `docs/design/dashboard-admin.jpeg` masih belum tersedia. Angka yang ditetapkan di `TASKS.MD` sudah dipakai; nilai bulanan Jun–Okt dan pecahan mingguan November adalah mock turunan sampai gambar asli diperiksa.
- Atas feedback user 2026-12-09, `FccSidebar` (sidebar kiri bergaya Watermelon) dipakai di PC mulai breakpoint `md`; dock bawah tetap di mobile dan disembunyikan di PC. Sidebar berisi navigasi utama, aksi cepat, dan info member. Kode ada di `web/src/components/fcc/dashboard/sidebar.tsx` dan disambungkan lewat `FccDashboardLayout` (QD33).
- Dashboard memakai data mock dari `web/src/lib/data/dashboard.ts`; tidak ada autentikasi, API, atau perhitungan server. Route `/dashboard` dirender dinamis (`instant = false`) karena membaca query state.
- Kartu KPI tidak memakai grafik mini (QD14); angka tetap dari lapisan data mock. Uang masuk memakai area chart seperti Absensi bulan ini dengan seri pemasukan bulanan yang sudah ada; tidak ada tarif atau perhitungan baru.
- Donat kartu member diubah menjadi komposisi Member Boxing/Member Muay Thai/Visit atas feedback user 2026-12-04. Angka 66 dan 56 berasal dari rincian KPI Member aktif; angka 14 berasal dari rincian Visit. Tidak ada field atau angka baru di luar data mock.

## Catatan Implementasi Fase 4–5 (UI halaman desain)

- Atas permintaan user 2026-12-05, konten placeholder diganti halaman desain: `/dashboard/member` (`docs/design/Member.png`), `/dashboard/kelas` (`Kelas.png`), `/dashboard/verifikasi` (`Verifikasi.png`), dan `/dashboard/keuangan` (`Keuangan.png`). Navbar utilitas atas + dock bawah tetap dipakai (QD23), bukan navbar tunggal di gambar.
- Data mock berada di `web/src/lib/data/member.ts`, `classes.ts`, `verification.ts`, dan `finance.ts`; angka yang terlihat pada gambar disalin. Tidak ada API, database, atau perhitungan bisnis.
- Interaksi hanya state lokal: filter/pencarian/pilih member, ganti kelas/sesi, validasi kapasitas 1–20, koreksi absensi dengan alasan, tab antrean + cari kode + setujui/tolak, filter transaksi, dan catat pengeluaran (QD24). Aksi sukses menampilkan notice "data contoh".
- Batasan yang tetap: ekspor nonaktif (QD1), kamera placeholder (Q11), Perpanjang tidak membuat periode baru (Q2/Q3), nominal transaksi dan pengeluaran diisi Admin tanpa tarif otomatis (Q18), dan kategori pengeluaran baru diambil dari teks desain sampai Q15 final.
- Grafik Keuangan diganti menjadi line/area chart tiga seri dengan toggle "Semua bulan" (Jun–Nov, `financeMonthly`) dan "Bulan ini" (mingguan November, `moneyThisMonth`), sesuai feedback user 2026-12-05 (QD25). Ketiga garis solid: uang masuk (hijau), uang keluar (oranye), dan keuntungan bersih (biru, `--fcc-muaythai`); keuntungan dihitung dari `income - expense` hanya untuk tampilan. Gaya mengikuti chart Capitalio: latar titik, label bulan di bawah chart, legenda di bawah chart. Kedua dataset berjumlah sama: masuk Rp 48,5 jt dan keluar Rp 21,2 jt untuk November; dataset enam bulan berjumlah Rp 258,1 jt dan Rp 125,1 jt.
- Grafik absensi Kelas memakai dua bar terpisah per periode: member kelas dan visit, dengan toggle "Bulan ini" (mingguan November) dan "Semua bulan" (Jun–Nov). Total November tetap sama dengan angka desain (253 Boxing, 219 Muay Thai), termasuk visit 23 dan 24. Data Jun–Okt hanya mock (QD26, QD31).
- Kartu "Pemasukan per sumber" di dashboard dan Keuangan digabung menjadi tiga batang: Membership Umum, Membership Pelajar, dan Visit (Visit Umum + Visit Pelajar = Rp 13,0 jt). Penggabungan dilakukan di `incomeSources` (`lib/data/dashboard.ts`) agar kedua halaman konsisten. Batang di Keuangan memakai `h-5` dengan jarak baris `space-y-2.5` (QD27–QD28, feedback user 2026-12-06). **Update 2026-12-18:** ditambah batang keempat "Private Training" (mock Rp 4 jt); Membership Umum disesuaikan menjadi Rp 20 jt agar total tetap Rp 48,5 jt (QD65).
- Kartu Absensi dashboard memakai tiga bar per periode: Boxing, Muay Thai, dan Visit (gabungan visit Boxing + Muay Thai), dengan total kelas tetap 253 dan 219 serta visit 23 dan 24. Kartu donat "Member dan visit" dan kartu "Uang masuk dan keluar" dihapus; kartu Kapasitas sesi dipindah ke samping Absensi per minggu (QD29–QD30, feedback user 2026-12-06). Angka Visit 14 di KPI Uang masuk tetap berasal dari transaksi, bukan absensi. **Update 2026-12-18:** kartu Kapasitas sesi dan Segera berakhir dihapus; Absensi memakai lebar penuh, antrean verifikasi berisi Pendaftaran/Perpanjangan/Private, dan KPI ponsel 2:2 (QD65).
- Token `--primary` di `dashboard.css` diubah dari biru ke `#171717` agar pil aktif sesuai warna gelap pada gambar desain. Token ini dipakai shell dashboard FCC.

## Catatan Implementasi Profil Admin dan Pengaturan (2026-12-10)

- Ikon sidebar dan dock mobile disamakan dengan ikon dock `Beranda.png`: `House` (Dashboard), `UserRound` (Member), `CalendarDays` (Kelas), `QrCode` (Verifikasi), dan `Wallet` (Keuangan). Keuangan tidak punya padanan ikon di Beranda, jadi tetap memakai `Wallet` (QD46).
- Avatar "AD" di topbar dan menu akun sidebar membuka `/dashboard/admin`; tab Pengaturan di topbar, sidebar, dan menu akun membuka `/dashboard/pengaturan`.
- `/dashboard/admin` menampilkan profil admin mock dari `web/src/lib/data/admin.ts`; tombol Keluar nonaktif sampai autentikasi Fase 6.
- `/dashboard/pengaturan` berisi form profil (nama, email/username) dan ganti kata sandi. Simpan hanya mengubah state lokal dan menampilkan notice; tidak ada API, hash, sesi, atau aturan kata sandi baru. Q13 (email/username) dan Q18 (tarif) tetap terbuka.
- Cek visual 2026-12-10: `/dashboard`, `/dashboard/admin`, dan `/dashboard/pengaturan` tampil di 1638×895; pada 390×844 `scrollWidth = 390` (tidak ada overflow horizontal). Form pengaturan dapat di-scroll dan tidak tertutup dock karena `PageBottomSpace`.

## Catatan Implementasi Halaman User (2026-12-09)

Atas permintaan user, semua layar user di `docs/design` dibuat sebagai area `/user` dengan data mock dan tanpa backend. Gambar acuan: `Beranda.png`, `Jadwal.png`, `Riwayat.png`, `Profil.png`, `Materi.png`, `Member.png`, dan `Drawer.png`.

| Route | Acuan | Isi |
| --- | --- | --- |
| `/user` | `Beranda.png` | Header Karina, minggu 6–13 Des, ringkasan 3 sesi, pilih Sesi 1/2, QR Absen bottom sheet, kartu membership, kartu Private Training (ikon `Dumbbell`, judul, tombol Ajukan), kartu komunitas (Gabung membuka grup WhatsApp), bottom nav Beranda/Jadwal/Riwayat/Profil. Pengumuman perubahan jadwal tidak tampil di Beranda; cukup di pemberitahuan dan halaman Jadwal. |
| `/user/jadwal` | `Jadwal.png` | Kelas Muay Thai Sen–Rab–Jum, sesi 19.00–21.00 dan 21.00–23.00, jadwal minggu ini/depan, tombol Absen hari ini, info kelas Boxing. |
| `/user/materi` | `Materi.png` | Kurikulum bulanan Boxing 12 pertemuan/4 minggu, toggle Boxing/Muay Thai, accordion materi. |
| `/user/riwayat` | `Riwayat.png` | Ringkasan hadir/tidak hadir/sisa, filter Semua/Hadir/Tidak hadir, daftar riwayat. |
| `/user/profil` | `Profil.png` | Kartu keanggotaan dan data diri, tautan Materi latihan, tombol Keluar. Tombol Perpanjang member dihapus dan Ajukan Private Training dipindah ke Beranda (QD60). |
| `/user/perpanjang` | `Member.png` | Status member, pilihan paket 1/3/6 bulan, pilihan kelas, total dan tombol pembayaran nonaktif. |

- Data mock berada di `web/src/lib/data/user.ts`; komponen shell, nav, toast, dan QR ada di `web/src/components/fcc/user/`.
- Latar area user memakai komponen React Bits `Heatwave` di `web/src/components/Heatwave.tsx` dengan palette default `#4a3a9c`, `#8eb2ea`, `#6e8c3c`, `#d6f2ef`, `#f2d48c`; kartu header dan ringkasan Beranda memakai glass transparan (border putih, blur, saturasi).
- Topbar semua halaman user tidak memakai tombol kembali; judul berada di tengah dan navigasi dilakukan lewat dock. Dock ringkas memakai ikon aktif berbentuk lingkaran.
- QR Absen memakai `Sheet` yang sudah ada dan pola QR dekoratif; tidak ada QR asli, token, atau verifikasi.
- `Materi` ditautkan dari kartu Keanggotaan di Profil karena bottom nav desain hanya 4 tab. Muay Thai belum punya isi kurikulum di data contoh, jadi tab menampilkan keadaan kosong; kurikulum Boxing disalin dari gambar.
- `Member.png` menampilkan `Rp [HARGA]`; nilai itu dipertahankan sebagai placeholder. Tidak ada harga, total, atau perhitungan otomatis; tombol pembayaran hanya menampilkan notice (Q18). Periode paket memakai teks desain; aturan perpanjangan Q2/Q3 belum diputuskan dan tidak diimplementasikan.
- Q5, Q9, Q10, dan Q18 masih terbuka. Halaman ini belum memakai login/identifikasi member, belum membuat QR asli, dan belum memakai API; keputusan tersebut tetap diperlukan untuk Fase 6.
- Akar `/` redirect ke `/login` (QD43). Halaman user tetap diakses lewat alur login mock, bukan dari tautan publik langsung.
- Beranda `/user` memakai `UserHomeSkeleton` berbasis `Skeleton` shadcn selama 650 ms saat mount (QD44). Skeleton mencakup semua elemen konten; dock navigasi tetap tampil karena berada di layout.

## Catatan Implementasi Halaman Publik (2026-12-10)

- Tiga halaman publik baru dibuat dari desain terbaru: `/login/register` (`Regist.png`), `/login/member` (`member.png`), dan `/login/visitor` (`visitor.png`). Folder route berada di `web/src/app/login/register`, `web/src/app/login/member`, dan `web/src/app/login/visitor`; karena itu URL memakai prefix `/login`. Ketiganya memakai `PublicPageShell` sehingga Heatwave, fallback, logo, dan lebar maksimal 480 px sama dengan `/login`.
- Komponen form bersama ada di `web/src/components/fcc/user/public-form.tsx`: shell kartu glass, label, input, select, pemilih tanggal lahir, dan tombol submit. Judul memakai gradient dengan garis luar gelap seperti desain. Drawer QR visitor ada di `web/src/components/fcc/user/visitor-qr-sheet.tsx` dan memakai `MockQr`.
- Umur di form registrasi dan visitor diimplementasikan sebagai pemilih tanggal lahir (bukan angka) sesuai jawaban user 2026-12-10. Nilainya hanya state lokal; tidak ada perhitungan umur atau validasi server.
- `/login` sekarang mengarahkan Member ke `/login/member`, Visitor ke `/login/visitor`, dan Registrasi disini ke `/login/register`. Alur member tetap mock: tombol Masuk di `/login/member` langsung membuka `/user` tanpa memeriksa kredensial.
- Form registrasi menampilkan toast sukses mock dan belum membuat akun atau halaman status; form visitor membuka QR contoh tanpa token asli, verifikasi, atau masa berlaku. Q9 (cara login/identifikasi member) dan Q10 (masa berlaku QR) tetap terbuka.
- `/user/perpanjang` tidak diubah. File desain lama `Member.png` sudah tertimpa oleh `member.png` yang baru; halaman perpanjangan tetap dipertahankan atas jawaban user.

## Perubahan Keputusan

| Tanggal | Kode | Dari | Menjadi | Alasan |
| --- | --- | --- | --- | --- |
<<<<<<< HEAD
| 2026-12-18 | QD59 | Hanya Tunai di camp (verifikasi admin); opsi online dihapus/dinonaktifkan (QD53) | Dua opsi tampil kembali: Tunai di camp dan Bayar online; online hanya UI mock tanpa payment gateway | Feedback user 2026-12-18 |
=======
| 2026-12-18 | QD61 | Kalender Beranda berupa strip minggu statis | MiniCalendar Kibo bertema glass berisi seluruh tanggal bulan berjalan, dapat digeser horizontal di mobile tanpa tombol panah, dengan label bulan di tengah atas | Feedback user 2026-12-18 pada `/user` |
| 2026-12-18 | QD62 | Drawer QR Absen memiliki judul, deskripsi, tombol tutup, dan catatan bawah | Judul/deskripsi visual, tombol tutup, dan catatan bawah dihapus; drawer dapat digulir vertikal | Feedback user 2026-12-18 pada `/user` |
| 2026-12-18 | QD63 | Drawer QR Absen hanya dapat ditutup lewat tombol/ketukan | Drawer dapat ditarik turun dengan sentuhan untuk ditutup; tarikan kurang kembali ke posisi semula | Feedback user 2026-12-18 pada `/user` |
| 2026-12-18 | QD60 | Kartu Kapasitas sesi hari ini dan kartu Pemasukan per sumber tampil di dashboard | Kedua kartu dihapus; kartu Absensi memakai lebar penuh, Verifikasi dan Segera berakhir berdampingan; grid KPI 2x2 di mobile dengan teks dan ikon lebih kecil | Feedback user pada halaman `/dashboard` |
| 2026-12-18 | QD57–QD59 | Halaman Jadwal Admin `/dashboard/jadwal` dengan Kibo UI Gantt, field mock `coach` pada `ClassSession`, dan tautan sidebar/Kelas | Dibatalkan dan dihapus seluruhnya; tidak ada route, komponen, data, field, dependency, atau tautan Jadwal | Permintaan user 2026-12-18: "hapus saja halaman jadwal" |
>>>>>>> e3b047b6054da48ef8458e37af9869062f414991
| 2026-12-17 | QD48 | Dua opsi pembayaran perpanjangan: Tunai di camp (verifikasi admin) dan Pembayaran online (verifikasi otomatis) | Hanya Tunai di camp (verifikasi admin); opsi online dihapus/dinonaktifkan | Permintaan pengembangan 2026-12-17 (QD53) |
| 2026-12-10 | Q14 | Nama, email, telepon, jenis kelamin, kategori, kelas | Ditambah Umur (tanggal lahir) pada form registrasi sesuai `Regist.png` | Permintaan user 2026-12-10 |
| 2026-12-06 | QD26 | Batang bertumpuk member + visit dengan toggle Bulan ini/Semua bulan | Visit menjadi bar terpisah di samping bar member; kartu grafik setinggi kartu di sampingnya | Feedback user pada halaman `/dashboard/kelas` |
| 2026-12-06 | QD29 | Visit sebagai segmen bertumpuk di bar Boxing/Muay Thai; kartu Absensi lebar penuh | Visit menjadi bar terpisah; kartu Absensi kembali dua kolom bersama kartu Kapasitas | Feedback user pada halaman `/dashboard` |
| 2026-12-06 | QD7 | Donat Member Boxing/Muay Thai/Visit | Kartu donat dihapus; visit dipindah ke grafik absensi sebagai segmen bertumpuk | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD26 | Grafik absensi satu seri per minggu | Batang bertumpuk member + visit dengan toggle Bulan ini/Semua bulan | Feedback user pada halaman `/dashboard/kelas` |
| 2026-12-05 | QD25 | Grafik batang Uang masuk dan keluar per bulan | Line/area chart tiga garis (masuk, keluar, keuntungan bersih biru) dengan toggle Semua bulan/Bulan ini, gaya chart Capitalio | Feedback user pada halaman `/dashboard/keuangan` |
| 2026-12-04 | QD7 | Donat status member (Aktif, Akan berakhir, Tidak aktif) | Donat Member Boxing, Member Muay Thai, Visit | Feedback user pada halaman `/dashboard`; angka diambil dari data mock yang ada |
| 2026-12-04 | QD8 | Uang masuk memakai pola Asset classes (alokasi + legenda) | Uang masuk memakai area chart seperti Absensi bulan ini | Feedback user pada halaman `/dashboard` |
| 2026-12-04 | QD9 | Absensi bulan ini memakai area chart Risk score | Absensi bulan ini memakai bar chart seperti komponen Capitalio | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD10 | Sidebar kiri Capitalio dengan menu vertikal | `ExpandableTabs` horizontal di bawah topbar; logo ikon lucide `Swords` | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD11 | Navbar di bawah blok judul/aksi | Navbar tunggal di tengah atas; Unduh/Scan/avatar di dalam navbar; judul/subjudul/periode dihapus | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD12 | Unduh dan Scan berada di ujung kanan navbar | Unduh laporan masuk grup Pengaturan/Notifikasi (nonaktif); ikon Scan verifikasi dihapus; avatar tetap di ujung navbar | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD13 | Logo brand memakai ikon lucide `Swords` | Logo brand memakai `src/app/icon.png` | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD14 | Empat kartu KPI memakai grafik mini pola Capitalio | Grafik mini dihapus; kartu KPI hanya menampilkan label, ikon, angka, chip perubahan, rincian, dan panah detail | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD15 | Navbar berada di atas dengan logo `icon.png` | Navbar menjadi dock tetap di bawah tengah; logo dihapus dari navbar | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD16 | Semua menu berada dalam satu dock bawah | Pengaturan/Notifikasi/Unduh/avatar dipisah ke navbar utilitas atas; dock bawah hanya tab utama | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD17 | Navbar utilitas ringkas di kanan atas | Navbar utilitas full-width dengan logo `src/app/icon.png` di kiri dan aksi di kanan | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD18 | Tab utilitas berada dalam pill terpisah di navbar | Tab utilitas digabung langsung ke navbar full-width tanpa pill terpisah | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD19 | Latar dashboard memakai `#F5F5F2` | Latar dashboard menjadi putih (`bg-white`) | Feedback user pada halaman `/dashboard` |
| 2026-12-05 | QD20 | Latar dashboard putih | Latar dashboard dibuat lebih gelap dari card/navbar/dock memakai `#ECECE8`; card/navbar/dock tetap putih | Feedback user pada halaman `/dashboard` |
| 2026-12-04 | — | Grafik dashboard memakai SVG buatan sendiri | Grafik dashboard memakai Recharts dari template Capitalio | Reuse komponen Capitalio dan tooltip; tidak ada dependency baru |
# PRD: Camp Management System

> Hanya mendefinisikan **apa yang dibangun**. Urutan pengerjaan ada di `TASKS.md`, aturan kerja agent di `AGENTS.md`. Jika implementasi bertentangan dengan dokumen ini, berhenti dan minta klarifikasi.

## 1. Ringkasan

Aplikasi web responsif untuk camp **Boxing** dan **Muay Thai**: pendaftaran member, visit, absensi member dengan QR/barcode yang diverifikasi Admin, absensi coach berbasis lokasi dengan pembayaran fee otomatis, kuota kelas, masa aktif membership, pengajuan perpanjangan, Private Training, perubahan jadwal kelas, dan pencatatan keuangan.

Halaman login menyediakan tombol **Lanjut sebagai Member**, **Login Admin** (di tengah), dan **Lanjut sebagai Visitor**:

- **Member** → pilihan **Absen** atau **Daftar**.
- **Login Admin** → login Admin/Super Admin (halaman login yang sama, role terdeteksi otomatis).
- **Visit** → isi formulir, dapat QR/barcode, tunjukkan ke Admin.

## 2. Di Luar Cakupan

Payment gateway/pembayaran online, aplikasi native, inventaris, leaderboard, integrasi pintu/turnstile. **Ditetapkan 2027-01-02:** absensi coach dan pembayaran fee coach 60% per sesi masuk cakupan (bagian 4.9); payroll lain di luar itu (gaji tetap, pajak, slip gaji) tetap di luar cakupan.

**Ditetapkan 2026-12-18:** tarif membership Pelajar Rp 250.000/bulan dan Dewasa (kategori Umum) Rp 350.000/bulan; paket perpanjangan member disaring sesuai kategori dan total dihitung otomatis (durasi × tarif bulanan; Q18/QD67). **Ditunda:** tarif Visit dan Private Training (perhitungan otomatis, snapshot tarif, pengaturan tarif); nominal transaksi Visit/Private Training diisi Admin sampai ada keputusan (Q18/Q19). Tarif per peserta untuk fee coach diatur Super Admin di menu Pelatih dengan default 0 (QD154).

## 3. Peran

| Peran | Bisa apa |
| --- | --- |
| Calon member / Pengunjung | Halaman publik: daftar, isi form visit, lihat status pendaftaran |
| Member | Login email/username + password (Q9); ajukan absensi dan lihat statusnya; ajukan perpanjangan (bayar tunai di camp) dan Private Training; lihat jadwal, perubahan jadwal, dan notifikasi in-app |
| Coach | Login email/username + password; absen sesi kelasnya dengan validasi radius 50 m dari lokasi camp; lihat jadwal, riwayat absensi, dan estimasi fee; hanya mengakses data miliknya sendiri |
| Admin | Login; verifikasi QR, setujui pendaftaran dan pembayaran, buat member baru, tandai sesi LIBUR/Pindah Jadwal, kelola data, catat keuangan, pusat verifikasi seluruh pengajuan, verifikasi absensi coach, override manual, dan tandai fee coach dibayar |
| Super Admin | Semua hak Admin + akun, role, audit log, kelola akun coach, lokasi camp, dan tarif per peserta coach |

## 4. Alur (Frontend dan Backend)

Tiap langkah dipecah menjadi bagian **Frontend** (halaman yang dibangun di Fase 1–5, data mock) dan **Backend** (API/proses yang dibangun di Fase 6–10). Kolom **Fase** berisi nomor fase `TASKS.md` untuk FE / BE.

### 4.1 Daftar member

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. User buka halaman utama, pilih Member → Daftar | Halaman utama, menu Member | - | 1 / - |
| 2. Isi dan kirim formulir (nama, telepon, kategori Pelajar/Umum, field wajib lain; Q14) | Form pendaftaran dengan validasi UI | Validasi server, simpan pendaftaran berstatus **Pending** | 1 / 7 |
| 3. Lihat status pendaftaran | Halaman status pendaftaran | Baca status pendaftaran | 1 / 7 |
| 4. Admin periksa, setujui/tolak (dengan alasan), konfirmasi pembayaran manual | Antrean pendaftaran (Admin) | Setujui/tolak, catat transaksi (nominal diisi Admin), audit log | 4 / 8 |
| 5. Setelah disetujui dan lunas, membership aktif | Halaman member dan membership | Buat profil member dan membership aktif | 4 / 8 |

### 4.2 Absen member

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Member identifikasi diri (Q9) | Halaman identifikasi member | Identifikasi sesuai Q9 | 2 / 9 |
| 2. Pilih tanggal, sesi, dan kelas (Boxing/Muay Thai) | Halaman pilih sesi, kuota tersisa | Daftar sesi; cek membership aktif, absensi ganda, kuota | 2 / 9 |
| 3. Dapat QR absensi (Pending) | Halaman QR absensi | Buat token QR dan tahan kuota | 2 / 9 |
| 4. Admin scan/input kode | Halaman Scan/Verifikasi | Cari token; cek ulang membership | 4 / 9 |
| 5. Admin **Setujui** atau **Tolak** (dengan alasan) | Tombol setujui/tolak | Simpan absensi, admin, waktu; token terpakai; lepas kuota jika ditolak | 4 / 9 |
| 6. Member lihat status absensi | Halaman status absensi | Baca status absensi | 2 / 9 |

### 4.3 Visit

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Isi formulir (nama, kategori; telepon sesuai kebijakan) | Form Visit | Validasi server, simpan visit (belum lunas) | 2 / 7 |
| 2. Dapat QR yang terkait satu kunjungan | Halaman QR visit | Buat token QR | 2 / 7 |
| 3. Admin scan, cek data, konfirmasi pembayaran, setujui/tolak | Halaman Scan/Verifikasi | Validasi token, konfirmasi pembayaran, catat pemasukan, token terpakai | 4 / 8 |

Visit hanya dihitung selesai dan masuk pemasukan jika data valid dan pembayaran dikonfirmasi.

### 4.4 Admin

| Kebutuhan | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| Login | Halaman login, layout dashboard | Autentikasi, role, kontrol akses | 3 / 6 |
| Ringkasan | Dashboard | Ringkasan dan rekap absensi | 3 / 10 |
| Kelola data | Member, membership, visit, sesi, rekap absensi dan koreksi | API terkait (lihat 4.1 sampai 4.6) | 4 / 8, 9 |
| Pelatih | Menu Pelatih: kelola akun coach, lokasi camp, tarif per peserta, verifikasi absensi coach, rekap fee, tandai dibayar | API pengaturan coach, absensi coach, dan pembayaran fee | 14 / 11, 12 |
| Keuangan | Pengeluaran, rekap pemasukan, cashflow, riwayat transaksi | API pengeluaran dan cashflow | 5 / 10 |

Setiap persetujuan menyimpan siapa Admin-nya dan kapan.

### 4.5 Buat Member oleh Admin

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Admin membuka form Buat Member dan mengisi data member (field Q14) | Form Buat Member (Admin) | Validasi server; buat data berstatus **Pending** | 4 / 8 |
| 2. Admin menyetujui dan mengonfirmasi pembayaran | Pusat verifikasi / antrean pendaftaran | Setujui + catat transaksi (nominal diisi Admin); membership aktif | 4 / 8 |
| 3. Member login dan melihat status | Halaman member | Akun Member aktif; status Pending/Approved | 4, 2 / 6, 8 |

### 4.6 Perpanjangan membership

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Member memilih paket dan kelas lalu mengirim pengajuan perpanjangan | Halaman perpanjangan member | Validasi server; simpan pengajuan berstatus **Pending** | 2 / 8 |
| 2. Member membayar tunai di camp dan menunggu verifikasi Admin | Status pengajuan dan notifikasi in-app | - | 2 / 8 |
| 3. Admin memeriksa pengajuan, menyetujui/menolak dengan alasan, dan mengonfirmasi pembayaran (nominal diisi Admin) | Pusat verifikasi Admin | Setujui + catat transaksi; perbarui masa aktif memakai bulan kalender mulai setelah tanggal akhir periode lama (Q2/Q3); buat notifikasi in-app | 4 / 8 |
| 4. Member melihat status, masa aktif baru, dan notifikasi | Halaman perpanjangan/profil/notifikasi | Baca status pengajuan dan membership | 2 / 8 |

Masa aktif dan pencatatan pemasukan/cashflow **hanya** berubah setelah Admin mengonfirmasi pembayaran.

### 4.7 Private Training

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Member mengisi tanggal, waktu, jenis kelas, dan keterangan tambahan lalu mengirim pengajuan | Halaman Private Training member | Validasi server; simpan pengajuan berstatus **Pending** | 2 / 8 |
| 2. Admin memeriksa detail di pusat verifikasi | Pusat verifikasi Admin | Ambil detail pengajuan | 4 / 8 |
| 3. Admin menyetujui atau menolak dengan alasan | Pusat verifikasi Admin | Simpan keputusan, admin, waktu, alasan penolakan; buat notifikasi in-app | 4 / 8 |
| 4. Member melihat status dan notifikasi | Halaman Private Training member | Baca status pengajuan | 2 / 8 |

Aturan biaya, kuota, dan pembatalan Private Training menunggu Q19.

### 4.8 Perubahan jadwal (LIBUR / Pindah Jadwal)

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Admin memilih sesi asli lalu menandai **LIBUR** atau **PINDAH JADWAL**; untuk pindah jadwal mengisi tanggal, sesi, dan kelas pengganti serta alasan | Halaman Kelas Admin | Validasi server; simpan perubahan dan sesi pengganti | 4 / 9 |
| 2. Perubahan tampil jelas di dashboard Admin dan kalender member | Halaman Kelas Admin, Beranda/Jadwal member | Baca jadwal beserta perubahan | 4, 2 / 9 |
| 3. Member menerima notifikasi in-app atas perubahan jadwal | Beranda/Jadwal/notifikasi member | Buat notifikasi in-app untuk member terdampak | 2 / 8, 9 |

Aturan kuota dan absensi pada sesi asli yang LIBUR/PINDAH JADWAL menunggu Q20.

### 4.9 Absensi dan pembayaran Coach

| Langkah | Frontend (halaman) | Backend (API/proses) | Fase FE / BE |
| --- | --- | --- | --- |
| 1. Super Admin membuat/mengelola akun coach, mengatur lokasi camp, dan tarif per peserta per sesi | Menu Pelatih di dashboard (khusus pengaturan: Super Admin) | Validasi server; simpan akun role `COACH` terhubung ke `Coach`, pengaturan lokasi & tarif | 14 / 11 |
| 2. Coach login dan diarahkan ke halaman coach bertema user | `/coach` (Beranda, Jadwal, Riwayat, Profil) | Auth role `COACH`; guard `/coach*`; redirect sesuai role | 13 / 11 |
| 3. Coach memilih sesi kelasnya dan menekan **Absen** dalam rentang 60 menit sebelum sesi hingga sesi selesai; browser mengirim lokasi | Halaman coach menampilkan jarak ke camp dan status tombol | Validasi server jarak ≤ 50 m dari lokasi camp, jendela waktu, satu coach per sesi (absen pertama mengunci sesi), simpan absensi berstatus **Pending** | 13 / 12 |
| 4. Admin/Super Admin memverifikasi atau menolak absensi coach; dapat mencatat kehadiran manual dengan alasan | Halaman Pelatih di dashboard | Setujui/tolak, override manual, simpan admin/waktu/alasan, audit log | 14 / 12 |
| 5. Sistem menghitung fee coach: 60% × jumlah peserta APPROVED × tarif per peserta | Rekap fee per sesi dan bulanan di dashboard; estimasi fee di halaman coach | Hitung peserta (member APPROVED + visit APPROVED, group dihitung `groupCount`), snapshot tarif dan fee saat verifikasi, hitung ulang sebelum dibayar bila ada koreksi peserta | 14 / 12 |
| 6. Admin/Super Admin menandai fee dibayar per sesi atau per rekap bulanan coach | Halaman Pelatih di dashboard | Catat pengeluaran kategori `Pelatih` secara idempoten, tandai sesi pada rekap lunas, simpan riwayat pembayaran | 14 / 12 |

Hanya sesi kelas reguler (Boxing/Muay Thai) berstatus `SCHEDULED` milik kelas coach yang dihitung; sesi LIBUR/dibatalkan dan Private Training tidak dihitung.

## 5. Fitur

Kolom **Fase** merujuk ke `TASKS.md`: Fase 1–5 frontend (data mock), Fase 6–10 backend, Fase 11–14 absensi coach & pembayaran fee coach, Fase 15 pengujian akhir.

| ID | Fitur | Prioritas | Fase |
| --- | --- | --- | --- |
| FR-01 | Halaman utama (Member/Visit) dan menu Member (Absen/Daftar) | Must | 1, 7 |
| FR-02 | Form pendaftaran dengan validasi dan halaman status pendaftaran | Must | 1, 7 |
| FR-03 | Admin menyetujui/menolak pendaftaran dan mengaktifkan membership setelah pembayaran dikonfirmasi | Must | 4, 8 |
| FR-04 | Form Visit dengan kategori dan riwayat visit (filter tanggal dan kategori) | Must | 2, 7 |
| FR-05 | QR/barcode unik untuk absensi dan visit | Must | 2, 7, 9 |
| FR-06 | Verifikasi Admin: scan/input kode, lihat detail, setujui/tolak dengan alasan | Must | 4, 8, 9 |
| FR-07 | Kelas dan sesi (Boxing, Muay Thai), kapasitas maksimal 20 | Must | 4, 9 |
| FR-08 | Alur absen member: validasi membership aktif, kuota, absensi ganda, dan halaman status absensi | Must | 2, 9 |
| FR-09 | Membership: tanggal mulai/akhir, status, perpanjangan, riwayat periode | Must | 4, 8 |
| FR-10 | Dashboard: member aktif/akan berakhir, antrean, rekap absensi harian/mingguan/bulanan dengan filter kelas, kapasitas per sesi, visit per kategori | Must | 3, 10 |
| FR-11 | Pengeluaran, rekap pemasukan, cashflow, dan riwayat transaksi dengan filter periode | Must | 5, 10 |
| FR-12 | Login Admin, role Admin/Super Admin, seed akun Super Admin | Must | 3, 6 |
| FR-14 | Daftar membership yang akan/sudah berakhir | Should | 4, 8 |
| FR-15 | Audit log tindakan penting | Should | 5, 6 |
| FR-16 | Buat Member oleh Admin melalui form; status Pending sampai disetujui dan pembayaran dikonfirmasi | Must | 4, 8 |
| FR-17 | Perubahan jadwal kelas: LIBUR atau PINDAH JADWAL dengan tanggal, sesi, kelas pengganti, dan alasan | Must | 4, 9 |
| FR-18 | Notifikasi in-app untuk perubahan jadwal dan status pengajuan member (tanpa WhatsApp/email, Q12) | Must | 2, 8, 9 |
| FR-19 | Pengajuan perpanjangan oleh Member; bayar tunai di camp; verifikasi Admin; masa aktif dan cashflow hanya berubah setelah pembayaran dikonfirmasi | Must | 2, 8 |
| FR-20 | Pengajuan Private Training oleh Member (tanggal, waktu, jenis kelas, keterangan) dan persetujuan/penolakan Admin dengan alasan | Must | 2, 8 |
| FR-21 | Pusat verifikasi Admin untuk seluruh pengajuan (pendaftaran, QR absensi, visit belum lunas, perpanjangan, Private Training) | Must | 4, 8 |
| FR-22 | Login Member (email/username + password) dan pembatasan akses role Member/Admin | Must | 6, 8, 9 |
| FR-23 | Animasi GSAP pada halaman Member yang interaktif, ringan, dan tidak mengganggu performa/mobile | Must | 4 |
| FR-24 | Absensi coach per sesi kelasnya dengan validasi radius 50 m dari lokasi camp, jendela waktu 60 menit sebelum sesi hingga selesai, satu coach per sesi | Must | 11, 12, 13 |
| FR-25 | Akun coach (role `COACH`, satu kelas per coach) dibuat dan dikelola Super Admin dari menu Pelatih; coach login dan diarahkan ke halaman coach | Must | 11, 13, 14 |
| FR-26 | Menu Pelatih di dashboard: pengaturan lokasi camp & tarif per peserta (Super Admin), verifikasi/override absensi coach, rekap fee 60% per sesi/bulan, tandai dibayar per sesi atau rekap bulanan (pengeluaran kategori Pelatih) | Must | 12, 14 |
| FR-27 | Halaman coach bertema sama dengan `/user`: Beranda `/coach`, Jadwal `/coach/jadwal`, Riwayat `/coach/riwayat`, Profil `/coach/profil`, termasuk estimasi fee dan tombol absen | Must | 13 |
| FR-28 | Tombol Login Admin di halaman login di antara tombol Member dan Visitor | Must | 13 |

Catatan: nomor FR-13 (pengaturan tarif) dan AC-02 (tampil tarif) dihapus karena tarif ditunda. Nomor lain tidak diurutkan ulang agar rujukan di dokumen lain tetap berlaku.

## 6. Aturan

| ID | Aturan |
| --- | --- |
| BR-01 | Kapasitas maksimal 20 member per kelas/sesi; peserta ke-21 harus dicegah, termasuk pada permintaan bersamaan. Kuota yang ditahan dilepas saat QR ditolak atau kedaluwarsa. |
| BR-02 | Hanya member dengan membership Aktif dan belum lewat tanggal akhir yang boleh absen. Dicek saat QR dibuat **dan** saat Admin menyetujui. |
| BR-03 | Satu member hanya satu absensi berhasil per sesi, kecuali koreksi Admin dengan alasan dan audit log. |
| BR-04 | QR unik, terkait satu aktivitas, punya masa berlaku, dan tidak bisa dipakai ulang setelah terverifikasi. |
| BR-05 | Visit hanya disetujui setelah data valid dan pembayaran dikonfirmasi. |
| BR-06 | Perpanjangan membuat periode baru; periode lama tetap tersimpan. |
| BR-07 | Status memakai state jelas: Pending, Approved, Rejected, Expired, Paid sesuai konteks. |
| BR-08 | Cashflow bersih = pemasukan terkonfirmasi − pengeluaran tercatat pada periode yang sama. |
| BR-09 | Perpanjangan membership: pengajuan member berstatus Pending; masa aktif hanya diperbarui dan pemasukan/cashflow hanya dicatat setelah Admin mengonfirmasi pembayaran tunai di camp (nominal diisi Admin). Periode baru memakai bulan kalender dan mulai setelah tanggal akhir periode lama (Q2/Q3). |
| BR-10 | Perubahan jadwal: Admin menandai sesi asli LIBUR atau PINDAH JADWAL dengan alasan; untuk PINDAH JADWAL wajib menentukan tanggal, sesi, dan kelas pengganti. Perubahan tampil di dashboard Admin dan kalender member serta membuat notifikasi in-app. Aturan kuota/absensi sesi asli menunggu Q20. |
| BR-11 | Private Training: pengajuan member berstatus Pending sampai Admin menyetujui atau menolak dengan alasan; aturan biaya dan kuota menunggu Q19. |
| BR-12 | Akses role: Member hanya dapat melihat dan mengajukan data miliknya sendiri; endpoint dan halaman Admin menolak role Member, endpoint Member menolak role Admin. |
| BR-13 | Status pengajuan perpanjangan dan Private Training memakai Pending/Approved/Rejected; perubahan jadwal memakai penanda LIBUR/PINDAH JADWAL. |
| BR-14 | Akun coach memakai role `COACH` yang terhubung ke satu data `Coach` dan satu kelas; akun dibuat/dinonaktifkan Super Admin. Coach hanya dapat mengakses data absensi, jadwal, dan fee miliknya sendiri. |
| BR-15 | Absensi coach hanya untuk sesi kelas reguler milik kelas coach, dalam rentang 60 menit sebelum jam mulai hingga sesi selesai. Satu coach hanya satu absensi per sesi; absensi pertama (Pending/Approved) mengunci sesi untuk coach lain (satu coach per sesi). |
| BR-16 | Absensi coach wajib berada dalam radius 50 meter dari lokasi camp yang diatur Super Admin; jarak divalidasi di server. Di luar radius ditolak, tetapi Admin/Super Admin dapat mencatat kehadiran manual dengan alasan yang tercatat di audit log. Jika tarif belum diatur, coach tetap bisa absen dan fee dihitung 0 dengan peringatan `Tarif belum diatur`. |
| BR-17 | Fee coach per sesi = 60% × jumlah peserta APPROVED × tarif per peserta per sesi. Peserta = absensi member APPROVED + visit APPROVED pada kelas/tanggal sesi itu (visit group dihitung sejumlah `groupCount`, dipetakan ke slot sesi terdekat). Tarif sama untuk semua kelas, diatur Super Admin, default 0. Snapshot tarif/peserta/fee disimpan saat verifikasi; koreksi peserta sebelum dibayar menghitung ulang fee; setelah dibayar fee terkunci. |
| BR-18 | Fee coach hanya dibayar untuk absensi berstatus Approved. Pembayaran dapat dilakukan per sesi atau sekaligus per rekap bulanan coach; setiap pembayaran mencatat satu pengeluaran kategori `Pelatih` secara idempoten dan menandai sesi terkait lunas sehingga tidak dapat dibayar ganda. |
| BR-19 | Halaman coach (`/coach`, `/coach/jadwal`, `/coach/riwayat`, `/coach/profil`) memakai tema yang sama dengan area `/user`. Halaman login menampilkan tombol Login Admin di antara Member dan Visitor. |
| BR-20 | Sesi LIBUR, dibatalkan, dan Private Training tidak dihitung untuk absensi/fee coach. Sesi pengganti hasil PINDAH_JADWAL yang berstatus `SCHEDULED` dihitung sebagai sesi reguler kelas. |

## 7. Data

| Entitas | Isi minimum |
| --- | --- |
| Member | nama, email, telepon, tanggal lahir, jenis kelamin, kategori, kelas, tanggal daftar, status |
| Akun Member | member, email/username, password hash, status |
| Membership | member, tanggal mulai, tanggal akhir, status |
| Pengajuan Perpanjangan | member, paket (durasi), kelas, status, tanggal pengajuan, admin verifikator, alasan penolakan, transaksi, waktu keputusan |
| Pengajuan Private Training | member, tanggal, waktu, jenis kelas, keterangan, status, tanggal pengajuan, admin verifikator, alasan penolakan, waktu keputusan |
| Perubahan Jadwal | sesi asli, tipe (LIBUR/PINDAH JADWAL), tanggal/sesi/kelas pengganti, alasan, admin, waktu |
| Notifikasi | member, tipe, judul, isi, referensi, status baca, waktu |
| Visit | nama, kontak, kategori, kelas, tanggal lahir, jenis kelamin, waktu, status |
| Class | jenis (Boxing/Muay Thai), status |
| Session | kelas, tanggal, jam mulai/selesai, kapasitas (default 20), status |
| Attendance | member, sesi, waktu, token QR, status, admin verifikator |
| QR Token | token, tipe, referensi, status, dibuat, kedaluwarsa |
| Transaction | tipe (membership/visit), referensi, kategori, nominal (diisi Admin), metode bayar, status, waktu konfirmasi |
| Expense | tanggal, kategori, deskripsi, nominal, bukti, admin pencatat |
| Admin User | nama, email/username, password hash, role, status |
| Coach | nama, kelas, status aktif, akun login (role `COACH`) |
| Coach Attendance | coach, sesi, status (Pending/Approved/Rejected), waktu absen, metode (GPS/manual), latitude/longitude/accuracy/jarak, catatan override, admin verifikator, waktu verifikasi, snapshot jumlah peserta/tarif/fee |
| Coach Payout | coach, sesi atau periode rekap bulanan, nominal, admin pembayar, waktu bayar, referensi pengeluaran (`Expense` kategori Pelatih) |
| Coach Payout Item | relasi pembayaran ke absensi coach/sesi yang dilunasi (unik, mencegah bayar ganda) |
| Coach Setting | lokasi camp (latitude/longitude), tarif per peserta per sesi, admin pengubah, waktu ubah |
| Audit Log | aktor, aktivitas, objek, waktu, nilai sebelum/sesudah |

Constraint database: unik untuk absensi (member + sesi), token QR, absensi coach per coach+sesi, satu absensi coach Approved/Pending per sesi, dan item pembayaran coach per absensi.

## 8. Persyaratan Teknis

- Dashboard Admin dan halaman Member wajib login; kontrol akses per role (Admin/Super Admin/Member) di semua endpoint.
- Login Member memakai email/username + password (Q9); password di-hash. Tidak ada secret di kode; pakai environment variable dan `.env.example`.
- Validasi di server, bukan hanya di UI.
- Verifikasi QR dan konfirmasi pembayaran tidak boleh menghasilkan data ganda jika dipanggil dua kali.
- Pemeriksaan kuota dilakukan di server/database dan aman terhadap permintaan bersamaan.
- Data pribadi hanya tampil untuk role berwenang; Member hanya mengakses datanya sendiri; Coach hanya mengakses data miliknya sendiri; pengaturan akun coach, lokasi camp, dan tarif hanya untuk Super Admin.
- Validasi radius, jendela waktu absensi coach, kunci satu coach per sesi, perhitungan fee, dan pembayaran dilakukan di server/database serta aman terhadap permintaan bersamaan dan panggilan ganda.
- Halaman coach memakai tema yang sama dengan area `/user` dan responsif di desktop, tablet, serta ponsel.
- Notifikasi ke member hanya in-app (halaman status/notifikasi); tanpa WhatsApp/email (Q12).
- Animasi GSAP pada halaman Member harus ringan, tidak mengganggu performa, menghormati `prefers-reduced-motion`, dan aman di desktop, tablet, serta ponsel.
- Responsif di desktop, tablet, dan smartphone.
- Frontend dibangun lebih dulu dengan data mock yang bentuknya mengikuti bagian 7; backend menyusul dan menggantikan mock. Fitur baru (Buat Member, perubahan jadwal, pengajuan perpanjangan, Private Training, pusat verifikasi) tidak dianggap selesai sebelum tersambung ke database/API pada fase backend terkait; tidak ada fitur baru yang berhenti di UI dummy.

## 9. Kriteria Selesai (MVP)

| ID | Kriteria | Fase |
| --- | --- | --- |
| AC-01 | Halaman utama menampilkan Member/Visit; menu Member menampilkan Absen/Daftar. | 1, 7 |
| AC-03 | Pendaftaran: Pending → Admin setujui dan konfirmasi bayar → membership aktif. | 8 |
| AC-04 | Visit baru selesai setelah Admin memverifikasi dan pembayaran dikonfirmasi. | 8 |
| AC-05 | QR tidak valid, kedaluwarsa, atau sudah dipakai ditolak. | 8, 9 |
| AC-06 | Member tidak aktif tidak bisa menyelesaikan absensi. | 9 |
| AC-07 | Sesi tidak pernah melebihi 20 peserta yang disetujui. | 9 |
| AC-08 | Admin tercatat pada setiap persetujuan/penolakan. | 8, 9 |
| AC-09 | Rekap absensi harian, mingguan, bulanan dengan filter kelas. | 10 |
| AC-10 | Pemasukan terkonfirmasi dan pengeluaran muncul di cashflow per periode. | 10 |
| AC-11 | Admin melihat masa aktif dan riwayat perpanjangan membership. | 8 |
| AC-12 | Member mengirim pengajuan perpanjangan; masa aktif dan cashflow hanya berubah setelah Admin mengonfirmasi pembayaran tunai di camp. | 8 |
| AC-13 | Admin menandai sesi LIBUR/PINDAH JADWAL dengan data pengganti dan alasan; perubahan tampil di dashboard Admin dan kalender member, dan member menerima notifikasi in-app. | 9 |
| AC-14 | Member mengajukan Private Training; Admin dapat menyetujui atau menolak dengan alasan. | 8 |
| AC-15 | Admin dapat membuat member baru; status tetap Pending sampai disetujui dan pembayaran dikonfirmasi. | 8 |
| AC-16 | Role Member dan Admin dibatasi di endpoint serta halaman; Member hanya mengakses data miliknya sendiri. | 6, 8, 9 |
| AC-17 | Super Admin dapat membuat akun coach dan mengatur lokasi camp serta tarif per peserta; coach login diarahkan ke `/coach` dan hanya bisa mengakses halaman coach. | 11, 13, 14 |
| AC-18 | Coach hanya dapat absen dalam radius 50 m dari lokasi camp pada rentang 60 menit sebelum sesi hingga selesai; di luar radius ditolak dan Admin/Super Admin dapat override manual dengan alasan; satu sesi hanya untuk satu coach. | 12, 13 |
| AC-19 | Fee coach dihitung otomatis 60% × peserta APPROVED × tarif per peserta, tampil di rekap dashboard, dan dapat ditandai dibayar per sesi atau per rekap bulanan sebagai pengeluaran kategori Pelatih tanpa pembayaran ganda. | 12, 14 |
| AC-20 | Halaman coach (Beranda, Jadwal, Riwayat, Profil) memakai tema yang sama dengan `/user`; halaman login menampilkan tombol Login Admin di tengah antara Member dan Visitor. | 13 |

## 10. Keputusan Terbuka

Belum diputuskan. Jangan diasumsikan; tanyakan sebelum mengerjakan fase yang bergantung padanya. Jawaban dicatat di `docs/DECISIONS.md`.

| Kode | Pertanyaan | Fase |
| --- | --- | --- |
| Q1 | Stack teknologi dan tempat deploy? | 0 |
| Q2 | Periode membership: satu bulan kalender atau 30 hari? | 4 |
| Q3 | Perpanjangan sebelum habis: periode baru mulai setelah tanggal akhir lama? | 4 |
| Q4 | Perlu unggah bukti pelajar atau cukup diverifikasi Admin? | 1 |
| Q5 | Jadwal kelas: hari, jam, dan jumlah sesi per hari? | 2 |
| Q6 | Apakah Visit memakai kuota 20 yang sama? | 2 |
| Q7 | Kuota ditahan saat QR dibuat atau saat Admin menyetujui? (Rekomendasi: tahan selama QR pending.) | 9 |
| Q8 | Metode pembayaran, serta aturan pembatalan dan refund? | 4 |
| Q9 | Cara login/identifikasi Member (akun, telepon/OTP, nomor member)? | 2 |
| Q10 | Masa berlaku QR absensi dan QR visit? | 2 |
| Q11 | Perangkat scan Admin (kamera HP, webcam, scanner)? | 4 |
| Q12 | Kanal pemberitahuan ke user (halaman status saja, atau WhatsApp/email)? | 1 |
| Q13 | Login Admin memakai email atau username? | 3 |
| Q14 | Field wajib form pendaftaran apa saja? | 1 |
| Q15 | Kategori pengeluaran apa saja, dan bukti berupa unggah file atau cukup catatan? | 5 |
| Q16 | Siapa yang boleh koreksi absensi: Admin atau hanya Super Admin? | 4 |
| Q17 | Acuan desain: ada logo, warna, atau contoh tampilan yang harus diikuti? | 1 |
| Q18 | Tarif ditunda: kapan dan bagaimana ditetapkan? Sementara, apakah nominal transaksi diisi manual oleh Admin? | 4, 8 (membership); Visit/Private Training ditunda |
| Q19 | Private Training: apakah berbayar/masuk cashflow, ada kuota, dan bagaimana aturan pembatalannya? | 8 |
| Q20 | Perubahan jadwal: bagaimana kuota dan absensi pada sesi asli yang LIBUR/PINDAH JADWAL, dan apakah peserta otomatis pindah ke sesi pengganti? | 9 |
| Q21 | Buat Member oleh Admin: bagaimana kredensial login member dibuat (email + password awal diisi Admin atau undangan)? | 4, 6, 8 |

Catatan: Q2, Q3, Q8 (metode perpanjangan), Q9, dan Q13 sudah dijawab pada 2026-12-17/2026-12-20; lihat `docs/DECISIONS.md`. Q8 masih terbuka untuk aturan pembatalan/refund. Q18 sudah dijawab untuk tarif membership pada 2026-12-18 (Pelajar Rp 250.000/bulan, Dewasa/kategori Umum Rp 350.000/bulan; QD67); tarif Visit dan Private Training tetap ditunda. Q13 dijawab 2026-12-20: login Admin memakai email atau username. Q21 dijawab 2026-12-21: Admin membuat akun Member dengan email/username + password awal yang diisi Admin, password di-hash di server, dan Member bisa login setelah akun aktif. Q6 dijawab 2026-12-21: Visit tidak memakai kuota 20 dan hanya berlaku 1x/kelas. Q7 dijawab 2026-12-21: kuota ditahan saat QR absensi dibuat, dilepas saat ditolak/kedaluwarsa. Q10 dijawab 2026-12-21: masa berlaku QR absensi dan QR visit 15 menit.

Catatan 2027-01-02: keputusan fitur absensi & pembayaran coach sudah dijawab user dan dicatat di `docs/DECISIONS.md` (QD151–QD158); tidak ada pertanyaan terbuka untuk Fase 11–14. Tarif per peserta coach diatur Super Admin (default 0) dan nominalnya tidak ditetapkan di kode.
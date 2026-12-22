# Jadwal Jaga Ikutan IPD FKUI–RSCM (versi Dika)

[Buka jadwal](https://pvpa911.github.io/jadwal-jaga-ikutan/) · [Jalankan pembaruan](https://github.com/pvpa911/jadwal-jaga-ikutan/actions/workflows/jadwal.yml) · [Rekap Dika](https://docs.google.com/spreadsheets/d/1G0PU1abu2qhmv1uKy1GxeokDfMCoDpLZ7zl-8lkm3M8/edit?gid=1464291927)

Ketik panggilan di **Saya**, misalnya Gil. Pilih angkatan bila ada nama sama. Kolom **Nama di Pesan** mengikuti panggilan saat identitas berubah dan bisa diedit bebas. Nama pengirim tidak mengubah pilihan shift. Pilihan tersimpan di browser. Hijau tua menandai shift pribadi, kuning menandai hasil pencarian, dan kartu lebih gelap berarti shift sudah berakhir menurut WIB.

Penomoran di website mengikuti lokasi. IGD 7 · B memakai Boarding (kolom E Tahap 1 dan R pada rekap lama). IGD 8 · R memakai Resus (kolom D Tahap 1 dan Q pada rekap lama). Kolom asli tetap mengikuti penomoran lama. COW yang sama muncul di kedua kolom untuk setiap shift. Tautan rekap dan COW disembunyikan di footer, keduanya tetap digunakan saat sinkronisasi.

 Titik pada tanggal menandai jadwal pribadi. WA membuka draf dengan sapaan dan lokasi sesuai shift. Periksa draf sebelum mengirim. Nomor ganda atau tidak valid tidak diberi tombol WA. Website dan isi GitHub bersifat publik.

## Pembaruan

- Jadwal diperiksa setiap hari pukul 00.03 dan 18.03 WIB. Kontak diperiksa setiap Minggu pukul 09.04 WIB. Waktu mulai aktual bergantung pada antrean GitHub.
- Untuk menjalankan sekarang buka **Actions → Jadwal IPD → Run workflow**, pilih main dan mode jadwal, kontak, semua, atau deploy. Mode deploy menerbitkan data tersimpan tanpa mengunduh ulang.
- Untuk mengganti sumber buka [sources.json](sources.json), klik pensil dan ganti url lengkap termasuk **gid tab** dan nama tab di **tab**. Pertahankan urutan sumber dan kolom. Commit ke main kemudian jalankan mode semua. Tautan di bawah halaman memakai konfigurasi yang sama. IMET hanya menjadi referensi.
- Tahun di year dipakai untuk label tanpa tahun. Tanggal awal mengikuti tab Jadwal Jaga milik Dika. Setelah tanggal akhir rekap, tanggal dan shift otomatis mengikuti sumber Jaga 1–3 dan Tahap 1. Pos senior kosong ditandai “Belum ada data” dan pos ikutan kosong ditandai “Tidak ada”. Saat berganti periode, sesuaikan tahun, rentang rekap dan sumber bersama-sama. Untuk perubahan struktur sesuaikan mapping, aliases dan pengurai junior di sync.mjs. Pengaman menolak pemotongan besar rentang atau kontak. Lakukan migrasi periode baru secara terpisah bila rentangnya lebih pendek.
- Google Sheets harus dapat dibaca runner tanpa login. Bila pengunduhan atau validasi gagal, lihat log Actions. Situs tetap memakai versi terakhir yang berhasil diterbitkan.

## Tukaran

Ubah sel senior D–R pada tab **Jadwal Jaga** di rekap Dika sesuai tanggal dan shift. Gunakan format dua baris seperti sel lain, nama lengkap sesuai direktori dan akhiri dengan (tukar dgn Nama) atau (ganti Nama). Untuk pertukaran dua arah perbarui kedua sel. Jalankan mode jadwal. Sinkronisasi membaca Sheets dan menulis data.json ke GitHub. Tidak ada penulisan otomatis ke Sheets atau Claude. Tab Rekap Dika tidak disentuh.

Catatan tukar dan ganti, sel senior yang berbeda dari sumber saat impor awal, serta revisi senior di rekap Dika diprioritaskan. Untuk melepas koreksi manual, kosongkan sel rekap saat sumber resmi telah terisi benar, lalu jalankan sinkronisasi. Junior mengikuti matriks angkatan. Pengumuman harian memakai waktu perubahan terdeteksi di WIB, hanya untuk revisi senior dengan catatan. Riwayat perubahan terakhir juga mencakup perubahan resmi dan junior. Perubahan di antara dua pengambilan hanya terlihat sebagai selisih terakhir.

## Pengembangan

Node.js 22 tanpa dependensi tambahan. Jalankan `node sync.mjs semua` untuk membaca sumber langsung dan memperbarui data lokal. Sajikan direktori lewat server HTTP. Berkas publik yang dikirim ke Pages dibatasi ke index.html, style.css, app.js, sources.json, dan data.json. Gunakan cabang main untuk publikasi.


Kode dasar: github.com/gilbertlazarus61/jadwal-jaga-ipd-rscm (Gilbert Lazarus).

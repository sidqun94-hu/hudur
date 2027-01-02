# Hudur 15.2

Hudur adalah aplikasi absensi siswa yang bisa dipasang dari peramban. Guru dapat mencatat kehadiran dan keaktifan, mengelola nilai, mengimpor daftar kelas dari Excel, serta mencetak rekap. Data utama tersimpan di IndexedDB pada perangkat dan profil peramban yang digunakan.

## Mencatat absensi

1. Buka tab **Absen**, lalu periksa kelas dan tanggal. Siswa pada sesi baru mulai dengan status hadir.
2. Cari nama atau NIS. Pilih **Tidak hadir** untuk memeriksa izin, sakit, dan alpa sekaligus. Siswa yang statusnya berubah akan keluar dari daftar jika sudah tidak sesuai filter.
3. Pilih **Atur ulang** untuk menampilkan semua siswa. Tombol **Semua hadir** hanya tersedia saat daftar tidak difilter. Periksa jumlah status yang akan diganti sebelum menyetujui.
4. Ketuk **Simpan absensi**. Ringkasan dan penyimpanan selalu mencakup seluruh kelas. Tunggu hingga waktu penyimpanan muncul.

Jika penyimpanan gagal, coba lagi dan cadangkan data sebelum menutup aplikasi. Jika tombol menunjukkan **Tercatat sementara**, ketuk tombol tersebut untuk mengunduh cadangan. Simpan berkas cadangan di tempat yang hanya dapat diakses oleh pihak berwenang.

## Menjalankan dan memperbarui

Gunakan server statis dari akar repositori, misalnya `npx --yes http-server . -c-1`, lalu buka `http://localhost:8080`. Tidak diperlukan proses build. Untuk penggunaan di sekolah, gunakan HTTPS. Lihat [petunjuk pemasangan](PETUNJUK.txt).

Sebelum memperbarui, cadangkan data. Pertahankan alamat situs yang sama agar data lokal tetap dapat diakses. Buka aplikasi saat daring, tutup semua tab Hudur, lalu buka kembali. Periksa versi di Pengaturan dan uji akses luring. Versi 15.2 tidak mengubah skema IndexedDB; cadangan dari versi 14.2 dan 15.1 tetap dapat dipulihkan.

## Pengujian otomatis

Gunakan Node.js dan Google Chrome. Dari akar repositori, jalankan dua perintah berikut.

```sh
npm install --no-save --package-lock=false --ignore-scripts playwright-core@1.66.1
node tests/absen.cjs
```

Pengujian memakai server lokal sementara, profil Chrome terisolasi, dan empat siswa fiktif. Skenario meliputi pencarian, filter, perubahan keaktifan, pergantian tanggal, konfirmasi massal, buka ulang luring, kegagalan transaksi, perubahan selama penyimpanan, dan mode memori.

## Alur rilis

1. Kembangkan dan coba di `uji15/` (data dan cache terpisah dari versi utama).
2. Jalankan `python3 alat/rilis.py` untuk membuat `index.html` dan `sw.js` versi utama dari `uji15/`. Jangan menyunting `index.html` langsung.
3. Uji: `node tests/absen.cjs`, `UTAMA=1 node tests/jurnal-nilai.cjs`, `UTAMA=1 node tests/barang.cjs`, `UTAMA=1 node tests/pulang.cjs`, dan `node tests/pindah.cjs <folder versi lama>` untuk memastikan data lama tetap utuh.

Repo ini publik. Jangan menaruh data siswa atau kode rahasia di dalamnya.

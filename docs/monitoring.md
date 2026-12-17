# Monitoring Adiwiyata55

Keadaan per 18 Desember 2026, sesudah audit kekurangan web.

## Yang sudah ada di kode

- `GET /api/health` menjawab `{status: ok, db: connected}` untuk
  publik (dibatasi 30 permintaan/menit per IP) dan daftar tabel wajib
  untuk admin. Endpoint ini titik periksa uptime.
- `/admin/diagnostik` menampilkan ukuran database terhadap batas
  gratis Neon, tabel terbesar, cadangan terakhir dari `backup_log`,
  dan pemakaian Backblaze B2.
- `.github/dependabot.yml` membuka pull request pembaruan paket npm
  dan GitHub Actions tiap Senin; pemilik meninjau sebelum menggabung.
- Cadangan mingguan tercatat di `backup_log`; diagnostik memperingatkan
  bila cadangan terakhir lebih dari 10 hari.

## Yang masih butuh akun pemilik

- Uptime check eksternal (mis. Better Stack atau healthchecks.io
  gratis) yang memanggil `https://www.adiwiyata55jkt.my.id/api/health`
  tiap beberapa menit dan mengabari pemilik bila gagal. Pendaftarannya
  memakai akun pemilik, jadi belum dipasang dari kode.
- Peringatan galat runtime (mis. Sentry) juga butuh akun dan kunci
  pemilik; belum dipasang.

## Uji pulih cadangan

`node scripts/uji-pulih-cadangan.mjs <berkas-backup.json.gz>`
memeriksa berkas cadangan dan menyusun rencana pulih kering tanpa
menyentuh produksi. Pulih sungguhan ke database Neon cabang kosong
tetap perlu dilakukan pemilik sekali, lalu dicatat hasilnya.

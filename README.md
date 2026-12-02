# Balesin

Asisten balas ulasan Shopee untuk seller UMKM. Tempel ulasan pembeli, Balesin mendeteksi kendalanya, lalu menyusun draf balasan yang sopan dan siap kirim.

**Buka aplikasi:** https://twn9-tech.github.io/balesin/

Aplikasi ini **tidak terhubung ke akun Shopee**. Balesin hanya membantu menulis teks balasan; Anda tetap menempel dan mengirimnya sendiri lewat Seller Centre. Balesin tidak pernah meminta password, OTP, atau token akun.

## Fitur

- **Deteksi kategori otomatis** dari kata kunci ulasan — 11 skenario: pujian, netral, barang rusak, salah kirim, pengiriman lambat, paket belum diterima, kemasan rusak, retur/refund, ongkir, permintaan kontak di luar Shopee, dan bintang rendah tanpa keterangan.
- **3 nada balasan** — Ramah, Formal, dan Singkat.
- **Variasi kalimat** — tombol “Variasi lain” menghasilkan alternatif dari kumpulan template.
- **Mode massal** — tempel banyak ulasan sekaligus (satu per baris, opsional diawali rating), lalu salin semua atau unduh CSV.
- **Template saya** — tambah, edit, dan hapus template sendiri. Template pribadi dipakai lebih dulu dan mendukung placeholder `{nama}` serta `{produk}`.
- **Tanda tangan toko** — nama toko otomatis ditambahkan di akhir balasan (bisa dimatikan).
- **Riwayat lokal** — simpan, cari, muat ulang, salin, dan hapus balasan. Tersimpan di `localStorage` perangkat.
- **Backup & impor** — ekspor seluruh data sebagai JSON, atau ekspor riwayat sebagai CSV.
- **PWA offline** — bisa dipasang ke layar utama dan dibuka tanpa koneksi setelah kunjungan pertama.

## Batasan yang perlu diketahui

- Tidak ada login, API, atau integrasi resmi Shopee. Proses kirim balasan tetap manual di Seller Centre.
- Data hanya tersimpan di browser perangkat. Menghapus data situs akan menghapus riwayat dan template.
- Deteksi kategori berbasis kata kunci, bukan AI. Anda selalu bisa memilih kategori secara manual.

## Menjalankan secara lokal

Butuh Python 3 (tersedia di Termux).

```bash
chmod +x serve.sh
./serve.sh          # http://127.0.0.1:8080
./serve.sh 3000     # port lain
```

Atau:

```bash
python3 -m http.server 8080
```

Buka `http://127.0.0.1:8080/` di Chrome. Service worker dan tombol instal hanya aktif lewat HTTP/HTTPS (bukan `file://`).

## Memasang di Android

1. Buka situs Balesin di Chrome (HTTPS atau localhost).
2. Tekan tombol **Instal** di aplikasi, atau menu **⋮ → Instal aplikasi / Tambahkan ke layar utama**.
3. Balesin muncul di layar utama dan bisa dibuka seperti aplikasi biasa.

## Pengujian

Logika inti bisa diuji tanpa browser memakai [QuickJS](https://github.com/quickjs-ng/quickjs):

```bash
qjs --std tools/test-core.js
```

Pengujian antarmuka (opsional, butuh Node.js + jsdom) dilakukan terpisah dan tidak disertakan di repo ini.

## Struktur

```
balesin/
├── index.html          # Markup aplikasi
├── css/style.css       # Tema gelap, responsif
├── js/data.js          # Kategori, template bawaan, contoh ulasan
├── js/core.js          # Penyimpanan, deteksi, generator, ekspor/impor
├── js/ui.js            # Render, event, PWA, riwayat
├── manifest.json       # Manifest PWA
├── sw.js               # Service worker (cache offline)
├── icons/              # Ikon 180/192/512 px
├── tools/make_icons.py # Pembuat ikon (Pillow)
├── serve.sh            # Server lokal
└── LICENSE
```

## Lisensi

MIT — lihat [LICENSE](LICENSE).

Balesin bukan aplikasi resmi Shopee dan tidak berafiliasi dengan Shopee.

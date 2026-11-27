# GUSTENG GP — Moto 3D

Game balap motor 3D berbasis browser (three.js r128). Tanpa build step, tanpa instalasi: cukup file statis.

## Mode
- **BALAPAN**: 3 lap melawan bot AI di sirkuit oval (±2,64 km per lap). Lampu start 3‑2‑1 lalu GO, garis start/finish kotak‑kotak,
  HUD lap/posisi/waktu/lap tercepat, layar hasil di akhir. Bot memakai motor, mesin, fisika dan karakter yang sama — hanya warnanya
  berbeda (motor biru, outfit full hitam). Bisa saling slipstream (menempel di belakang lawan = lebih kencang) dan bersenggolan.
- **BEBAS**: latihan sendirian.
- **⟲ RESET** (kiri atas / tombol R): kembali ke tengah jalur menghadap arah balap, lap & waktu tetap (seperti NFS Underground 2).
  Motor juga di-reset otomatis bila nyangkut > 3 detik atau keluar lintasan. Setelah reset motor transparan 2 detik (tidak bisa bertabrakan).
- **☰ JEDA** (atau Esc): Lanjut · Reset posisi · Ulang balapan · Menu utama.
- Bot AI: jalur dalam, slipstream, memperkirakan posisi lawan untuk memilih sisi menyalip, mengerem bila terhalang, memberi jarak saat
  berdampingan, tidak memotong jalur, menepi ke luar setelah finish, reset sendiri bila nyangkut/salah arah. Peringatan SALAH ARAH,
  dan batas 30 detik setelah bot finish (lewat batas = DNF).
- Di HP game selalu landscape (Android: layar penuh + kunci landscape; iPhone: tampilan diputar otomatis).

## Struktur
```
index.html          halaman + pemuat aset (dengan progres)
js/bike.js          model motor bebek + pembalap (IK pose)
js/game.js          sirkuit, fisika, kamera, audio, kontrol, dashboard
vendor/             three.min.js r128 + GLTFLoader (lokal, tidak bergantung CDN)
assets/track.json   geometri & tekstur sirkuit
assets/bike.json    geometri & tekstur motor (skala 1:1, meter)
assets/rider.glb    karakter pembalap (rig Mixamo)
assets/engine.mp3   rekaman suara mesin
vercel.json         header cache untuk aset
```

## Menjalankan lokal
Aset dimuat dengan `fetch`, jadi buka lewat server HTTP (bukan double-click file):
```
npx serve .        # atau: python3 -m http.server 8080
```
lalu buka `http://localhost:3000` (atau `:8080`).

## Deploy ke Vercel
1. Push folder ini ke repo GitHub (semua file, termasuk `assets/` ±21 MB — di bawah batas 100 MB per file GitHub).
2. Di vercel.com → **Add New… → Project** → pilih repo.
3. Framework Preset: **Other**. Build Command: kosong. Output Directory: `.` (root).
4. Deploy. Vercel otomatis mengompres (brotli) file JSON/JS; aset di-cache 1 tahun lewat `vercel.json`.

## Kontrol
- **HP**: GAS (kanan bawah), REM (sebelahnya), pad kemudi (kiri bawah: sentuh ujung = belok penuh, geser = halus).
  1 jari di layar = putar kamera, cubit = zoom sampai wajah pembalap, ketuk 2× = reset kamera.
- **WHEELIE** (tombol di atas pad kemudi / tombol E di PC): tekan sekali untuk aktif, lalu gas = roda depan naik; tekan lagi untuk mematikan.
- **PC**: W/S atau ↑/↓ gas-rem, A/D atau ←/→ belok, E wheelie, seret mouse = putar kamera, scroll = zoom.
- Tombol **MULAI GAME** wajib ditekan sekali: browser (Safari iPhone, Chrome Android) hanya mengizinkan audio setelah interaksi.

## Catatan performa
Bayangan hanya dirender di area ±5 m sekitar motor (HP: diperbarui tiap 2 frame, peta 1024²),
resolusi layar menyesuaikan FPS otomatis, geometri motor disederhanakan ±50% tanpa perubahan bentuk yang terlihat.

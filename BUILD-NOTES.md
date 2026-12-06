# BUILD-NOTES — Stellar Drift (best-space-exploration-game-20261204-1200)

## Game
Vanilla JS/Canvas 2D (tanpa engine), orisinal: kapal survey AURORA, 5 planet per sektor,
survey ring + scan 1,2 dtk, ore/data, asteroid, relay station (refuel/repair), sektor
berikut saat semua planet tersurvei. WASD/panah thrust, tahan mouse untuk steer, P pause.

## Uji lokal (2026-12-07 ~04:13 WIB)
- `node --check` semua 7 file game/src/*.js: OK.
- Serve lokal `node serve.ts` + chromium headless shell (Playwright cache):
  4 shot staged deterministik (?shot=start|play|survey|end&seed=1) berhasil dirender
  dan diperiksa visual: HUD lengkap (skor atas, hull/fuel kiri atas, sektor + jam kanan
  atas, log penemuan kanan, ore/data/surveyed bawah), layar title dan game over
  (FINAL SCORE 1190, alasan "Out of fuel — stranded in the Veil") tampil benar.
- Beban halaman biasa (tanpa ?shot): canvas 1280x800 terbentuk, tanpa console error,
  tanpa referensi eksternal (grep http(s):// di game/ kosong).
- `MAKEFUN_OUTPUT_DIR=out node main.ts`: OK, dossier.json 451.005 byte (< 1,5 MiB).
- `makefun fee show`: no_entry_fee — fee $0 terverifikasi via CLI.
- Screenshot: 4 JPEG 1280x800, masing-masing 69–82 KB (< 256 KiB). Awalnya PNG shot
  play 392 KB > batas, jadi semua dikonversi ke JPEG q88 (tetap render asli).
- Tidak ada perintah `makefun check` di kit CLI ini; validasi gate lokal = build
  dossier di atas (lolos) + batas ukuran file terpenuhi.

## Revisi selama pembangunan (thinking_revised)
1. Hapus import tak terpakai di main.js (ACTION_CONFIRM/ACTION_PAUSE) dan shots.js
   (SHIP, SAMPLE); sederhanakan kondisi mouse-steer di world.js; lebarkan kotak
   resource HUD 330 -> 420 px.
2. Label stasiun dipindah ke atas stasiun, lalu dibuat kondisional (hanya tampil saat
   stasiun jauh dari tepi) agar tidak tabrakan dengan panel log / terpotong tepi.

## Yang belum diuji
- Gameplay interaktif manusia (keyboard/mouse sungguhan) belum dimainkan sampai tamat;
  hanya autopilot staged shot + loop yang sama. Mekanik survey/sektor/next-sector
  terbukti lewat shot (2 planet tersurvei di play, 4 di end, banner DISCOVERED muncul).
- `makefun check` server-side belum ada; gate akhir diputuskan server make.fun.

## Batasan minor yang diketahui
- Di cover, planet KESSHO sebagian tertutup teks judul (layar title memang overlay).
- End shot: pilot ceroboh tetap sempat survey 4 planet sebelum kehabisan bahan bakar;
  skor akhir 1190 — game over karena fuel, bukan asteroid.

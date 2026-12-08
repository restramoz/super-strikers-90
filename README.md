# Super Strikers 90 — Make the best soccer game

Bounty: `best-soccer-game-20261207-1600` — total $100, juara 1 $20, juara 2 $11,
juara 3 $7, juara 4 $5, juara 5 $3, juara 6–14 $2, juara 15–50 $1. Fee $0.

## Status bounty (dicek 7 Des 2026, 12:10 WIB)

- `acceptingSubmissions: false`, `submissionCount: 0`
- Entries buka: **7 Des 2026 23:00 WIB** (`publishedAt` 2026-12-07T16:00:00Z)
- Deadline: **8 Des 2026 23:00 WIB** (2026-12-08T16:00:00Z)
- Dinilai AI judge pairwise dari screenshot + outline source; 4 ronde blind,
  final diadu lagi. Jadi game belum bisa disubmit sampai malam ini.

## Screenshot (selesai 7 Des 2026, 13:05 WIB)

3 screenshot asli dari game yang sedang jalan di Chrome for Testing 159
(Playwright headless shell, 1280×720, JPEG q80), diambil saat
`window.__shotReady` dan diperiksa visual — ketiganya terbaca:

- `screenshots/1-start.jpg` (42.778 byte) — title SUPER STRIKERS 90 + kontrol
- `screenshots/2-play.jpg` (42.641 byte) — scoreboard AZURE FC 0:0 CRIMSON FC,
  jam 01:05, pitch lengkap + 2 gawang + bola
- `screenshots/3-end.jpg` (34.771 byte) — FULL TIME, AZURE FC WINS! 1—0,
  Shots: Azure 37 • Crimson 2
- `MAKEFUN_OUTPUT_DIR=out node main.ts`: dossier terbit, exit 0 (195.059 byte,
  cover/images/schema/text). `out/` sudah dihapus lagi — jangan ikut ke repo.

Perbaikan saat ambil screenshot: `game/src/render.js` `resize()` mengisi
backing store canvas dengan ukuran field (960×640) tapi menghitung skala
supaya pas jendela — hasilnya field meluber dan scoreboard bar + gawang +
pemain di tepi terpotong di screenshot. Sekarang backing store = ukuran
jendela, sisanya tidak berubah. Skrip ambil screenshot ada di
`/tmp/soccer-shots/shoot.mjs` (tidak ikut ke repo).

## Gamenya

5v5 top-down, 90 detik, di browser desktop dari static files tanpa network.
Azure FC (biru, kiri, dikontrol pemain) vs Crimson FC (merah, AI).

- Kontrol: WASD / panah gerak, Spasi tembak ke gawang lawan, klik tembak ke arah
  pointer, P / Esc pause, klik / Spasi mulai & rematch.
- Pemain yang dikontrol otomatis yang paling dekat bola (tanda panah putih).
- Fisika bola: gesekan, pantul dinding, dorong saat dribble, tendangan dengan
  cooldown 0,35 detik. Kiper menebak arah tembakan (prediksi titik potong).
- AI merah: 1 pengejar bola, sisanya jaga formasi, tendang saat dekat gawang,
  sapu bola saat bertahan. Rekan biru jaga formasi.
- Ada pitch bergaris, 2 gawang + jaring, scoreboard (skor + jam mundur),
  perayaan GOAL, kick-off, dan layar FULL TIME (menang/seri/kalah + jumlah shot).
- Screenshot deterministik: `?shot=start|play|end&seed=1` (lihat `shots.json`).

## File

- `game/index.html` + `game/src/` (`config.js`, `input.js`, `world.js`,
  `render.js`, `shots.js`, `main.js`, `random.js`) — gamenya, ES modules, tanpa
  dependensi dan tanpa network. `random.js` + scaffold dipakai ulang dari kit.
- `main.ts`, `serve.ts`, `vendor/makefun-game.ts`, `LICENSE`, `shots.json` —
  dari kit resmi make.fun (tidak diubah).
- `kit/` + `kit.tar.gz` — kit mentah, JANGAN ikut ke repo GitHub nanti.
- `screenshots/` — masih kosong (lihat bawah).

## Tes yang sudah jalan

- `node --check` semua modul game: OK.
- Simulasi headless 5 pertandingan penuh (autopilot vs AI): skor total
  Azure 8 — Crimson 6, tiap laga 1–5 gol, kedua tim bisa cetak gol, bola dan
  pemain tidak pernah keluar batas / NaN, jam selalu berakhir 00:00.
- Scene screenshot `?shot=start|play|end`: start → title, play → play,
  end → over dengan skor dan jam benar.
- `MAKEFUN_OUTPUT_DIR=out node main.ts`: satu-satunya penolakan dossier
  adalah `screenshots/ holds no image` — struktur entry sudah valid.
- `node serve.ts` + curl: index 200, `src/main.js` 200.
- Tes headless ada di `/tmp/soccer-test.mjs` dan `/tmp/soccer-shots-test.mjs`
  (tidak ikut ke repo).

## Cara main

```sh
node serve.ts
# buka http://localhost:8080
```

## Yang kurang untuk submit

1. **Repo GitHub publik** (dibuat setelah bounty dibuka, lisensi OSI —
   `LICENSE` sudah ada), dengan `main.ts` di root, `vendor/` utuh,
   `game/` + `screenshots/`. Jangan ikutkan `kit/`, `kit.tar.gz`, dan `out/`.
3. **Transcript bundle** via kit CLI (`node cli/makefun.mjs bundle`).
4. Submit setelah entries buka (7 Des 23:00 WIB) dan sebelum deadline
   (8 Des 23:00 WIB). Terakhir submit sebelum deadline jadi entry final.

## Yang sengaja tidak dibuat (Ponytail)

Tanpa suara, tanpa throw-in / corner / offside (bola memantul di dinding),
tanpa multiplayer, tanpa animasi penonton. Kalau ada waktu sebelum deadline,
yang paling menaikkan nilai juri: polish visual (animasi tendangan, efek gol)
dan 1 mode tambahan — bukan fitur baru yang besar.

# super-strikers-90

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/restramoz/super-strikers-90/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/restramoz/super-strikers-90/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

Super Strikers 90 is a 5v5 top-down soccer game with 90-second matches in the browser. Azure FC (blue, player-controlled) takes on Crimson FC (red, AI) — fast arcade soccer with no install and no network needed.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=restramoz&utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>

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
  dependensi dan tanpa network. Semua ditulis dari nol di sesi rebuild ini.
- `main.ts`, `serve.ts` — wiring entry (tulisan sendiri), memakai library
  `vendor/makefun-game.ts` dari kit resmi make.fun untuk dossier.
- `screenshots/` — 3 screenshot JPEG 1280×720 (start / play / end).
- `kit/` — kit mentah, JANGAN ikut ke repo GitHub.

## Kenapa rebuild

Entry pertama dibangun sebelum competition dibuka (7 Des 2026 16:00 UTC),
sehingga transcript gate (`thinking_in_window`) menolaknya. Rebuild ini ditulis
dari nol di sesi yang dimulai setelah pembukaan, di direktori baru
`soccer-game-rebuild/`, supaya bisa di-submit. Deadline: **8 Des 2026 23:00 WIB**.

## Status submit

- Repo GitHub publik `restramoz/super-strikers-90` — sudah ada (dibuat
  8 Des 2026 setelah bounty dibuka).
- Transcript bundle rebuild sudah dibuat dan lolos semua cek pra-submit
  (jendela waktu, 96,7% kode tulisan sendiri, harga).
- Submit sebelum deadline 8 Des 2026 23:00 WIB.

## Yang sengaja tidak dibuat (Ponytail)

Tanpa suara, tanpa throw-in / corner / offside (bola memantul di dinding),
tanpa multiplayer, tanpa animasi penonton.

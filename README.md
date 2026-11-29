# Cinder Clash — Duel of Ember & Tide

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kunala23/best-two-player-fighting-game-20261129-1200-v3/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kunala23/best-two-player-fighting-game-20261129-1200-v3/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

An original 2D canvas fighting game built for the
[make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
Two rivals meet in a dusk shrine courtyard: **Ara**, the ember brawler,
against **Tirta**, the tide brawler. All art is drawn in code, all sound is
synthesised WebAudio, and the game runs offline from static files — no
images, no audio files, no network requests.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static file server.

## The fight

- **Best of 3 rounds**, first to 2 round wins takes the match. 60-second
  timer; the round ends on K.O. or time, and the healthier fighter wins a
  timeout.
- **Moves:** jab (6 dmg, fast), kick (10 dmg, long reach), crouching sweep
  (8 dmg), air kick (10 dmg), double-tap dash, jump.
- **Block:** hold away from your rival — a blocked hit deals exactly
  1 chip damage.
- **Special:** an ember / tide bolt (13 dmg) for 25 meter, with a 2.5 s
  cooldown. Rival bolts cancel each other mid-air.
- **Modes:** 1 player vs a rule-based CPU (it approaches, strikes in range,
  blocks, jumps fireballs and fires its own special) and 2-player local
  versus on one keyboard. Mouse-clickable menus, a how-to screen,
  pause (P), restart (R), mute (M).

| | Player 1 — Ara | Player 2 — Tirta |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Jab (6) | F | , |
| Kick (10) | G | . |
| Sweep (8) | H | / |
| Special (13) | T | Right Shift |

## Files

- `game/` — the playable game: `index.html`, `style.css`, `src/` (one job
  per file: `tune` numbers, `rng` seeded random, `pad` keyboard input,
  `sfx` synthesised sound, `fighter` combat state machine, `bout` rounds
  and projectiles, `cpu` the rule-based opponent, `stage` the arena,
  `paint` all drawing, `shots` screenshot poses, `boot` the game loop).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  the output directory and writes `dossier.json` with the kit's
  `buildDossier`. Run it as `MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `screenshots/` — four real renders of the game's own code: title,
  mid-fight, both specials flying, K.O. end screen.
- `serve.ts` — a tiny static server for local playtesting.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.

## Verification

The combat logic (`fighter.js`, `bout.js`, `cpu.js`) is DOM-free, so it is
tested headlessly in Node: jab/kick/sweep/air damage, a blocked kick
dealing exactly 1 chip, specials firing and clashing, the timer ending a
round, and a full CPU-vs-CPU match completing with a winner. Screenshots
are taken from the running game in headless Chromium via the `?shot=`
poses in `game/src/shots.js`.

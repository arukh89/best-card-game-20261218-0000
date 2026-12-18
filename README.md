# Cekih: Indonesian Village Rummy — 4-Player Hajatan Card Game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/arukh89/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/arukh89/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

The card game Indonesian villages play lesehan on a pandan tikar the night
before a wedding or circumcision feast — rebuilt as a complete offline
browser game. Four players (you, Pak RT, Bang Udin, Kang Asep), seven cards
each from a 52-card remi deck plus two jokers. Build seri (3+ consecutive,
one suit, no As) and kembar (3–4 of a rank); your first meld must be a pure
seri without a joker or a set of As. Pull one of the three open discards
only when it melds at once with two cards in hand — the cards above it come
along too. Jokers are wild but can never be discarded, except as the tutup
card: discard your last card with everything else melded for ten times its
value (joker tutup = +500). Melds score plus, leftovers minus, a joker left
in hand is −100. Melds left in hand still score plus. Race to 200 points or six rounds. The AI neighbours
remember every discard and refuse to feed the next player. The depth is
readable on the table: a big meld tray per player on the tikar (laid runs
and sets, dashed slots for the melds still to come) and a chalk
race-to-close panel — round, leader/target, your melds toward the close,
the ×10 tutup bonus, the live pull opportunity, and a close-preview
calculator: your exact score if the round ended now (melds, deadwood,
net) — and when a tutup is on, the winning card and its exact total
("CLOSE WITH A♦ = +240 PTS"), computed by the same scoring code that
pays the round. English-first labels, kampung words kept as flavour. Warm hanging
bulb, janur kuning, kopi and pisang goreng, chalk scoreboard — kampung,
not casino. Seeded matches, three difficulties, keyboard and mouse,
synthesized sound, no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the dossier with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22.18+).

## Layout

- `game/index.html` — the playable game, static files only
- `game/src/cards.js` — remi deck, suits, scoring values, seeded RNG
- `game/src/melds.js` — seri/kembar rules, opening meld, discard pulls
- `game/src/engine.js` — match/round engine, kampung AI, balance bot
- `game/src/render.js` — tikar table, seats, chalkboard, title, end screens
- `game/src/main.js` — input, keyboard, AI turn flow, staged screenshots
- `game/src/audio.js` — WebAudio synth sound, no audio files
- `screenshots/` — cover table, title, victory, defeat

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

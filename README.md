# Emberledger — Deckbuilder Card Game Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/arukh89/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/arukh89/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original deckbuilder card game that plays offline in a desktop browser. Duel nine vault keepers across three zones with 36 cards in three suits — ▲ Ember (burn & burst), ● Tide (block & draw), ◆ Thorn (poison & weaken). The enemy's next three intent cards are always face-up, so every hand is a decision: block the telegraphed hit, weaken it, or kill first. Chain all three suits in one turn for the Trinity Combo, draft cards after each battle, buy relics at the vault market, rest to heal or upgrade, bargain at strange events, and take the Thorn Crown at step 9. Seeded runs, three difficulties, keyboard and mouse, synthesized sound, no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand in the dossier with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` (Node 22.18+).

## Layout

- `game/index.html` — the playable game, static files only
- `game/src/cards.js` — 36-card catalogue, suits, relics, upgrades
- `game/src/enemies.js` — 9 foes with face-up intent cycles
- `game/src/engine.js` — pure seeded run engine (also drives the balance bot)
- `game/src/render.js` — every screen: title, map, battle, market, rest, event, victory, defeat
- `game/src/main.js` — input, keyboard, staged screenshot states
- `game/src/audio.js` — WebAudio synth sound, no audio files
- `screenshots/` — cover battle, title, victory, defeat

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>

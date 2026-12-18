# Ember & Tide — an open-hand card duel

[![make.fun bounty](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/0xsolsepatu/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/0xsolsepatu/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

A complete, original card game for the
[make.fun best-card-game bounty](https://make.fun/bounty/best-card-game-20261218-0000).
Both hands lie face-up on a lamplit table: read the Hollow Bell's cards,
chain suits, echo Stars, and bring its 36 life to zero before it rings
you out.

## How to play

- Open `game/index.html` in a desktop browser — it plays fully offline,
  no build step and no network request.
- **Mouse:** click a card in your hand to play it; click END TURN when done.
- **Keyboard:** `1`–`7` play a card, `←`/`→` choose, `Enter` ends your
  turn, `Space` starts, `R` restarts, `M` mutes the synthesized sounds.

## The rules in one breath

Four suits, told apart by colour and shape: **▲ Ember** burns for +1,
**● Tide** heals and shields, **◆ Leaf** draws a card, **★ Star** echoes
+3 into your next card. Playing the same suit twice in a turn chains for
+2. Energy grows by one every round. The Keeper's hand and its intent
are always on show, so every turn is a decision you can read and counter.

## Layout

- `game/` — the static game (`index.html`, `style.css`, `src/` split into
  cards, engine, render, audio and main).
- `screenshots/` — four real browser renders: the table, the title, a
  victory and a defeat.
- `main.ts` — Node 22 hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` via
  `vendor/makefun-game.ts` (the kit's copy, unchanged).
- `LICENSE` — MIT.

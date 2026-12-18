# Emberfall Duel

[![make.fun best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/joshwilsonwill-boop/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/joshwilsonwill-boop/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the make.fun bounty: https://make.fun/bounty/best-card-game-20261218-0000

An original duelling card game. You face the Warden across a felt table,
five cards in hand, energy to spend each round, and one telegraphed intent
to read before it lands.

## How to play

- Play cards with the mouse or keys 1-5. Arrow keys plus Enter also work.
- Space or the END TURN button ends your turn. M mutes, R restarts.
- Energy refills each round and grows as the duel goes on.
- Drop the Warden to 0 life before it drops you.

## The four suits

- EMBER (flame, orange): deal damage equal to value. Beats THORN.
- THORN (diamond, green): gain shield and deal 2. Beats TIDE.
- TIDE (drop, blue): heal half value, draw a card at value 6 or more. Beats GALE.
- GALE (swirl, violet): deal half damage and draw a card. Beats EMBER.

Suits differ by shape as well as colour, so the table reads at a glance.

## Combos and counters

- CHAIN: play the same suit twice in a row in one turn for +2 power.
- RUN: play values one apart in sequence for +3 power.
- COUNTER: play the suit that beats the Warden intent suit for +3 power,
  and an incoming attack or drain is weakened by 3.

The Warden telegraphs ATTACK, GUARD, CHARGE or DRAIN with its suit, so
every turn is a choice: counter it, shield through it, heal past it, or
race it with chains and runs.

## Build

- Open game/index.html in a desktop browser to play. No network, no assets:
  all art is drawn in code and all sound is procedural WebAudio.
- Run `MAKEFUN_OUTPUT_DIR=out-test node main.ts` to copy game/ and
  screenshots/ into out-test and write dossier.json.
- Screenshots are staged with ?shot=table, ?shot=title, ?shot=win and
  ?shot=loss, each a deterministic seeded state.

# Harbor Lights FC vs Northgate Rovers — Harbor Cup Final

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/gp897318-beep/g290-soccer-game/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/gp897318-beep/g290-soccer-game/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

**Harbor Lights FC vs Northgate Rovers** is a complete 2D soccer game built
for the [make.fun "Make the best soccer game" bounty](https://make.fun/c/best-soccer-game-20261207-1600):
a Cup Final at Lantern Bay Arena, 27,183 fans in the stands, 90 minutes on
the clock — and a last-minute winner waiting at 90+2'.

## How to play

- **WASD / Arrow keys** — move the highlighted player.
- **SPACE** — pass to the best teammate in space.
- **S** or **click a goal** — shoot (shots rise; top corners beat the keeper).
- **Click the pitch** — pass to that spot.
- **SHIFT** — sprint (drains stamina; tired players run slower).
- **1–4** — tactics: Pass Wide (low risk), Through Ball (high risk), Counter,
  Hold & Recycle (+4% stamina).
- **P** — pause and open the tactics board (formation 2-2-1, stamina watch).
- **M** — mute.

## Modes

1. **Cup** — the Final tonight, after the road through QF and SF.
2. **League** — Matchday 12, top of the table, one point clear.
3. **Penalties** — shootout, best of 5, sudden death. Click a corner to place
   your shot; top corners beat Bram Okafor most of the time.

## What is in the game

- A full match that can end: kick-off, 1st/2nd half, half-time talk, FULL TIME,
  then the Champions screen with a 6-category tally, a grade and a next-match
  pick.
- Passing, pressing, shooting and stamina that reward shaping a move rather
  than chasing the ball: teammates make support runs, the nearest two press,
  the keeper tracks the ball and dives at loose shots.
- A crowd that reacts: the stands jump and the confetti flies when the ball
  crosses the line.
- 12 named players with shirt numbers and readable kits (Harbor blue vs
  Northgate red), a named stadium, a named tournament, a live match log and a
  radio commentator.
- Everything is invented for this game — no commercial names, characters,
  art or music.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Static files only (`game/`), no network requests, no build step. Screenshots
in `screenshots/` are real renders of the game's own code in a browser
(`?shot=goal|cover|tactics|win`).

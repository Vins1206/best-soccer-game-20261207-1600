[![Make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/Vins1206/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/Vins1206/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

# Harbor Lights — Five-a-Side Soccer

An original top-down 5v5 arcade soccer game that runs entirely from static
files in a desktop browser, with no network requests. Harbor Lights (teal)
host Ember Rovers (orange) in a two-minute match on a striped harbour-side
pitch: pass, sprint, shoot, and beat the keeper before the clock runs out.

## How to play

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080) and play in desktop Chrome.

- **Move:** WASD or arrow keys (the white ring marks your player; control
  switches to the Harbor Lights player nearest the ball)
- **Shoot:** Space — hold nothing, just tap; shots rise and dip
- **Pass:** X, or click anywhere on the pitch to pass toward that spot
- **Sprint:** hold Shift — sprinting drains stamina, jogging restores it
- **Start / restart:** click, or press Enter; press R after full time
- **Mute:** M

## What is in the game

- A full match: kickoff, a 2:00 clock, goals, a goal celebration with a
  jumping crowd and confetti, and a full-time result screen
- Passing, pressing, shooting and stamina that reward building a move
  instead of chasing the ball
- Teammate and opponent AI: support runs, marking, pressing, and a keeper
  who tracks the ball and rushes out on close shots
- Synthesised sound (whistle, boot, crowd cheer) made with WebAudio — no
  audio files, no network
- Arcade rules: the ball stays in play off the boards, so the match never
  stalls on a throw-in

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit library
- `vendor/makefun-game.ts` — the kit library, unchanged
- `game/index.html` — the page; `game/src/` is the game, one job per file:
  `config.js` (pitch, teams, rules), `random.js` (seeded RNG),
  `input.js` (keyboard and mouse), `physics.js` (ball and tackles),
  `ai.js` (teammates, opponents, keeper), `world.js` (match state, clock,
  goals), `render.js` (pitch, players, crowd, scoreboard),
  `shots.js` (staged screenshot scenes), `main.js` (game loop)
- `screenshots/` — four real renders of the game: kickoff, open play, a
  goal celebration, and full time

Run the hand-in locally with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see `LICENSE`.

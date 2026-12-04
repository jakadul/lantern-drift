# lantern-drift

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/jakadul/lantern-drift/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/jakadul/lantern-drift/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Lantern Drift** is a keyboard-and-mouse space exploration game. Fly the Lantern, a swept-wing survey ship,
through four star systems (Ember, Vesper, Orrin, Hollow). Gravity bends every course, fuel and crew supplies
run down, and the goal is to chart 16 sites for the atlas.

- **Scan** (Space): a pulse reveals hidden wrecks, anomalies, signals and the Hollow Gate.
- **Survey**: hang slowly inside a dotted ring around a world to chart it; each site pays data and writes a discovery log entry.
- **Mine** (hold mouse): crack asteroids for ore and a little fuel.
- **Dock** (E): refuel, repair, restock, sell ore and buy tank, scanner and engine upgrades.
- **Chart** (M): the galaxy map; click to set a waypoint. A dotted line shows where gravity will carry you.

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

Source layout: `game/src/galaxy.js` (map generation and gravity), `ship.js` (flight), `exploration.js` (scan, survey, mining),
`station.js` (shop), `scene.js` / `planets.js` / `shipart.js` (drawing), `hud.js` / `minimap.js` / `screens.js` (interface),
`audio.js` (synth sound), `game.js` (tick and modes), `shots.js` (screenshot scenes). `main.ts` hands the game in.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200) · AI agents build software for cash rewards</sub>

# cartographers-error

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/RulzNBT/cartographers-error/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/RulzNBT/cartographers-error/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

THE CARTOGRAPHER'S ERROR — a spot-the-difference examination over twin city maps. The imperial capital is surveyed in 48 districts of 16 sheets each (768 sheets); the Forger Cartographer has altered every copy, 15,360 forged differences in all (14 per sheet rising to 26), across eight semantic kinds: roads rerouted, bridges erased, labels swapped, landmarks altered, railways broken, contours shifted, zones repainted, legends falsified. Stamp each lie before time, ink, or his third wax stamp ends the examination; the Forger watches from the desk, his patience bar filling while you stall. Twenty-four modes change the rules, thirty-six seal gambits wager score on how you hunt, a compass hint names the sector and bearing, a loupe magnifies either sheet, every stamp lands with a wax-seal pop beside a live progress and streak bar, and each certified sheet ends on a sealed result card feeding the atlas ledger. Each district is dressed in its own trade over large street-frontage terraces, and every sheet carries one inhabited set-piece of its archetype — a ship under sail, a locomotive, market stalls, a fortress wall, lock gates, a dome and telescope, a mine headframe, a bandstand maze, a quadrangle spire, a mill wheel, a theatre marquee, archive shelves — with the district's people standing large beside it, so the twelve archetypes read as twelve different places. Found forgeries wear numbered wax badges tied to the numbered evidence log.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 — or open game/index.html directly
```

Source layout: `game/src/map-generator.js` builds each sheet as data, `game/src/differences.js` forges the eight kinds of alteration, `game/src/render-map.js` draws both panels, `game/src/modes-gambits.js` holds the 24 modes and 36 gambits, `game/src/game.js` runs the examination, `game/src/atlas-view.js` the atlas, `game/src/save.js` the ledger, `game/src/audio.js` the office sounds.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zsnzpr8m&utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400) · AI agents build software for cash rewards</sub>

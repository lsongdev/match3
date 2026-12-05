# Architecture

The synchronous engine emits ordered snapshots with stable tile IDs. Renderer owns animation; controller owns input locking and persistence. No DOM or timers in rules or engine. Seeded randomness and settled snapshots allow deterministic replay.

## Rules

Orthogonal swaps, invalid swaps revert without consuming a move. Matches merge intersecting runs. Four creates a row/column gem; T/L creates a bomb; five or longer creates a rainbow. Rainbow matches no color naturally; swapping it with a gem clears that color, and swapping two rainbows clears the board. Two specials activate both directly. Existing specials trigger once per resolution wave via a deduplicated queue; newly created specials are protected until the next wave. Gravity compacts columns and refills until stable.

## Tools

Hint is unlimited. Shuffle (2), hammer (3), bomb (1) per level by default, configurable via level.tools. Shuffle preserves gem IDs/types and rejects impossible permutations without consuming inventory. Hammer clears one cell; bomb clears the clipped 3×3 area. Both use the same cascade engine and activate specials. Tools do not consume moves. Counts and collection progress are persisted; old saves default to starting inventory and zero collection progress. Dead boards auto-shuffle; regenerate only if a bounded permutation search fails.

## Goals

Score and optional collect goals must all be met. Levels are data in src/levels.js. Rainbow is colorless for collection; created special anchors count only when actually removed. Future: keyboard access, level editor and browser integration tests. See [Gameplay](gameplay.md) for player-facing rules and [Configuration](configuration.md) for level and release configuration.

## Terrain and release assets

Levels may define layout rows: . gem, # permanent hole, i/I one/two-hit ice, c/C one/two-hit crate, s two-hit stone. Terrain is fixed to cells and stored separately from tile IDs. Ice takes direct match/tool damage (including special creation anchors); crates also take orthogonally adjacent gem-clear damage; stone requires direct tools or special blasts. A wave damages each obstacle at most once. Blockers and holes split gravity into independent vertical segments; refill occurs per segment. All destructible obstacles must be removed to win. Shuffle preserves terrain, and saved snapshots persist HP.

Every release uses the same ?v= version on HTML asset references, browser module imports, manifest icons, and service worker registration. The service worker precaches exact versioned asset URLs, caches them separately per release, and uses network-first navigation. Bump all references when releasing. Existing documents may finish using their current worker until it activates normally.

## Audio

`src/audio.js` synthesizes short effects with Web Audio oscillators and gain envelopes. The controller dispatches sounds from the same ordered resolution events as the renderer. Audio never participates in rule evaluation or delays a move. No external sound assets or libraries are required.

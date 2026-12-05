# Architecture

The engine has no DOM, timers or renderer dependency. A move resolves synchronously and returns an ordered sequence of immutable-in-practice board snapshots with stable tile IDs. The renderer interpolates between snapshots, while the controller locks input until playback completes. Only settled game state is persisted, including PRNG state and tile ID counter.

Rules: orthogonal swaps; invalid swaps revert without consuming a move; horizontal and vertical matches are deduplicated; gravity compacts columns; refill repeats until stable; cascades increase score by the cascade index. Dead boards are regenerated (not a permutation of the old board). Initial board generation rejects immediate matches and dead boards. The engine is deterministic for the same seed and actions.

Levels are static data in src/levels.js. Add collection goals, special tiles, masks, blockers and a level editor after the core is stable. The Canvas renderer owns display positions and particles; input uses Pointer Events. No runtime dependencies or build step.

Future: sound, richer goals, special gems, keyboard accessibility, browser integration tests, deployment automation. Bump the service worker cache version when changing asset lists or making incompatible updates.

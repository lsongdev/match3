# Architecture

The synchronous engine emits ordered snapshots with stable tile IDs. Renderer owns animation; controller owns input locking and persistence. No DOM or timers in rules or engine. Seeded randomness and settled snapshots allow deterministic replay.

## Rules

Orthogonal swaps, invalid swaps revert without consuming a move. Matches merge intersecting runs. Four creates a row/column gem; T/L creates a bomb; five or longer creates a rainbow. Rainbow matches no color naturally; swapping it with a gem clears that color, and swapping two rainbows clears the board. Two specials activate both directly. Existing specials trigger once per resolution wave via a deduplicated queue; newly created specials are protected until the next wave. Gravity compacts columns and refills until stable.

## Tools

Hint is unlimited. Shuffle (2), hammer (3), bomb (1) per level by default, configurable via level.tools. Shuffle preserves gem IDs/types and rejects impossible permutations without consuming inventory. Hammer clears one cell; bomb clears the clipped 3×3 area. Both use the same cascade engine and activate specials. Tools do not consume moves. Counts and collection progress are persisted; old saves default to starting inventory and zero collection progress. Dead boards auto-shuffle; regenerate only if a bounded permutation search fails.

## Goals

Score and optional collect goals must all be met. Levels are data in src/levels.js. Rainbow is colorless for collection; created special anchors count only when actually removed. Future: blockers, masks, sound, keyboard access, level editor, browser tests and deployment.

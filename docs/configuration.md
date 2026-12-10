# Configuration

[Gameplay](gameplay.md) · [Architecture](architecture.md)

Match3 has no backend, environment variables, runtime dependencies, or build step. Levels are configured in [`src/levels.js`](../src/levels.js) as an exported JavaScript array. Edit the array to add or tune levels; the engine, renderer and HUD consume the same data.

## Level fields

| Field | Type | Required | Meaning |
| --- | --- | --- | --- |
| `width` | integer | Yes | Columns, at least 3 |
| `height` | integer | Yes | Rows, at least 3 |
| `colors` | integer | Yes | Number of gem colors, 3–6 |
| `moves` | positive integer | Yes | Initial move allowance |
| `target` | positive integer | Yes | Required score |
| `collect` | array | No | Color collection objectives; defaults to no collection requirement |
| `tools` | object | No | Per-level overrides for limited-use tool inventory |
| `layout` | string array | No | Terrain map; defaults to a full rectangular board |

The game validates board dimensions, color count and layout syntax. Authors should also ensure positive moves/target, valid collection colors and nonnegative integer tool counts; these are authoring constraints, not all enforced by the current engine.

Levels are displayed and played in array order, starting at level 1. The stored level index is zero-based. Append new levels rather than reorder existing entries when preserving the meaning of existing saved progress.

### Minimal level

```js
{ width: 8, height: 8, colors: 5, moves: 22, target: 1500 }
```

### Color collection

```js
collect: [
  { color: 0, target: 20 },
  { color: 3, target: 15 },
]
```

Color IDs are zero-based, and only IDs smaller than `colors` can appear in the generated board. Use one objective per color with a positive integer target. All collection objectives and the score objective must be met together.

| ID | Color |
| ---: | --- |
| 0 | Red |
| 1 | Yellow |
| 2 | Green |
| 3 | Blue |
| 4 | Purple |
| 5 | Orange |

### Tool inventory

```js
tools: { shuffle: 2, hammer: 4, bomb: 2 }
```

Defaults are `{ shuffle: 2, hammer: 3, bomb: 1 }`. Partial overrides are merged with these defaults. Set a count to zero to disable that tool for the level. Hint is unlimited and has no configurable inventory.

## Terrain layout

Each string is one row, top to bottom. Characters map to columns from left to right. There must be exactly `height` strings, each containing exactly `width` characters, with no spaces or indentation inside the strings.

| Character | Terrain | Initial HP | Allows gems |
| --- | --- | ---: | --- |
| `.` | Normal cell | — | Yes |
| `#` | Permanent hole | — | No |
| `i` | Single-layer ice | 1 | Yes |
| `I` | Double-layer ice | 2 | Yes |
| `c` | Single-layer crate | 1 | No |
| `C` | Double-layer crate | 2 | No |
| `s` | Stone | 2 | No |

All destructible terrain is automatically a completion objective; no additional obstacle goal field is required. Ice is a cell overlay; crates, stones and holes are blockers. Once a crate or stone is destroyed, the cell becomes a normal playable cell. A hole never changes.

### Complete example

```js
{
  width: 8,
  height: 8,
  colors: 5,
  moves: 32,
  target: 2200,
  collect: [{ color: 2, target: 15 }],
  tools: { hammer: 4, bomb: 2 },
  layout: [
    '#......#',
    '........',
    '..i..I..',
    '..c..C..',
    '...##...',
    '..s..s..',
    '........',
    '#......#',
  ],
}
```

This level requires 2,200 points, 15 green gems and all six destructible obstacles removed. It starts with two shuffles (default), four hammers and two bombs.

## Level design and validation

- Leave enough connected playable cells to allow horizontal or vertical triples and neighboring swaps. Initial boards must be match-free and contain at least one valid swap. The engine retries generation up to 500 times; impossible layouts can fail.
- Color count, move allowance, score, collection targets, terrain density and inventory jointly affect difficulty. A generated playable board is not a guarantee of winning the level.
- Place stone within reach of special blasts or allocate adequate tools. Two-hit obstacles need damage in two different resolution waves.
- Gravity is segmented vertically, and isolated playable segments refill independently.
- Exercise multiple seeds and actually play-test new levels; the hint algorithm finds a legal move, not an optimal move or a proven solution.

Run tests with `npm test` (Node.js 22 in CI). To play locally:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. Browser modules can be served directly; no bundler is needed.

## Saved state

Local storage key: `match3.v1`. Contextual tips are repeatable and do not use local storage. Older first-use tip records are ignored.

```js
{
  index: 0, // index into levels
  state: {
    seed: 123,
    nextId: 50,
    score: 0,
    moves: 20,
    collected: [0, 0, 0, 0, 0],
    tools: { shuffle: 2, hammer: 3, bomb: 1 },
    terrain: [/* null or { type, hp } (holes omit hp) */],
    board: [/* null or { id, color, type? } */],
  },
}
```

The board and terrain are flat, row-major arrays of `width * height` entries. The index of a cell is `y * width + x`. Gem types are absent for normal gems, or `row`, `column`, `bomb`, `rainbow`. Terrain types are `hole`, `ice`, `crate`, `stone`. This is runtime state, not the level authoring format.

Changing an existing level may make a saved board incompatible (for example changing dimensions or obstacle locations); the UI then starts a fresh game at that level. Some compatible saves retain their old move allowance and tool counts. Restart to apply new starting values. There is no separate per-level best-score or completion-history store yet.

For engine tests, instantiate `new Game(level, seed)` to reproduce a starting board and random sequence, or `new Game(level, seed, snapshot)` to restore one. The browser uses a time-based starting seed for new games.

## Sound

Sound effects are generated by the browser's Web Audio API in `src/audio.js`. The `soundPattern` function defines original tone sequences and `createAudio` controls playback and master gain (default 0.65). The independent `match3.sound.v1` local storage preference is `on` or `off`; sound defaults to enabled. Unsupported or suspended audio contexts fail silently without affecting the game. Audio is unlocked or retried on pointer, touch, click and keyboard gestures; a short-lived pending effect is played when the context resumes. iOS system silent mode may suppress Web Audio. Audio is unlocked by a user gesture and active voices are stopped when the page becomes hidden.

## Static resource versions and deployment

The current release uses `?v=0.6.2` for browser resources. For a runtime release, update the version consistently in:

- `package.json`
- `index.html`: CSS, module entry, manifest and icon references
- `src/main.js` and `src/engine.js`: local module imports/re-exports and service worker registration
- `manifest.json`: icon URLs
- `sw.js`: version constant, precache list when files change

All browser dependency URLs must agree with the service worker's precache URLs. Adding new imported resources also requires including them in the precache list. The service worker uses network-first navigation and separate caches for each version, and older caches are removed on activation. Asset paths remain relative to support deployment under a subpath such as `/match3/`. An existing open page can continue using its old worker until the normal activation lifecycle completes.

The project is static-host compatible. Documentation-only changes do not require bumping the runtime asset version.

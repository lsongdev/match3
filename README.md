# Match3

A lightweight, dependency-free Match-3 game built with vanilla JavaScript and Canvas 2D.

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Run `npm test` for engine tests.

The synchronous game engine emits animation events; the Canvas renderer plays them independently. Levels are data-driven. No bundler or runtime dependencies.

## Documentation

- [Gameplay](docs/gameplay.md) — controls, scoring, special gems, tools and obstacles.
- [Configuration](docs/configuration.md) — level definitions, terrain, inventory, saves and asset versions.
- [Architecture](docs/architecture.md) — engine, rendering and state design.

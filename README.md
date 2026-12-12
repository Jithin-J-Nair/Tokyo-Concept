# Small Tokyo

An interactive Shibuya explorer on photorealistic 3D tiles, with a static illustrated diorama of the scramble and a grid for baking a wider corridor.

渋谷のフォトリアル3Dビューアと、スクランブル交差点まわりの手描きダイオラマです。界面の文言は英語です。建物名などの地図データには日本語が含まれます。

[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-16-black)](package.json)
[![CI](https://github.com/Jithin-J-Nair/Tokyo-Concept/actions/workflows/ci.yml/badge.svg)](https://github.com/Jithin-J-Nair/Tokyo-Concept/actions/workflows/ci.yml)

## What it is

Small Tokyo is a local visual study of Shibuya, not a published map product. The package name is `small-tokyo`.

Three pieces sit in one repository:

| Piece | What you get |
| --- | --- |
| Next.js explorer | Orthographic 3D view centered on Shibuya Crossing. Streams photorealistic 3D tiles, with day and night lighting, three landmark jumps, and a pan limit around the Tokyo 23 wards. |
| Pocket Tokyo | A static illustrated diorama of a stitched plot about 700 m across. Open it with a static file server. No API key. |
| Bake grid | A geographic plan from Shibuya toward Tokyo Bay. A script can capture overlapping orthographic frames for later illustration. Captured PNGs are not committed. |

The home page needs a map-tiles key. Pocket Tokyo does not.

## Key features

**Explorer** (`/`, `src/components/tokyo/`)

- Photorealistic 3D tiles, reoriented at Shibuya Crossing (35.6595 N, 139.7004 E).
- Day and night lighting.
- Landmark rail: Shibuya Crossing, Shibuya Sky, Miyashita Park.
- Reset view, and panning clamped to an approximate Tokyo 23-wards box (`src/lib/tokyoBounds.ts`).
- Coarser tiles first, then a sharper pass. Phones and low-core devices use a smaller pixel ratio and cache (`src/lib/tilesPerf.ts`).
- Optional **Paint this view**. It is off unless `ILLUSTRATE_ENABLED` is `1` and `ARENA_API_KEY` is set. The route posts the current canvas to an image-edit API so the redraw keeps that frame. Same-origin only, with an in-memory limit of 3 posts per 10 minutes.

**Pocket Tokyo** (`pocket-tokyo/`)

- `index.html` loads the stitched `map.html` (plot size 700 m in `pocket-tokyo/stitched/work/scene.json`).
- Drag to turn. Scroll to zoom, or pinch on a narrow screen.
- Season chips (spring, summer, autumn, winter) and named views, including the scramble.
- Geometry comes from OpenStreetMap extracts checked into `pocket-tokyo/stitched/work/`.
- Separate 200 m pages remain under `pocket-tokyo/tiles/` (`c`, `n`, `s`, `e`, `w`) and in `pocket-city-shibuya/`.

**Bake**

- `npm run blueprint:tokyo` writes the grid with no network calls: 250 m footprints at 2048×2048, 20 m overlap (230 m step), 42 columns × 24 rows (1008 tiles). Bounds and camera notes are in `tokyo-bake/BLUEPRINT.md`.
- `npm run bake:tokyo` captures that grid through the `/bake` route. It skips PNGs that already exist.
- `/bake` is available in development. If `BAKE_SECRET` is set, the page and the key route both require that secret.

`src/components/map/` is an illustrated tile viewer (4×4 tiles, 768 px, 280 m). No page mounts it. `public/tiles/` currently contains `manifest.json` only.

## Demo

Winter scramble frame of the stitched diorama:

![Pocket Tokyo winter scramble view](pocket-tokyo/shots/map-winter-scramble.png)

Same folder: `map-winter-109.png`, `map-winter-bird.png`.

There is no hosted demo in this repository. Both apps are local.

## Tech stack

| | |
| --- | --- |
| App | Next.js 16, React 19, TypeScript |
| 3D | `three`, `@react-three/fiber`, `@react-three/drei`, `3d-tiles-renderer` |
| Motion | `gsap` |
| Style | Tailwind CSS 4 |
| Capture scripts | Playwright, `tsx` |
| Diorama | Static HTML. OpenStreetMap extracts. Python check in `pocket-tokyo/stitched/work/rulebook_check.py` (`shapely`, not installed by npm) |
| Lint | ESLint (`eslint-config-next`) |

There is no `test` script. Playwright is used to capture bake frames, not as a test suite.

## Quick start

Needs Node.js 20.9 or newer (the `next` engines field) and npm. CI uses Node.js 22.

```bash
npm install
npm run dev
```

The dev server binds to [http://127.0.0.1:3417](http://127.0.0.1:3417). Set `MAP` or `GOOGLE_MAPS_API_KEY` first, or the explorer reports a missing key. The key needs the Map Tiles API enabled.

Production build and local serve:

```bash
npm run lint
npm run build
npm run start
```

`npm run start` uses the same host and port.

Pocket Tokyo, from the repository root:

```bash
python3 -m http.server 3847 --bind 127.0.0.1 -d pocket-tokyo
```

Open [http://127.0.0.1:3847/](http://127.0.0.1:3847/).

Bake blueprint (no key):

```bash
npm run blueprint:tokyo
```

Writes `tokyo-bake/BLUEPRINT.md`, `blueprint.json`, and `blueprint.csv`.

Tile capture (dev server already running, `MAP` or `GOOGLE_MAPS_API_KEY` set):

```bash
npm run bake:tokyo -- --limit 8
npm run bake:tokyo
npm run bake:tokyo -- --row 0 --row-end 2
```

The full run is resumable. PNGs go to `tokyo-bake/tiles/` and are gitignored. Other flags are in `scripts/bake-tokyo-tiles.ts`.

Illustrated 4×4 tiles and an alternate `/bake` screenshot loop:

```bash
npm run generate:tiles
npm run bake:tiles
```

`generate:tiles` downloads one image at a time from the URL in `scripts/generate-illustrated-tiles.ts` and sleeps 50 seconds between tiles. `bake:tiles` needs the dev server and writes `public/tiles/r{row}_c{col}.png`.

## Configuration

Copy `.env.example` to `.env.local`. Names only; never commit values. `.env*` is gitignored except `.env.example`.

| Name | Role |
| --- | --- |
| `MAP` | Map tiles key. Checked before `GOOGLE_MAPS_API_KEY`. |
| `GOOGLE_MAPS_API_KEY` | Same key, alternate name. |
| `BAKE_SECRET` | If set, `/api/google-maps-key` and `/bake` require it. If unset, the key route allows same-origin browser requests only, and `/bake` is development-only. |
| `BAKE_URL` | Capture target. Scripts default to `http://127.0.0.1:3417/bake`. |
| `ILLUSTRATE_ENABLED` | Paint this view runs only when this is `1`. |
| `ARENA_API_KEY` | Key for `POST /api/illustrate` image edits. |
| `ARENA_IMAGE_MODEL` | Optional model override. Default is the constant in `src/lib/arena.ts`. |

`NODE_ENV` is set by Next.js. `/bake` returns 404 outside development when `BAKE_SECRET` is empty.

## Project structure

```
src/app/                 home page, /bake, key and illustrate routes
src/components/tokyo/    live explorer
src/components/bake/     capture scene
src/components/map/      illustrated tile viewer (not routed)
src/lib/                 camera, bounds, bake grid, themes
pocket-tokyo/            stitched diorama and older 200 m tiles
pocket-city-shibuya/     earlier single tile
tokyo-bake/              blueprint (captures gitignored)
scripts/                 blueprint and capture scripts
public/tiles/            tile manifest only
```

Diorama build notes that are already in the tree: `pocket-tokyo/RULEBOOK.md`.

## Roadmap

Only work already implied by the code or those notes:

- Stitch illustrated bake frames. `tokyo-bake/BLUEPRINT.md` describes placement and overlap. There is no stitch script.
- Mount or remove `src/components/map/`. The viewer expects `/tiles/r{row}_c{col}.png`. Those files are not committed, and the checked-in manifest lists `.jpg` paths.
- Grow the diorama from the 700 m stitch using the 200 m pages under `pocket-tokyo/tiles/`. `RULEBOOK.md` records that a ~2440 m prep was reverted because it damaged geometry. Follow that rulebook before expanding.

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Behavior changes need an issue first. [Security reports](SECURITY.md) stay off the public issue tracker.

## License

[MIT](LICENSE) © 2026 Jithin J Nair

## Author

Built by [Jithin J Nair](https://github.com/Jithin-J-Nair).

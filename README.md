# Small Tokyo

Google Photorealistic 3D explorer for Shibuya, a **Small SF–style bake pipeline**, and a **Pocket City** diorama of the scramble (first expandable tile toward all of Tokyo).

## Pocket City — Shibuya (~200 m)

Interactive isometric diorama from OpenStreetMap: streets, shops, traffic, seasons, plus hand-built **Shibuya 109** and **Q-FRONT**.

```bash
# open the built page
python3 -m http.server 3847 --bind 127.0.0.1 -d pocket-city-shibuya
# then visit http://127.0.0.1:3847/
```

Sources live under `pocket-city-shibuya/work/` (`scene.json`, `city.json`, `landmarks.js`). Rebuild with the Pocket City skill’s `build.py`. Later tiles can extend this square across Tokyo.

## Live 3D app

Continuous Google mesh (perspective, Tokyo pan lock) + optional Arena **Paint this view** (image edit of that frame).

Secrets: `MAP` / `GOOGLE_MAPS_API_KEY`, optional `ARENA_API_KEY`.

```bash
npm install
npm run dev
```

## Tokyo tile bake (Small SF camera)

Orthographic isometric Google captures on a **strict Shibuya → Tokyo Bay grid**, with slight overlaps → you illustrate offline → stitch from the blueprint.

### Blueprint

```bash
npm run blueprint:tokyo
```

Writes `tokyo-bake/BLUEPRINT.md`, `blueprint.json`, `blueprint.csv`, and `tiles/`.

**Grid:** 250 m footprint @ 2048×2048 · **20 m overlap** (230 m step) · pan west→east toward the bay, north→south.

### Capture (needs MAP in the shell)

```bash
MAP=your_key npm run dev
MAP=your_key npm run bake:tokyo -- --limit 8   # smoke
MAP=your_key npm run bake:tokyo                # full corridor (resumable)
```

Camera: orthographic isometric — **45°** azimuth, **~35.26°** elevation, NE→SW.

### After you illustrate

Put illustrated PNGs in `tokyo-bake/illustrated/` with the **same filenames**, then hand that folder + blueprint back for stitching.

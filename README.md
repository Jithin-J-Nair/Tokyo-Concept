# Small Tokyo

Google Photorealistic 3D explorer for Shibuya, plus a **Small SF–style bake pipeline** for Tokyo.

## Live app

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

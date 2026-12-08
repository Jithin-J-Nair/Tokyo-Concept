# Small Tokyo

Shibuya on **Google Photorealistic 3D Tiles** (real buildings, roads, terrain), with optional **illustration of that exact frame** — the Small SF idea: reality first, then paint.

## What you explore

1. **Live Google mesh** — actual Shibuya geometry (not invented AI buildings).
2. **Paint this view** — captures the current Google frame and sends it to Arena `/v1/images/edits` so the illustration keeps the same layout.

That is different from generating random city tiles from a text prompt (which invents buildings and cannot stitch).

## Secrets

- `MAP` or `GOOGLE_MAPS_API_KEY` — Map Tiles API (required for the 3D city)
- `ARENA_API_KEY` — for Paint (image edit). Optional model override: `ARENA_IMAGE_MODEL`

## Run

```bash
npm install
npm run dev
```

## Offline tile bake (optional)

```bash
npm run bake:tiles   # Google orthographic captures → public/tiles/ (needs MAP + dev server)
```

Use those captures as img2img inputs later for a stitched static map. Never replace them with text-only image generations.

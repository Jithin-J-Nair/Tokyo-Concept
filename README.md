# Small Tokyo

Isometric Tokyo explorer using **Google Photorealistic 3D Tiles**, with optional Arena image redraw inspired by [Small SF](https://smallsf.com/).

## Requirements

- Cursor secret **`MAP`** (or `GOOGLE_MAPS_API_KEY`) with **Map Tiles API** enabled
- Cursor secret **`ARENA_API_KEY`** for **Paint this view** (Arena OpenAI-compatible gateway at `https://api.arena.ai/v1`)
- Optional: `ARENA_IMAGE_MODEL` (default `gpt-image-1`) if your Arena workspace uses another image model id

## Run locally

```bash
# export MAP=your_key
# export ARENA_API_KEY=your_arena_key
npm install
npm run dev
```

Maps key is served from `/api/google-maps-key`. Illustration posts to `/api/illustrate`.

## Notes

- Centered on Shibuya Crossing
- Fixed oblique aerial view (perspective — required for Google 3D Tiles LOD); pan locked to Tokyo (~23 wards)
- **Paint this view** captures the frame and redraws it through Arena `/v1/images/edits` (falls back to `/v1/images/generations`)

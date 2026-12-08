# Small Tokyo

Isometric Tokyo explorer using **Google Photorealistic 3D Tiles**, inspired by [Small SF](https://smallsf.com/).

## Requirements

- Cursor secret named **`MAP`** (or `GOOGLE_MAPS_API_KEY`) with **Map Tiles API** enabled
- Optional: `OPENAI_API_KEY` for the AI tile-illustration pass (true Small SF painted look)

## Run locally

```bash
# export MAP=your_key   # or GOOGLE_MAPS_API_KEY
npm install
npm run dev
```

The client loads the key from `/api/google-maps-key` (server reads `process.env.MAP` or `GOOGLE_MAPS_API_KEY`).

## Notes

- Centered on Shibuya Crossing
- Orthographic 45° view; pan/zoom and tile loads locked to Tokyo (~23 wards)
- Day/night lighting; landmark fly-to
- AI redraw of tiles needs `OPENAI_API_KEY` — without it you see the photoreal base mesh

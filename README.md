# Small Tokyo

Isometric Shibuya explorer using **Google Photorealistic 3D Tiles** (real mesh + terrain), inspired by [Small SF](https://smallsf.com/).

## Requirements

- Cursor secret named **`MAP`** (or `GOOGLE_MAPS_API_KEY`) with **Map Tiles API** enabled
- Key restricted by HTTP referrer for production

## Run locally

```bash
# export MAP=your_key   # or GOOGLE_MAPS_API_KEY
npm install
npm run dev
```

The client loads the key from `/api/google-maps-key` (server reads `process.env.MAP` or `GOOGLE_MAPS_API_KEY`).

## Notes

- Centered on Shibuya Crossing
- Day/night lighting overlays; landmarks fly-to
- Illustrated AI redraw (true Small SF look) is a later step

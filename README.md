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

Same idea as Small SF: **orthographic 45° Google captures** → you illustrate offline → we stitch from the blueprint.

### Blueprint (whole Tokyo 23-wards envelope)

```bash
npm run blueprint:tokyo
```

Writes:

- `tokyo-bake/BLUEPRINT.md` — human guide
- `tokyo-bake/blueprint.json` — every tile id, lat/lon, filename, status
- `tokyo-bake/blueprint.csv` — spreadsheet-friendly
- `tokyo-bake/tiles/` — empty folder for captures named `tokyo_rRRR_cCCC.png`

**Grid:** 250 m tiles at 2048×2048 px · **131 × 129 = 16,899 tiles** · ~32×32 km.

### Capture (needs MAP in the shell — Cursor secrets are not on the bake VM)

```bash
# terminal 1
MAP=your_key npm run dev

# terminal 2 — resumable; skips existing PNGs
MAP=your_key npm run bake:tokyo -- --limit 16          # smoke test
MAP=your_key npm run bake:tokyo -- --row 60 --row-end 70
MAP=your_key npm run bake:tokyo                        # full grid (days)
```

Camera: orthographic, **45°** down, from the **northeast** looking **southwest** (Small SF).

### After you illustrate

Put illustrated PNGs in `tokyo-bake/illustrated/` using the **same filenames**. Hand that folder + blueprint back for stitching.

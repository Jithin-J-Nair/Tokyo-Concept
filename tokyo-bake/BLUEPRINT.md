# Tokyo bake blueprint

Generated for Small SF–style capture → your illustration → later stitch.

## Scope

- **Region:** Tokyo 23 wards (approx envelope)
- **WGS84:** S 35.53, W 139.56, N 35.82, E 139.92
- **Origin:** Shibuya Crossing (35.6595, 139.7004)
- **Tile size:** 250 m × 250 m at **2048×2048 px**
- **Grid:** 131 cols × 129 rows = **16899 tiles**
- **Coverage:** ~33 km E–W × ~32 km N–S

## Camera (match Small SF)

- Orthographic (no perspective shrink)
- **45°** pitch down
- Camera sits **northeast** of the tile, looking **southwest**
- Frustum exactly covers the 250 m ground square

## Filenames

```
tokyo-bake/tiles/tokyo_rRRR_cCCC.png
```

Examples: `tokyo_r000_c000.png` (NW corner), `tokyo_r128_c130.png` (SE).

Illustrated files must reuse the **same filenames** under `tokyo-bake/illustrated/`.

## Stitch later

Given blueprint + illustrated folder, place tile `(row,col)` at pixel `(col * 2048, row * 2048)` in a canvas of size `268288 × 264192`.

## Capture command

Needs `MAP` (or `GOOGLE_MAPS_API_KEY`) in the environment and `npm run dev`:

```bash
npm run blueprint:tokyo          # regenerate this blueprint
MAP=your_key npm run bake:tokyo  # resumable; skip existing PNGs
MAP=your_key npm run bake:tokyo -- --limit 16   # smoke test
```

## Honest scale

16899 tiles × ~20–60 s each (load Google mesh + screenshot) is **many hours to days** of baking and Map Tiles API usage. Capture in chunks; the blueprint stays the source of truth.

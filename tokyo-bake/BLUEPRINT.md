# Tokyo bake blueprint — Shibuya → Tokyo Bay

Strict geographic grid pan → high-res orthographic captures with slight overlaps.

## Scope

- **Region:** Shibuya → Tokyo Bay
- **WGS84:** S 35.625, W 139.685, N 35.675, E 139.79
- **Origin:** Shibuya Crossing (35.6595, 139.7004)
- **Footprint:** 250 m × 250 m @ **2048×2048 px**
- **Overlap:** 20 m → **step 230 m** → pixel stride **1884**
- **Grid:** 42 cols × 24 rows = **1008 tiles**
- **Coverage:** ~9 km E–W × ~6 km N–S

## Pan order

Camera visits tiles **row-major**: north→south rows, and within each row **west→east** (Shibuya → Tokyo Bay).

```bash
npm run blueprint:tokyo
MAP=your_key npm run bake:tokyo -- --limit 8   # smoke
MAP=your_key npm run bake:tokyo                # full corridor (resumable)
```

## Camera

- Orthographic isometric — **45°** azimuth, **~35.26°** elevation
- From the **northeast**, looking **southwest**

## Stitch later

Place illustrated `tokyo_rRRR_cCCC.png` at `(col * 1884, row * 1884)` and blend the overlap strip.

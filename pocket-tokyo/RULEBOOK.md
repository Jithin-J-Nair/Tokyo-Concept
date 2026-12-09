# Pocket Tokyo — build rulebook

Read this **before** expanding tiles and **after** every prep/build. Fix every failing check yourself; do not claim “aligned” or “fixed” without a measured pass.

Companion script: `stitched/work/rulebook_check.py` (must exit 0).

---

## A. Mistakes the agent made (do not repeat)

### A1. Wrong projection when rewriting footprints
- **What happened:** Reprojected OSM rings with `cos(+rot)` / a hand-rolled inverse that did **not** match `prep.py` (`cos(-rot)`, `P = (e·cr − n·sr, e·sr + n·cr)`).
- **Symptom:** Buildings floated on pavement/cobble; roads and pads no longer shared a frame.
- **Rule:** **Never** rewrite `scene.buildings[].ring` after prep unless you copy `prep.py`’s `P()` exactly. Prefer **re-prep** so buildings, roads, paths, walk, rails are regenerated together.

### A2. Fake “alignment” metrics
- **What happened:** Reported “aligned” using **vertex averages** of simplified rings vs OSM node averages (looked like 15 m error when true polygon hausdorff was &lt;1 cm).
- **Rule:** Alignment proof must use **shapely polygon centroids** (or hausdorff) in **prep’s** local frame. Pass bar: landmark centroid error **≤ 0.5 m**, hausdorff **≤ 1 m** for named landmarks.

### A3. Desyncing ground from buildings
- **What happened:** Edited only building rings; left `roads` / `paths` / `walk` from an older prep.
- **Rule:** Any footprint change ⇒ full `prep.py` again (or regenerate all ground layers in one script). Never half-update.

### A4. Asphalt under buildings (“floating” pads)
- **What happened:** `roads` were `car_u` without subtracting building footprints → cobble/asphalt read under façades.
- **Rule:** After prep, difference roads (and optionally paths) with a small buffer around buildings (`bld_u.buffer(0.15)`), **or** patch prep to `clip_polys([car_u.difference(bld_u)])`.

### A5. Crossing / marking spam
- **What happened:** Duplicated zebra markings, fake scramble diagonals, tactile densified twice → white stripe mess.
- **Rule:** Markings = prep OSM crossings only unless a single, deliberate scramble set is designed. Cap extras. Do not stack tactile + scramble + lane arrows without visual QA.

### A6. Blue glass wash / curtain-wall overload
- **What happened:** Forced hundreds of `facade: 'glass'` with dark steel blues → navy triangle/stripe towers (Scramble Square).
- **Rule:** Default mid-rises = `modern` / `apartment` / `office` with **soft** glass (`#a8b8c2`…)。Curtain `glass` only for true mega-towers (e.g. h ≥ 80 m) and landmarks, colours **pale silver**, not navy.

### A7. Bare stick trees
- **What happened:** December → winter/`bare` leaves; unknown species; “Google canopy” index with no foliage rule.
- **Rule:** Use known species names (`Street tree`, `Park tree`, …) with `CITY.trees` evergreen (or non-bare winter). Prefer OSM trees + light street spacing; don’t invent a species the kit doesn’t style.

### A8. Furniture / prop spam
- **What happened:** 400+ café tables, 135 bollards → clutter, noise, draw cost.
- **Rule:** Cap cafés (~30–40), bollards only at crossing ends (~≤40), keep signals/bus stops. Never flood illustrative cafés after prep.

### A9. Signed-index crashes
- **What happened:** `CARCOLS[i % n]` with negative plot coords → `undefined` → `mix()` `substr` crash → “drawing could not start.”
- **Rule:** Any palette index from coordinates: `Math.abs(...) % n`. After every kit change, run `node …/render.mjs map.html` and require **no Page errors**.

### A10. Claiming Google Photorealistic parity incorrectly
- **What happened:** Over-promised mesh/DEM/reflections inside SVG Pocket City.
- **Rule:** Learn **colours, massing cues, tree density, street furniture intent** from Google bake tiles; stay illustrated. Don’t say “mesh-aligned” unless a measured registration exists.

### A11. Expanding without re-fetch
- **What happened:** Risk of growing `plot.size` while keeping a smaller OSM extract.
- **Rule:** Larger plot ⇒ `fetch_osm.py` with that size (plus margin) ⇒ `plot.py` ⇒ prep ⇒ rulebook check ⇒ build.

### A12. Full `prep.py` on huge plots (hung / looked “stuck”)
- **What happened:** Expanding to **2440 m** (~16× area vs 600 m) made stock `prep.py` run 10–20+ minutes with no output (boats, café tables, woods fill, complex walk unions).
- **Rule:** For plots ≳1000 m, clip OSM to the plot bbox first, then use `stitched/work/fast_prep.py` (buildings + roads/paths/rails + mapped trees + crossings/signals). Skip stock prep’s boat/café/woods path. Always `post_expand.py` + `rulebook_check.py` after.

### A13. Wrong ring nesting / too many footprints → blank “Opening the atlas…”
- **What happened:** Fast prep emitted `paths`/`walk` as bare rings and `rails` as raw polylines; kit expects `[[ring],…]` and `{kind,p}`. Also ~12 k buildings never finished first paint.
- **Rule:** Match bak600 nesting. Cap drawable buildings (~2800: famous/tall/large/near-centre). Cap path polys. Smoke-render before claiming done.

### A14. “Fidelity” at 2440 m via fast_prep (user caught: no roofs, bad 109, missing rails, roads under buildings)
- **What happened:** Fast expand traded geometry quality for size. Road outer-rings without holes made overlap metrics lie; roofs looked missing; rails thin; 109 was a generic drum.
- **Rule:** Prefer **stock `prep.py` ≤ ~700–800 m** for fidelity. Punch roads with building footprints (holes). Measure centroid-in-road with **holes respected**. Hand-build 109. Dark gravel flat roofs + parapet + rooftop blocks. Thicker rail + ballast. Never claim Google Photorealistic mesh parity.

---

## B. Mistakes / issues the user caught

| # | User callout | Root cause | Permanent rule |
|---|--------------|------------|----------------|
| B1 | Uniform beige buildings | No per-building colour variety | Sample / diversify walls; avoid one beige list |
| B2 | Mosaic UX vs continuous map | Separate tile picker | One stitched plot, pannable like smallsfo |
| B3 | “Don’t say no — fix streets/rails” | Incomplete furniture/rails | Traffic signals must **draw**; bus stops; rails styled |
| B4 | Learn from Google 3D, improve illustration | Over-engineered glass/tactile instead of subtle | Subtle Google-informed illustration, not spam |
| B5 | Unwanted crossings + blue buildings | Marking spam + glass wash | A5 + A6 |
| B6 | Floating / misalignment still visible | A1–A4 | Re-prep + road difference + true centroid proof |
| B7 | Draw crash / blank city | A9 | Always render-smoke after kit edits |
| B8 | Rulebook so next tile expands don’t repeat | Process gap | This file + `rulebook_check.py` before “done” |

---

## C. Mandatory checklist after every tile expand / rebuild

Run in order; stop and fix on failure:

1. **Projection:** Only `prep.py` writes rings (or identical `P()`).
2. **`python3 stitched/work/rulebook_check.py`** → exit 0.
3. **`python3 …/build.py`** → `map.html`.
4. **`node …/render.mjs map.html --view scramble`** → no Page errors; PNG saved.
5. Visual spot-check: no marking carpet, no navy glass wash, trees leafy, buildings sit in cleared pads (not on cobble under façade).
6. Commit with what changed; do not claim alignment without checklist §2.

### Landmark set (centroid check)

Shibuya 109 `w55895868`, Q-FRONT `w136691386`, Scramble Square `w617560918`, MAGNET `w116806281`, Parco `w451564412` (when inside plot).

### Prep projection (copy exactly)

```python
cr, sr = math.cos(math.radians(-rot)), math.sin(math.radians(-rot))
def P(lat, lon):
    x, y = (lon - lon0) * kx, (lat - lat0) * ky
    return (x * cr - y * sr, x * sr + y * cr)
```

### Style defaults (illustration)

- Walls: cream / warm concrete / soft grey / charcoal accents  
- Glass: soft cool grey-blue; pale silver on towers  
- Terrain: mid asphalt `#5e5c5a`, warm pavement `#d9d2c6`  
- Paving ink: large quiet tiles (`size` ≥ 0.8) or off if it fights the read  
- Winter: do not leave the city leafless unless intentional  

---

## D. Tile expansion recipe

Bake tile step ≈ **230 m**. Expanding **N tiles each side**:

`new_size = current_size + 2 * N * 230`

Example: 600 m + 2×4×230 = **2440 m**.

```bash
# 1) fetch  2) plot --size NEW --rotate 6 --slide 0
# 3) clip OSM to bbox (drop far ways)  4) fast_prep.py  (or prep.py if size ≲ 800 m)
# 5) post_expand.py  (heights, road−bld, glass/cafe/marking caps — no ring rewrite)
# 6) rulebook_check.py && build.py && render.mjs
```

Keep `rotation` and centre unless plot.py must slide for famous buildings — then re-run the full checklist.

---

## E. Honest scope

Pocket City = illustrated OSM diorama. Google Photorealistic informs look; it is not the mesh. Continuous DEM, photo glass, and photogrammetry registration are out of scope unless a new engine is introduced.

/**
 * Write the Shibuya → Tokyo Bay bake blueprint (no Google calls).
 * Output: tokyo-bake/blueprint.json, blueprint.csv, BLUEPRINT.md
 */
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import {
  BAKE,
  GRID,
  bakePixelStride,
  bakeStepM,
  buildAllTiles,
} from "../src/lib/tokyoBakeGrid";

const OUT = join(process.cwd(), "tokyo-bake");

function main() {
  mkdirSync(join(OUT, "tiles"), { recursive: true });
  const tiles = buildAllTiles();
  const stepM = bakeStepM();
  const pixelStride = bakePixelStride();

  const blueprint = {
    version: 2,
    createdAt: new Date().toISOString(),
    purpose:
      "Pan orthographic isometric camera across a strict geographic grid, capture overlapping high-res PNGs, illustrate offline, then stitch.",
    region: BAKE.regionName,
    boundsWgs84: BAKE.bounds,
    origin: BAKE.origin,
    panOrder:
      "row-major: for each row north→south, cols west→east (Shibuya side → Tokyo Bay).",
    camera: {
      ...BAKE.camera,
      note: "Orthographic isometric: 45° azimuth, ~35.26° elevation; NE of tile looking SW.",
    },
    tile: {
      meters: BAKE.meters,
      sizePx: BAKE.sizePx,
      overlapM: BAKE.overlapM,
      maxBuildingM: BAKE.maxBuildingM,
      stepM,
      pixelStride,
      naming: "tokyo_r{RRR}_c{CCC}.png  (row 0 = north, col 0 = west)",
      captureNote:
        "Ortho frustum padded for ~maxBuildingM so tower tops stay in-frame; screenshot only after Google mesh queues stay quiet.",
    },
    grid: {
      cols: GRID.cols,
      rows: GRID.rows,
      tileCount: GRID.tileCount,
      widthM: GRID.widthM,
      heightM: GRID.heightM,
      originEastM: GRID.originEast,
      originNorthM: GRID.originNorth,
      mosaicWidthPx: (GRID.cols - 1) * pixelStride + BAKE.sizePx,
      mosaicHeightPx: (GRID.rows - 1) * pixelStride + BAKE.sizePx,
    },
    localFrame:
      "After Google ReorientationPlugin at Shibuya Crossing: +X west, +Y up, +Z north.",
    folders: {
      tiles: "tokyo-bake/tiles/  — captured PNGs named per blueprint",
      illustrated:
        "tokyo-bake/illustrated/ — your illustrated PNGs, same filenames",
    },
    stitchNotes: [
      `Each capture covers ${BAKE.meters} m ground; neighbours step by ${stepM} m (${BAKE.overlapM} m overlap).`,
      `Frustum also pads ~${BAKE.maxBuildingM} m building height so rooftops are not clipped (illustrate full PNG; blend seams).`,
      "row increases south; col increases east (toward Tokyo Bay).",
      `Paste illustrated tile (row,col) at mosaic pixel (col*${pixelStride}, row*${pixelStride}); blend the overlap strip.`,
      `Full mosaic size ≈ ${(GRID.cols - 1) * pixelStride + BAKE.sizePx} × ${(GRID.rows - 1) * pixelStride + BAKE.sizePx} px.`,
      "After you illustrate each PNG one-by-one (same filenames), put them in tokyo-bake/illustrated/ and hand that folder + blueprint back for stitching.",
    ],
    tiles,
  };

  writeFileSync(join(OUT, "blueprint.json"), JSON.stringify(blueprint, null, 2));

  const csvHeader =
    "id,row,col,filename,center_lat,center_lon,south,west,north,east,east_m,north_m,local_x,local_z,mosaic_x,mosaic_y,status\n";
  const csvBody = tiles
    .map(
      (t) =>
        [
          t.id,
          t.row,
          t.col,
          t.filename,
          t.center.lat,
          t.center.lon,
          t.bounds.south,
          t.bounds.west,
          t.bounds.north,
          t.bounds.east,
          t.east,
          t.north,
          t.local.x,
          t.local.z,
          t.mosaic.x,
          t.mosaic.y,
          t.status,
        ].join(","),
    )
    .join("\n");
  writeFileSync(join(OUT, "blueprint.csv"), csvHeader + csvBody + "\n");

  const md = `# Tokyo bake blueprint — ${BAKE.regionName}

Strict geographic grid pan → high-res orthographic captures with slight overlaps.

## Scope

- **Region:** ${BAKE.regionName}
- **WGS84:** S ${BAKE.bounds.south}, W ${BAKE.bounds.west}, N ${BAKE.bounds.north}, E ${BAKE.bounds.east}
- **Origin:** ${BAKE.origin.name} (${BAKE.origin.lat}, ${BAKE.origin.lon})
- **Footprint:** ${BAKE.meters} m × ${BAKE.meters} m @ **${BAKE.sizePx}×${BAKE.sizePx} px**
- **Overlap:** ${BAKE.overlapM} m → **step ${stepM} m** → pixel stride **${pixelStride}**
- **Grid:** ${GRID.cols} cols × ${GRID.rows} rows = **${GRID.tileCount} tiles**
- **Coverage:** ~${Math.round(GRID.widthM / 1000)} km E–W × ~${Math.round(GRID.heightM / 1000)} km N–S

## Pan order

Camera visits tiles **row-major**: north→south rows, and within each row **west→east** (Shibuya → Tokyo Bay).

\`\`\`bash
npm run blueprint:tokyo
MAP=your_key npm run bake:tokyo -- --limit 8   # smoke
MAP=your_key npm run bake:tokyo                # full corridor (resumable)
\`\`\`

## Camera

- Orthographic isometric — **45°** azimuth, **~35.26°** elevation
- From the **northeast**, looking **southwest**

## Stitch later

Place illustrated \`tokyo_rRRR_cCCC.png\` at \`(col * ${pixelStride}, row * ${pixelStride})\` and blend the overlap strip.
`;

  writeFileSync(join(OUT, "BLUEPRINT.md"), md);
  console.log(
    `Wrote tokyo-bake/blueprint.json (${tiles.length} tiles, step=${stepM}m overlap=${BAKE.overlapM}m), blueprint.csv, BLUEPRINT.md`,
  );
}

main();

/**
 * Write the full Tokyo 23-wards bake blueprint (no Google calls).
 * Output: tokyo-bake/blueprint.json, blueprint.csv, BLUEPRINT.md
 */
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import {
  BAKE,
  GRID,
  buildAllTiles,
} from "../src/lib/tokyoBakeGrid";

const OUT = join(process.cwd(), "tokyo-bake");

function main() {
  mkdirSync(join(OUT, "tiles"), { recursive: true });
  const tiles = buildAllTiles();

  const blueprint = {
    version: 1,
    createdAt: new Date().toISOString(),
    purpose:
      "Guidance for capturing Google Photorealistic orthographic tiles, illustrating offline, then stitching.",
    region: BAKE.regionName,
    boundsWgs84: BAKE.bounds,
    origin: BAKE.origin,
    camera: {
      ...BAKE.camera,
      note: "Orthographic, 45° down, camera northeast of tile looking southwest — same idea as Small SF.",
    },
    tile: {
      meters: BAKE.meters,
      sizePx: BAKE.sizePx,
      overlapM: BAKE.overlapM,
      naming: "tokyo_r{RRR}_c{CCC}.png  (row 0 = north, col 0 = west)",
    },
    grid: {
      cols: GRID.cols,
      rows: GRID.rows,
      tileCount: GRID.tileCount,
      widthM: GRID.widthM,
      heightM: GRID.heightM,
      originEastM: GRID.originEast,
      originNorthM: GRID.originNorth,
    },
    localFrame:
      "After Google ReorientationPlugin at Shibuya Crossing: +X west, +Y up, +Z north.",
    folders: {
      tiles: "tokyo-bake/tiles/  — put captured PNGs here with blueprint filenames",
      illustrated:
        "tokyo-bake/illustrated/ — your illustrated PNGs, same filenames",
    },
    stitchNotes: [
      "Tiles abut on a regular 250 m grid in ENU metres from Shibuya.",
      "row increases south; col increases east.",
      "World pixel size of full mosaic: cols*sizePx × rows*sizePx.",
      "After illustration, stitch by placing each file at (col*sizePx, row*sizePx).",
      "If you add overlap later, update overlapM and re-bake.",
    ],
    tiles,
  };

  writeFileSync(join(OUT, "blueprint.json"), JSON.stringify(blueprint, null, 2));

  const csvHeader =
    "id,row,col,filename,center_lat,center_lon,south,west,north,east,east_m,north_m,local_x,local_z,status\n";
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
          t.status,
        ].join(","),
    )
    .join("\n");
  writeFileSync(join(OUT, "blueprint.csv"), csvHeader + csvBody + "\n");

  const md = `# Tokyo bake blueprint

Generated for Small SF–style capture → your illustration → later stitch.

## Scope

- **Region:** ${BAKE.regionName}
- **WGS84:** S ${BAKE.bounds.south}, W ${BAKE.bounds.west}, N ${BAKE.bounds.north}, E ${BAKE.bounds.east}
- **Origin:** ${BAKE.origin.name} (${BAKE.origin.lat}, ${BAKE.origin.lon})
- **Tile size:** ${BAKE.meters} m × ${BAKE.meters} m at **${BAKE.sizePx}×${BAKE.sizePx} px**
- **Grid:** ${GRID.cols} cols × ${GRID.rows} rows = **${GRID.tileCount} tiles**
- **Coverage:** ~${Math.round(GRID.widthM / 1000)} km E–W × ~${Math.round(GRID.heightM / 1000)} km N–S

## Camera (match Small SF)

- Orthographic (no perspective shrink)
- **45°** pitch down
- Camera sits **northeast** of the tile, looking **southwest**
- Frustum exactly covers the ${BAKE.meters} m ground square

## Filenames

\`\`\`
tokyo-bake/tiles/tokyo_rRRR_cCCC.png
\`\`\`

Examples: \`tokyo_r000_c000.png\` (NW corner), \`tokyo_r${String(GRID.rows - 1).padStart(3, "0")}_c${String(GRID.cols - 1).padStart(3, "0")}.png\` (SE).

Illustrated files must reuse the **same filenames** under \`tokyo-bake/illustrated/\`.

## Stitch later

Given blueprint + illustrated folder, place tile \`(row,col)\` at pixel \`(col * ${BAKE.sizePx}, row * ${BAKE.sizePx})\` in a canvas of size \`${GRID.cols * BAKE.sizePx} × ${GRID.rows * BAKE.sizePx}\`.

## Capture command

Needs \`MAP\` (or \`GOOGLE_MAPS_API_KEY\`) in the environment and \`npm run dev\`:

\`\`\`bash
npm run blueprint:tokyo          # regenerate this blueprint
MAP=your_key npm run bake:tokyo  # resumable; skip existing PNGs
MAP=your_key npm run bake:tokyo -- --limit 16   # smoke test
\`\`\`

## Honest scale

${GRID.tileCount} tiles × ~20–60 s each (load Google mesh + screenshot) is **many hours to days** of baking and Map Tiles API usage. Capture in chunks; the blueprint stays the source of truth.
`;

  writeFileSync(join(OUT, "BLUEPRINT.md"), md);
  console.log(
    `Wrote tokyo-bake/blueprint.json (${tiles.length} tiles), blueprint.csv, BLUEPRINT.md`,
  );
}

main();

/**
 * Pan the orthographic isometric camera across the Shibuya → Tokyo Bay grid
 * and capture high-res PNGs (with footprint overlap) via Playwright + Three.js
 * Google Photorealistic 3D Tiles.
 *
 * Requires MAP or GOOGLE_MAPS_API_KEY, and `npm run dev` on :3417 (or BAKE_URL).
 * Resumable: skips existing PNGs.
 *
 *   npx tsx scripts/bake-tokyo-tiles.ts
 *   npx tsx scripts/bake-tokyo-tiles.ts --limit 8
 *   npx tsx scripts/bake-tokyo-tiles.ts --row 0 --row-end 2
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { chromium } from "playwright";
import { BAKE, GRID, bakeStepM } from "../src/lib/tokyoBakeGrid";

type Blueprint = {
  tiles: Array<{
    id: string;
    row: number;
    col: number;
    filename: string;
    status: string;
  }>;
  grid?: { tileCount: number };
};

const ROOT = join(process.cwd(), "tokyo-bake");
const TILES_DIR = join(ROOT, "tiles");
const BLUEPRINT_PATH = join(ROOT, "blueprint.json");
const BAKE_SECRET = process.env.BAKE_SECRET || "";
const BASE_RAW = process.env.BAKE_URL || "http://127.0.0.1:3417/bake";
function bakeUrl(col: number, row: number) {
  const u = new URL(BASE_RAW);
  u.searchParams.set("col", String(col));
  u.searchParams.set("row", String(row));
  if (BAKE_SECRET) u.searchParams.set("secret", BAKE_SECRET);
  return u.toString();
}
const MAP_KEY = process.env.MAP || process.env.GOOGLE_MAPS_API_KEY || "";
const remoteBake =
  /^https?:\/\//.test(BASE_RAW) && !/127\.0\.0\.1|localhost/.test(BASE_RAW);

function argVal(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  // Local bake needs MAP on this VM. Remote BAKE_URL (live app) uses the
  // published app's secrets via same-origin /api/google-maps-key — no local MAP.
  if (remoteBake && !BAKE_SECRET) {
    console.error(
      "Remote bake requires BAKE_SECRET (same value as the public app secret).",
    );
    process.exit(1);
  }

  if (!MAP_KEY && !remoteBake) {
    console.error(
      "Missing MAP on this VM for local bake.\n" +
        "Add MAP to the Cloud Agent / environment, then:\n" +
        "  MAP=... BAKE_SECRET=... npm run dev &\n" +
        "  MAP=... npm run bake:tokyo",
    );
    process.exit(1);
  }

  if (!existsSync(BLUEPRINT_PATH)) {
    console.error("Run npm run blueprint:tokyo first.");
    process.exit(1);
  }

  mkdirSync(TILES_DIR, { recursive: true });
  const blueprint = JSON.parse(
    readFileSync(BLUEPRINT_PATH, "utf8"),
  ) as Blueprint;

  const limit = Number(argVal("--limit") || 0) || 0;
  const rowStart = Number(argVal("--row") || 0) || 0;
  const rowEnd = Number(argVal("--row-end") || 1e9) || 1e9;
  const colStart = Number(argVal("--col") || 0) || 0;
  const colEnd = Number(argVal("--col-end") || 1e9) || 1e9;

  // Blueprint tiles are already row-major (N→S, W→E toward the bay)
  let queue = blueprint.tiles.filter(
    (t) =>
      t.row >= rowStart &&
      t.row <= rowEnd &&
      t.col >= colStart &&
      t.col <= colEnd,
  );
  if (limit > 0) queue = queue.slice(0, limit);

  console.log(
    `pan grid ${GRID.cols}×${GRID.rows} · footprint ${BAKE.meters}m · ` +
      `step ${bakeStepM()}m · overlap ${BAKE.overlapM}m · queue ${queue.length}`,
  );

  const browser = await chromium.launch({
    headless: true,
    args: [
      "--use-gl=angle",
      "--ignore-gpu-blocklist",
      `--window-size=${BAKE.sizePx},${BAKE.sizePx}`,
    ],
  });
  const page = await browser.newPage({
    viewport: { width: BAKE.sizePx, height: BAKE.sizePx },
    deviceScaleFactor: 1,
  });
  // Google Photorealistic first load can exceed 2 minutes
  page.setDefaultTimeout(600_000);
  page.setDefaultNavigationTimeout(180_000);

  if (MAP_KEY) {
    await page.route("**/api/google-maps-key", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ key: MAP_KEY }),
      });
    });
  } else {
    console.log(`using remote bake secrets via ${BASE}`);
  }

  let captured = 0;
  let skipped = 0;
  let failed = 0;

  for (const t of queue) {
    const dest = join(TILES_DIR, t.filename);
    if (existsSync(dest)) {
      skipped += 1;
      t.status = "captured";
      continue;
    }

    const url = bakeUrl(t.col, t.row);
    console.log(`pan ${t.id} (r${t.row} c${t.col}) → ${t.filename}`);
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 180_000 });
      // Wait until mesh fully settled (ReadySignal), not a blank timeout frame
      await page.waitForFunction(
        () => {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const w = window as any;
          return w.__BAKE_READY__ === true || !!w.__BAKE_FAILED__;
        },
        { timeout: 600_000 },
      );
      const state = await page.evaluate(() => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const w = window as any;
        return {
          ready: w.__BAKE_READY__ === true,
          failed: w.__BAKE_FAILED__,
          meta: w.__BAKE_META__,
        };
      });
      if (!state.ready) {
        throw new Error(
          `tile not fully rendered: ${JSON.stringify(state.failed || state)}`,
        );
      }
      // Extra settle after quiet — late LODs / GPU upload
      await page.waitForTimeout(5000);
      await page.locator("canvas").first().screenshot({
        path: dest,
        type: "png",
      });
      t.status = "captured";
      captured += 1;
      console.log(
        `  ok ${dest} visible=${state.meta?.visible ?? "?"} frames=${state.meta?.frames ?? "?"}`,
      );
    } catch (err) {
      t.status = "failed";
      failed += 1;
      console.error(`  FAIL ${t.id}`, err);
    }

    if ((captured + failed) % 5 === 0) {
      writeFileSync(BLUEPRINT_PATH, JSON.stringify(blueprint, null, 2));
    }
  }

  writeFileSync(BLUEPRINT_PATH, JSON.stringify(blueprint, null, 2));
  writeFileSync(
    join(ROOT, "bake-progress.json"),
    JSON.stringify(
      {
        updatedAt: new Date().toISOString(),
        region: BAKE.regionName,
        stepM: bakeStepM(),
        overlapM: BAKE.overlapM,
        captured,
        skipped,
        failed,
        remaining: blueprint.tiles.filter((x) => x.status !== "captured")
          .length,
      },
      null,
      2,
    ),
  );

  await browser.close();
  console.log(
    `done captured=${captured} skipped=${skipped} failed=${failed} → ${TILES_DIR}`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

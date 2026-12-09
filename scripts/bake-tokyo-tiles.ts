/**
 * Capture Google Photorealistic orthographic tiles per tokyo-bake/blueprint.json.
 *
 * Requires:
 *   - MAP or GOOGLE_MAPS_API_KEY in env
 *   - npm run dev on :3417 (or BAKE_URL)
 *
 * Resumable: skips PNGs that already exist.
 *
 *   npx tsx scripts/bake-tokyo-tiles.ts
 *   npx tsx scripts/bake-tokyo-tiles.ts --limit 8
 *   npx tsx scripts/bake-tokyo-tiles.ts --row 60 --row-end 65
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from "fs";
import { join } from "path";
import { chromium } from "playwright";
import { BAKE } from "../src/lib/tokyoBakeGrid";

type Blueprint = {
  tiles: Array<{
    id: string;
    row: number;
    col: number;
    filename: string;
    status: string;
  }>;
};

const ROOT = join(process.cwd(), "tokyo-bake");
const TILES_DIR = join(ROOT, "tiles");
const BLUEPRINT_PATH = join(ROOT, "blueprint.json");
const BASE = process.env.BAKE_URL || "http://127.0.0.1:3417/bake";
const MAP_KEY = process.env.MAP || process.env.GOOGLE_MAPS_API_KEY || "";

function argVal(name: string): string | undefined {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

async function main() {
  if (!MAP_KEY) {
    console.error(
      "Missing MAP / GOOGLE_MAPS_API_KEY in the environment.\n" +
        "This VM cannot read Cursor app secrets. Export the key locally, then:\n" +
        "  MAP=... npm run dev &\n" +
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

  let queue = blueprint.tiles.filter(
    (t) =>
      t.row >= rowStart &&
      t.row <= rowEnd &&
      t.col >= colStart &&
      t.col <= colEnd,
  );
  if (limit > 0) queue = queue.slice(0, limit);

  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--ignore-gpu-blocklist", "--window-size=2048,2048"],
  });
  const page = await browser.newPage({
    viewport: { width: BAKE.sizePx, height: BAKE.sizePx },
    deviceScaleFactor: 1,
  });

  // Inject MAP for the bake page (Cursor secrets are not on this machine)
  await page.route("**/api/google-maps-key", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ key: MAP_KEY }),
    });
  });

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

    const url = `${BASE}?col=${t.col}&row=${t.row}`;
    console.log(`bake ${t.id} → ${t.filename}`);
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 180_000 });
      await page.waitForFunction(
        () =>
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__BAKE_READY__ === true,
        { timeout: 240_000 },
      );
      // Extra settle for late Google meshes
      await page.waitForTimeout(3000);
      await page.locator("canvas").first().screenshot({
        path: dest,
        type: "png",
      });
      t.status = "captured";
      captured += 1;
      console.log(`  ok ${dest}`);
    } catch (err) {
      t.status = "failed";
      failed += 1;
      console.error(`  FAIL ${t.id}`, err);
    }

    // Persist progress into blueprint periodically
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

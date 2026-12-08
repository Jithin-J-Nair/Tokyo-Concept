/**
 * Capture continuous orthographic PLATEAU tiles via Playwright.
 * Requires `npm run dev` on :3417. Writes public/tiles/r{row}_c{col}.png
 */
import { mkdirSync, writeFileSync } from "fs";
import { join } from "path";
import { chromium } from "playwright";
import { TILE } from "../src/lib/tileGrid";

const OUT = join(process.cwd(), "public/tiles");
const BASE = process.env.BAKE_URL || "http://127.0.0.1:3417/bake";

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--ignore-gpu-blocklist"],
  });
  const page = await browser.newPage({
    viewport: { width: TILE.sizePx, height: TILE.sizePx },
    deviceScaleFactor: 1,
  });

  const tiles: { col: number; row: number; file: string }[] = [];

  for (let row = 0; row < TILE.rows; row++) {
    for (let col = 0; col < TILE.cols; col++) {
      const url = `${BASE}?col=${col}&row=${row}`;
      console.log(`bake r${row} c${col}`);
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120_000 });
      await page.waitForFunction(
        () =>
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (window as any).__BAKE_READY__ === true,
        { timeout: 180_000 },
      );
      await page.waitForTimeout(5000);
      const dest = join(OUT, `r${row}_c${col}.png`);
      await page.locator("canvas").first().screenshot({ path: dest, type: "png" });
      console.log(`wrote ${dest}`);
      tiles.push({ col, row, file: `tiles/r${row}_c${col}.png` });
    }
  }

  await browser.close();
  writeFileSync(
    join(OUT, "manifest.json"),
    JSON.stringify(
      { ...TILE, generator: "plateau-orthographic-bake", tiles },
      null,
      2,
    ),
  );
  console.log("bake complete — continuous geometry tiles ready");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

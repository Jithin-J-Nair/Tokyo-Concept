/**
 * Bake a Small SF–style illustrated tile grid with Pollinations (free, no key).
 * Run: npx tsx scripts/generate-illustrated-tiles.ts
 *
 * Honest limit vs Small SF: this is text→image per tile with a shared style
 * prompt, not 3D-render→img2img, so seams are approximate.
 */
import { createWriteStream, existsSync, mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { Readable } from "stream";
import { pipeline } from "stream/promises";
import {
  TILE,
  tilePath,
  tileScenePrompt,
} from "../src/lib/tileGrid";

const OUT = join(process.cwd(), "public");
const STYLE = [
  "45-degree isometric aerial illustrated city map tile",
  "hand-painted Small SF style",
  "soft flat pastel colors",
  "clear building roofs streets and trees",
  "consistent lighting from upper left",
  "no text no labels no watermark no people faces no cars with readable plates",
].join(", ");

const BASE_SEED = 12001;

function urlFor(col: number, row: number) {
  const scene = tileScenePrompt(col, row);
  const prompt = `${STYLE}, ${scene}, Tokyo Shibuya neighborhood, seamless map tile`;
  // Classic API: one anonymous model, max 768², ≥45s between free requests
  const q = new URLSearchParams({
    width: String(TILE.sizePx),
    height: String(TILE.sizePx),
    seed: String(BASE_SEED + row * TILE.cols + col),
  });
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?${q}`;
}

async function download(url: string, dest: string) {
  mkdirSync(dirname(dest), { recursive: true });
  for (let attempt = 1; attempt <= 4; attempt++) {
    const res = await fetch(url, {
      headers: { "User-Agent": "small-tokyo-tile-baker/1.0" },
    });
    if (!res.ok || !res.body) {
      if (attempt === 4) {
        throw new Error(`HTTP ${res.status} for ${url}`);
      }
      await new Promise((r) => setTimeout(r, 4000 * attempt));
      continue;
    }
    const nodeStream = Readable.fromWeb(
      res.body as import("stream/web").ReadableStream,
    );
    await pipeline(nodeStream, createWriteStream(dest));
    return;
  }
}

async function main() {
  const tiles: { col: number; row: number; file: string }[] = [];
  for (let row = 0; row < TILE.rows; row++) {
    for (let col = 0; col < TILE.cols; col++) {
      const rel = tilePath(col, row).replace(/^\//, "");
      const dest = join(OUT, rel);
      tiles.push({ col, row, file: rel });
      if (existsSync(dest) && !process.argv.includes("--force")) {
        console.log(`skip ${rel}`);
        continue;
      }
      console.log(`fetch r${row} c${col}…`);
      await download(urlFor(col, row), dest);
      console.log(`ok ${rel}`);
      // Classic free tier: one image at a time, ≥45s apart
      await new Promise((r) => setTimeout(r, 50_000));
    }
  }

  writeFileSync(
    join(OUT, "tiles/manifest.json"),
    JSON.stringify(
      {
        ...TILE,
        generator: "pollinations.ai/flux",
        baseSeed: BASE_SEED,
        tiles,
      },
      null,
      2,
    ),
  );
  console.log("wrote public/tiles/manifest.json");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

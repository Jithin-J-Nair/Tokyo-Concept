/**
 * Static illustrated Shibuya tile grid (Small SF–style bake, not live 3D).
 * World units = metres; origin = Shibuya Crossing.
 */
export const TILE = {
  cols: 4,
  rows: 4,
  /** Pixel size of each baked tile. */
  sizePx: 768,
  /** Metres covered by one tile edge. */
  meters: 280,
  /** Soft overlap so seams can be feathered. */
  overlapPx: 24,
} as const;

export const MAP_WIDTH_M = TILE.cols * TILE.meters;
export const MAP_HEIGHT_M = TILE.rows * TILE.meters;

/** Top-left of the grid in local metres (east, north). */
export const GRID_ORIGIN = {
  east: -((TILE.cols / 2) * TILE.meters),
  north: (TILE.rows / 2) * TILE.meters,
} as const;

export type TileCoord = { col: number; row: number };

export function tilePath(col: number, row: number) {
  return `/tiles/r${row}_c${col}.jpg`;
}

export function tileWorldRect(col: number, row: number) {
  const east0 = GRID_ORIGIN.east + col * TILE.meters;
  const north0 = GRID_ORIGIN.north - row * TILE.meters;
  return {
    east: east0,
    north: north0 - TILE.meters,
    width: TILE.meters,
    height: TILE.meters,
  };
}

/** Landmark positions in the same east/north frame as the tile grid. */
export const MAP_LANDMARKS = [
  {
    id: "crossing",
    name: "Shibuya Crossing",
    blurb: "The scramble — center of the illustrated map.",
    east: 0,
    north: 0,
  },
  {
    id: "sky",
    name: "Shibuya Sky",
    blurb: "Scramble Square rooftop above the crossing.",
    east: 120,
    north: -90,
  },
  {
    id: "miyashita",
    name: "Miyashita Park",
    blurb: "Park deck on Meiji-dori, north of the scramble.",
    east: 80,
    north: 220,
  },
  {
    id: "center-gai",
    name: "Center-gai",
    blurb: "Neon shopping street west of the station.",
    east: -180,
    north: 40,
  },
] as const;

/** Per-tile scene hints so Pollinations keeps neighborhoods distinct. */
export function tileScenePrompt(col: number, row: number): string {
  const scenes: string[][] = [
    [
      "quiet residential side streets northwest of Shibuya, low houses and narrow alleys",
      "Yoyogi-side approach with trees and mid-rise apartments north-west of the scramble",
      "Miyashita Park green rooftop deck and Meiji-dori traffic looking north",
      "Harajuku approach blocks northeast with boutique roofs and side streets",
    ],
    [
      "Center-gai shopping street west of Shibuya Station, dense colorful low-rises",
      "Shibuya Crossing scramble intersection, Hachiko plaza, station entrance canopies",
      "Scramble Square and Shibuya Sky tower rising east of the crossing",
      "eastern Shibuya mid-rises and elevated rail corridor",
    ],
    [
      "Dogenzaka slope with love hotels and steep streets southwest",
      "southern station tracks and bus rotary south of the scramble",
      "Shibuya Stream area glass towers and riverwalk southeast",
      "Ebisu-leaning blocks further southeast with softer mid-rises",
    ],
    [
      "steep southern hillside streets with dense small buildings",
      "south rail yard fringe and warehouse roofs",
      "modern towers near Shibuya Stream plaza",
      "quieter southeast residential towers and parks",
    ],
  ];
  return scenes[row]?.[col] ?? "Shibuya Tokyo city blocks";
}

import { ORIGIN } from "@/lib/tokyo";
import {
  ISOMETRIC,
  isometricCameraPose,
  isometricOrthoHalfExtent,
} from "@/lib/isometricCamera";

/**
 * Bake region: Shibuya → Tokyo Bay corridor (strict WGS84 box).
 * Not the full 23-wards clamp used by the live explorer.
 */
export const BAKE_BOUNDS = {
  /** South of Shibuya toward Shinagawa / bay approach */
  south: 35.625,
  /** West edge of Shibuya */
  west: 139.685,
  /** North of Shibuya (Yoyogi edge) */
  north: 35.675,
  /** Tokyo Bay / Odaiba waterfront */
  east: 139.79,
} as const;

/**
 * Small SF–style Tokyo bake grid.
 * Camera: Small SF orthographic (45° azimuth, 45° pitch down, look SW).
 * Frame after ReorientationPlugin at Shibuya: +X west, +Y up, +Z north.
 *
 * Grid steps by (meters − overlapM) so adjacent captures share a seam strip.
 */
export const BAKE = {
  /** Metres on the ground covered by one tile edge (capture footprint). */
  meters: 250,
  /** Capture resolution (Small SF uses 2048). */
  sizePx: 2048,
  /** Slight overlap between neighbours for later seam / stitch (metres). */
  overlapM: 20,
  /**
   * Tallest building height we keep fully in-frame (metres).
   * Expands the ortho frustum so rooftops are not cut off mid-tile.
   */
  maxBuildingM: 400,
  camera: {
    projection: "orthographic" as const,
    azimuthDeg: ISOMETRIC.azimuthDeg,
    elevationDeg: ISOMETRIC.elevationDeg,
    look: "southwest",
    from: "northeast",
    distanceFactor: 3.2,
  },
  origin: {
    name: "Shibuya Crossing",
    lat: ORIGIN.latDeg,
    lon: ORIGIN.lonDeg,
  },
  bounds: BAKE_BOUNDS,
  regionName: "Shibuya → Tokyo Bay",
} as const;

/** Centre-to-centre / origin step on the geographic grid. */
export function bakeStepM() {
  return BAKE.meters - BAKE.overlapM;
}

/** Pixel stride when laying tiles into a mosaic (accounts for overlap). */
export function bakePixelStride() {
  return Math.round(BAKE.sizePx * (bakeStepM() / BAKE.meters));
}

const METERS_PER_DEG_LAT = 110540;
const METERS_PER_DEG_LON = 111320 * Math.cos(ORIGIN.lat);

export function latLonToEastNorth(latDeg: number, lonDeg: number) {
  const east = (lonDeg - ORIGIN.lonDeg) * METERS_PER_DEG_LON;
  const north = (latDeg - ORIGIN.latDeg) * METERS_PER_DEG_LAT;
  return { east, north };
}

export function eastNorthToLatLon(east: number, north: number) {
  return {
    lat: ORIGIN.latDeg + north / METERS_PER_DEG_LAT,
    lon: ORIGIN.lonDeg + east / METERS_PER_DEG_LON,
  };
}

/** Local mesh frame (+X west, +Z north). */
export function eastNorthToLocal(east: number, north: number, up = 0) {
  return { x: -east, y: up, z: north };
}

function computeGrid() {
  const sw = latLonToEastNorth(BAKE_BOUNDS.south, BAKE_BOUNDS.west);
  const ne = latLonToEastNorth(BAKE_BOUNDS.north, BAKE_BOUNDS.east);
  const minEast = Math.min(sw.east, ne.east);
  const maxEast = Math.max(sw.east, ne.east);
  const minNorth = Math.min(sw.north, ne.north);
  const maxNorth = Math.max(sw.north, ne.north);

  const widthM = maxEast - minEast;
  const heightM = maxNorth - minNorth;
  const step = bakeStepM();

  // Enough tiles so the last footprint still covers the far edge
  const cols = Math.max(1, Math.ceil((widthM - BAKE.overlapM) / step));
  const rows = Math.max(1, Math.ceil((heightM - BAKE.overlapM) / step));

  const originEast = minEast;
  const originNorth = maxNorth; // row 0 = north edge

  return {
    minEast,
    maxEast,
    minNorth,
    maxNorth,
    widthM,
    heightM,
    stepM: step,
    cols,
    rows,
    originEast,
    originNorth,
    tileCount: cols * rows,
    pixelStride: Math.round(BAKE.sizePx * (step / BAKE.meters)),
  };
}

export const GRID = computeGrid();

export type BakeTileInfo = {
  id: string;
  row: number;
  col: number;
  filename: string;
  east: number;
  north: number;
  center: { lat: number; lon: number };
  bounds: { south: number; west: number; north: number; east: number };
  local: { x: number; z: number };
  /** Mosaic paste origin in pixels (accounts for overlap). */
  mosaic: { x: number; y: number };
  status: "pending" | "captured" | "failed";
};

export function tileFilename(row: number, col: number) {
  return `tokyo_r${String(row).padStart(3, "0")}_c${String(col).padStart(3, "0")}.png`;
}

export function tileId(row: number, col: number) {
  return `r${String(row).padStart(3, "0")}_c${String(col).padStart(3, "0")}`;
}

/**
 * Tile ground footprint: row 0 = north, col 0 = west.
 * Origins step by bakeStepM(); each footprint is BAKE.meters wide (overlap).
 */
export function tileEastNorthRect(col: number, row: number) {
  const step = bakeStepM();
  const west = GRID.originEast + col * step;
  const east = west + BAKE.meters;
  const north = GRID.originNorth - row * step;
  const south = north - BAKE.meters;
  return { west, east, south, north };
}

export function buildTileInfo(col: number, row: number): BakeTileInfo {
  const rect = tileEastNorthRect(col, row);
  const east = (rect.west + rect.east) / 2;
  const north = (rect.south + rect.north) / 2;
  const center = eastNorthToLatLon(east, north);
  const sw = eastNorthToLatLon(rect.west, rect.south);
  const ne = eastNorthToLatLon(rect.east, rect.north);
  const local = eastNorthToLocal(east, north);
  const stride = bakePixelStride();
  return {
    id: tileId(row, col),
    row,
    col,
    filename: tileFilename(row, col),
    east,
    north,
    center,
    bounds: {
      south: sw.lat,
      west: sw.lon,
      north: ne.lat,
      east: ne.lon,
    },
    local: { x: local.x, z: local.z },
    mosaic: { x: col * stride, y: row * stride },
    status: "pending",
  };
}

/** Strict row-major pan order: west→east within each row, north→south. */
export function buildAllTiles(): BakeTileInfo[] {
  const tiles: BakeTileInfo[] = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      tiles.push(buildTileInfo(col, row));
    }
  }
  return tiles;
}

export function smallSfCameraLocal(centerX: number, centerZ: number) {
  const distance = BAKE.meters * BAKE.camera.distanceFactor;
  return isometricCameraPose(centerX, 0, centerZ, distance);
}

export function bakeOrthoHalfExtent() {
  return isometricOrthoHalfExtent(BAKE.meters, BAKE.maxBuildingM);
}

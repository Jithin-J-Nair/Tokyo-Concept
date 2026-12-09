import { ORIGIN } from "@/lib/tokyo";
import { TOKYO_WGS84 } from "@/lib/tokyoBounds";

import {
  ISOMETRIC,
  isometricCameraPose,
  isometricOrthoHalfExtent,
} from "@/lib/isometricCamera";

/**
 * Small SF–style Tokyo bake grid.
 * Camera: orthographic isometric (45° azimuth, ~35.26° elevation).
 * Frame after ReorientationPlugin at Shibuya: +X west, +Y up, +Z north.
 */
export const BAKE = {
  /** Metres on the ground covered by one tile edge. */
  meters: 250,
  /** Capture resolution (Small SF uses 2048). */
  sizePx: 2048,
  /** Soft overlap for later seam work (metres). */
  overlapM: 0,
  /**
   * Orthographic isometric — no perspective foreshortening.
   * Camera northeast of tile, looking southwest.
   */
  camera: {
    projection: "orthographic" as const,
    azimuthDeg: ISOMETRIC.azimuthDeg,
    elevationDeg: ISOMETRIC.elevationDeg,
    look: "southwest",
    from: "northeast",
    /** View-ray length as a multiple of tile metres. */
    distanceFactor: 2.5,
  },
  origin: {
    name: "Shibuya Crossing",
    lat: ORIGIN.latDeg,
    lon: ORIGIN.lonDeg,
  },
  bounds: TOKYO_WGS84,
  regionName: "Tokyo 23 wards (approx envelope)",
} as const;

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
  const sw = latLonToEastNorth(TOKYO_WGS84.south, TOKYO_WGS84.west);
  const ne = latLonToEastNorth(TOKYO_WGS84.north, TOKYO_WGS84.east);
  const minEast = Math.min(sw.east, ne.east);
  const maxEast = Math.max(sw.east, ne.east);
  const minNorth = Math.min(sw.north, ne.north);
  const maxNorth = Math.max(sw.north, ne.north);

  const widthM = maxEast - minEast;
  const heightM = maxNorth - minNorth;
  const cols = Math.ceil(widthM / BAKE.meters);
  const rows = Math.ceil(heightM / BAKE.meters);

  // Align grid so it fully covers the envelope (pad on NE side)
  const originEast = minEast;
  const originNorth = maxNorth; // row 0 = north edge

  return {
    minEast,
    maxEast,
    minNorth,
    maxNorth,
    widthM,
    heightM,
    cols,
    rows,
    originEast,
    originNorth,
    tileCount: cols * rows,
  };
}

export const GRID = computeGrid();

export type BakeTileInfo = {
  id: string;
  row: number;
  col: number;
  filename: string;
  /** Ground centre in ENU metres from Shibuya. */
  east: number;
  north: number;
  center: { lat: number; lon: number };
  bounds: { south: number; west: number; north: number; east: number };
  /** Local mesh centre (+X west, +Z north). */
  local: { x: number; z: number };
  status: "pending" | "captured" | "failed";
};

export function tileFilename(row: number, col: number) {
  return `tokyo_r${String(row).padStart(3, "0")}_c${String(col).padStart(3, "0")}.png`;
}

export function tileId(row: number, col: number) {
  return `r${String(row).padStart(3, "0")}_c${String(col).padStart(3, "0")}`;
}

/** Tile ground rectangle: row 0 = north, col 0 = west. */
export function tileEastNorthRect(col: number, row: number) {
  const west = GRID.originEast + col * BAKE.meters;
  const east = west + BAKE.meters;
  const north = GRID.originNorth - row * BAKE.meters;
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
    status: "pending",
  };
}

export function buildAllTiles(): BakeTileInfo[] {
  const tiles: BakeTileInfo[] = [];
  for (let row = 0; row < GRID.rows; row++) {
    for (let col = 0; col < GRID.cols; col++) {
      tiles.push(buildTileInfo(col, row));
    }
  }
  return tiles;
}

/** Orthographic isometric pose aimed at a tile centre (ground). */
export function smallSfCameraLocal(centerX: number, centerZ: number) {
  const distance = BAKE.meters * BAKE.camera.distanceFactor;
  return isometricCameraPose(centerX, 0, centerZ, distance);
}

export function bakeOrthoHalfExtent() {
  return isometricOrthoHalfExtent(BAKE.meters);
}

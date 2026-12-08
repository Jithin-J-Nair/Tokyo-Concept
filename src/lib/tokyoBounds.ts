import { latLonToLocal } from "@/lib/geo";

/**
 * Approx Tokyo 23-wards envelope (WGS84), used to clamp the camera
 * and mask Google tile loading so you can't roam the planet.
 */
export const TOKYO_WGS84 = {
  south: 35.53,
  west: 139.56,
  north: 35.82,
  east: 139.92,
};

const corners = [
  latLonToLocal(TOKYO_WGS84.south, TOKYO_WGS84.west),
  latLonToLocal(TOKYO_WGS84.south, TOKYO_WGS84.east),
  latLonToLocal(TOKYO_WGS84.north, TOKYO_WGS84.west),
  latLonToLocal(TOKYO_WGS84.north, TOKYO_WGS84.east),
];

const xs = corners.map((c) => c[0]);
const zs = corners.map((c) => c[2]);

/** Local frame after ReorientationPlugin at Shibuya (+X west, +Z north). */
export const TOKYO_LOCAL = {
  minX: Math.min(...xs),
  maxX: Math.max(...xs),
  minZ: Math.min(...zs),
  maxZ: Math.max(...zs),
};

/** Sphere covering the wards, centred near the map origin (Shibuya). */
export const TOKYO_LOAD_RADIUS_M = 22_000;

export function clampToTokyo(x: number, z: number): { x: number; z: number } {
  return {
    x: Math.min(TOKYO_LOCAL.maxX, Math.max(TOKYO_LOCAL.minX, x)),
    z: Math.min(TOKYO_LOCAL.maxZ, Math.max(TOKYO_LOCAL.minZ, z)),
  };
}

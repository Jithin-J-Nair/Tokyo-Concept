import { ORIGIN, enuToLocal } from "@/lib/tokyo";

const METERS_PER_DEG_LAT = 110540;
const METERS_PER_DEG_LON = 111320 * Math.cos(ORIGIN.lat);

/** WGS84 → local metres in the ReorientationPlugin frame (+X west, +Z north). */
export function latLonToLocal(
  latDeg: number,
  lonDeg: number,
  up = 0,
): [number, number, number] {
  const east = (lonDeg - ORIGIN.lonDeg) * METERS_PER_DEG_LON;
  const north = (latDeg - ORIGIN.latDeg) * METERS_PER_DEG_LAT;
  return enuToLocal(east, north, up);
}

/** ~1.2 km box around Shibuya Crossing for OSM décor. */
export const SHIBUYA_BBOX = {
  south: 35.652,
  west: 139.692,
  north: 35.667,
  east: 139.709,
};
